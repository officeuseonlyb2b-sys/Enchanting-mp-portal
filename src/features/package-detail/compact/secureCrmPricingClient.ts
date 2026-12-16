/** EMP secure B2B price adapter. Never reads private rate tables directly or caches amounts. */
import { getPortalAgentAuthClient } from '../../../lib/portalAgentAuth';
import { getSupabaseClient } from '../../../lib/supabaseClient';
import type { PricingEstimate, PricingOptions, PricingSelection, PricingOption } from './LuxuryTradeDeskPricing';

export type PublishedOptionRow = {
  accommodation_option_id?: string | null;
  hotel_category?: string | null;
  transport_variation_id?: string | null;
  transport_description?: string | null;
  occupancy?: string | null;
  validity_from?: string | null;
  validity_till?: string | null;
};

export type SecureOptionsResult = {
  packageId: string;
  revision: number;
  scenarioCount: number;
  rows: PublishedOptionRow[];
  options: PricingOptions;
};

export type SecureEstimateResult = { available: boolean; estimate?: PricingEstimate; message?: string };

function errorMessage(error: unknown, fallback: string): string {
  const e = error as { context?: { status?: number }; message?: string } | null;
  const status = e?.context?.status;
  if (status === 401) return 'Agent login required. Sign in to view private trade rates.';
  if (status === 403) return 'CRM administrator approval is required before viewing B2B prices.';
  return fallback;
}

function dedupeOptions(rows: PublishedOptionRow[], idKey: 'transport_variation_id' | 'accommodation_option_id', labelKey: 'transport_description' | 'hotel_category'): PricingOption[] {
  const output = new Map<string, string>();
  for (const row of rows) {
    const id = typeof row[idKey] === 'string' ? row[idKey]!.trim() : '';
    if (!id || id.length > 200) continue;
    const label = typeof row[labelKey] === 'string' && row[labelKey]!.trim() ? row[labelKey]!.trim() : id;
    if (!output.has(id)) output.set(id, label);
  }
  const counts = new Map<string, number>();
  for (const label of output.values()) counts.set(label, (counts.get(label) || 0) + 1);
  return Array.from(output.entries(), ([id, label]) => ({
    id, label: counts.get(label)! > 1 ? `${label} · ${id.slice(0, 8)}` : label,
  }));
}

/** Public-safe package identity; confidential options come only from the protected Edge function. */
export async function loadSecureCrmOptions(slug: string, signal: AbortSignal): Promise<SecureOptionsResult> {
  if (!/^[a-z0-9][a-z0-9-]{0,60}$/.test(slug)) throw new Error('Invalid published package code.');
  const publicClient = getSupabaseClient();
  const agentClient = getPortalAgentAuthClient();
  if (!publicClient || !agentClient) throw new Error('CRM Portal authentication is not configured.');
  const { data: session } = await agentClient.auth.getSession();
  if (!session.session?.access_token) throw new Error('Agent login required. Sign in to access trade rates.');
  const { data: pkg, error: pkgError } = await publicClient.from('portal_packages')
    .select('id,current_revision').eq('slug', slug).eq('publication_state', 'published')
    .abortSignal(signal).maybeSingle();
  if (pkgError || !pkg || typeof pkg.id !== 'string') throw new Error('Published CRM package identity unavailable.');
  const { data, error } = await agentClient.functions.invoke('portal-price-options', {
    body: { action: 'price-options', packageId: pkg.id }, signal,
  });
  if (error) throw new Error(errorMessage(error, 'Could not load approved CRM price options. Retry or contact the trade desk.'));
  if (!data || !Array.isArray(data.options) || data.options.length > 30000) throw new Error('CRM price options response is invalid.');
  const rows: PublishedOptionRow[] = data.options.filter((r: unknown): r is PublishedOptionRow =>
    Boolean(r && typeof r === 'object' && !Array.isArray(r)));
  const transport = dedupeOptions(rows, 'transport_variation_id', 'transport_description');
  const hotels = dedupeOptions(rows, 'accommodation_option_id', 'hotel_category');
  if (!rows.length || !transport.length || !hotels.length) throw new Error('No valid published hotel/transport rates are available.');
  const revision = Number(pkg.current_revision);
  return {
    packageId: pkg.id,
    revision: Number.isInteger(revision) ? revision : 0,
    scenarioCount: rows.length,
    rows,
    options: {
      transport,
      hotelCategories: hotels,
      addons: [],
      mealSupplements: [],
      conditions: [
        'Rates are calculated from the latest CRM-published Brochure, subject to quoted validity.',
        'Child/infant prices, add-ons, meals, taxes or special requirements not explicitly published require a separate quote.',
      ],
    },
  };
}

function occupancyType(value: string | null | undefined): 'single' | 'double' | 'triple' | null {
  const normalized = String(value || '').trim().toLowerCase().replace(/[_-]/g, ' ');
  if (/\b(single|sgl)\b/.test(normalized)) return 'single';
  if (/\b(double|twin|dbl)\b/.test(normalized)) return 'double';
  if (/\b(triple|tpl)\b/.test(normalized)) return 'triple';
  return null;
}

function money(amount: number, currency: string): string {
  const digits = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(amount);
  return currency === 'INR' ? `₹${digits}` : `${currency} ${digits}`;
}

function onRequest(message: string): SecureEstimateResult { return { available: false, message }; }

/** Each occupancy part is looked up server-side with the active Brochure-version filter. */
export async function calculateSecureCrmEstimate(
  packageId: string,
  publishedRows: PublishedOptionRow[],
  revision: number,
  selection: PricingSelection,
  signal: AbortSignal,
): Promise<SecureEstimateResult> {
  const agentClient = getPortalAgentAuthClient();
  if (!agentClient) throw new Error('Agent authentication is unavailable.');
  if (selection.children > 0 || selection.infants > 0) return onRequest('Child and infant rates require a separate CRM quotation.');
  if (selection.addonIds.length || selection.mealSupplementIds.length) return onRequest('Selected add-ons and supplements require a separate CRM quotation.');
  const adults = selection.adults;
  if (!Number.isInteger(adults) || adults < 1 || adults > 200) return onRequest('Select a valid number of adults.');
  if (selection.single + selection.double * 2 + selection.triple * 3 !== adults) {
    return onRequest('Room sharing counts must match the selected number of adults.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(selection.travelDate)) return onRequest('Select a valid travel date.');
  if (!selection.hotelCategoryId || !selection.transportId) return onRequest('Choose a hotel and transport.');

  const parts = ([['single', selection.single, 1], ['double', selection.double, 2], ['triple', selection.triple, 3]] as const)
    .filter(([, count]) => count > 0);
  const amounts = await Promise.all(parts.map(async ([type, roomCount, guestsPerRoom]) => {
    const matching = publishedRows.filter((row) => row.accommodation_option_id === selection.hotelCategoryId &&
      row.transport_variation_id === selection.transportId && occupancyType(row.occupancy) === type &&
      String(row.validity_from || '').slice(0, 10) <= selection.travelDate &&
      String(row.validity_till || '').slice(0, 10) >= selection.travelDate);
    const occupancyValues = Array.from(new Set(matching.map((row) => String(row.occupancy || '')))).filter(Boolean);
    if (occupancyValues.length !== 1) return { available: false as const, reason: `No unambiguous published ${type} rate for selected hotel, vehicle and travel date.` };
    const { data, error } = await agentClient.functions.invoke('portal-price-lookup', {
      body: {
        packageId, pax: adults, hotelOptionId: selection.hotelCategoryId,
        transportVariationId: selection.transportId, occupancy: occupancyValues[0], departureDate: selection.travelDate,
      },
      signal,
    });
    if (error) throw new Error(errorMessage(error, 'CRM exact price lookup failed. Please retry or request a quotation.'));
    if (!data || data.available !== true) return { available: false as const, reason: 'No exact saved CRM Brochure price for the selected combination.' };
    const perPerson = Number(data.pricePerPerson);
    const currency = String(data.currency || 'INR');
    if (!Number.isFinite(perPerson) || perPerson < 0 || !/^[A-Z]{3}$/.test(currency)) throw new Error('CRM returned an invalid selling price.');
    return { available: true as const, type, guests: roomCount * guestsPerRoom, perPerson, currency };
  }));
  const unavailable = amounts.find((result) => !result.available);
  if (unavailable && !unavailable.available) return onRequest(unavailable.reason);
  const confirmed = amounts.filter((result): result is Extract<typeof result, { available: true }> => result.available);
  if (!confirmed.length) return onRequest('Choose at least one occupancy option.');
  const currencies = new Set(confirmed.map((part) => part.currency));
  if (currencies.size !== 1) return onRequest('Mixed-currency rates require a separate quotation.');
  const currency = confirmed[0].currency;
  const total = confirmed.reduce((sum, part) => sum + part.perPerson * part.guests, 0);
  if (!Number.isFinite(total)) throw new Error('CRM returned an invalid total.');
  const occupancyLabel = confirmed.map((part) => `${part.guests} ${part.type}`).join(' · ');
  const occupancyCostLabel = confirmed.map((part) => `${part.type}: ${part.guests} × ${money(part.perPerson, currency)}`).join(' + ');
  return {
    available: true,
    estimate: {
      passengerCount: adults,
      occupancyLabel,
      occupancyCostLabel,
      selectedItems: [],
      finalCostLabel: `${money(total, currency)} (CRM saved price)`,
      conditions: [
        `Calculated from the current published CRM Brochure revision ${revision}.`,
        'Exact rate is subject to validity, supplier availability, taxes and final quoted terms.',
      ],
    },
  };
}
