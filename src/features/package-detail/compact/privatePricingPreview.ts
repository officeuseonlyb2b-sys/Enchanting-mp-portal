/**
 * EMP private local test ONLY. Pricing source is a user-selected local export
 * of the published Brochure price rows, held in page memory, never fetched,
 * uploaded, persisted, logged, or included in public_payload / source control.
 * This does NOT authorize a trade agent or replace the production pricing API.
 */
import type { PricingEstimate, PricingOptions, PricingSelection } from './LuxuryTradeDeskPricing';

export interface LocalPrivatePriceRow {
  pax: number;
  hotelOptionId: string;
  hotelCategory: string;
  transportId: string;
  transportLabel: string;
  occupancy: string;
  validFrom: string;
  validTill: string;
  pricePerPerson: number;
  currency: string;
  scenarioId: string;
}
export interface LocalPrivatePricing {
  format: 'emp-local-private-pricing-v1';
  slug: string;
  packageId: string;
  packageCode: string;
  revision: number;
  brochureVersionId: string;
  rows: LocalPrivatePriceRow[];
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/;
function text(value: unknown): string { return typeof value === 'string' ? value.trim() : ''; }
function occupancyName(raw: string): 'single' | 'double' | 'triple' | undefined {
  const s = raw.trim().toLowerCase().replace(/[_-]/g, ' ');
  if (/\b(single|sgl)\b/.test(s)) return 'single';
  if (/\b(double|twin|dbl)\b/.test(s)) return 'double';
  if (/\b(triple|tpl)\b/.test(s)) return 'triple';
  return undefined;
}
export function parseLocalPrivatePricing(source: string, expectedSlug: string): LocalPrivatePricing {
  if (source.length > 3000000) throw new Error('Price test file is too large.');
  let input: Record<string, unknown>;
  try { input = JSON.parse(source) as Record<string, unknown>; }
  catch { throw new Error('Invalid local JSON price file.'); }
  if (input.format !== 'emp-local-private-pricing-v1' || !text(input.packageId) ||
      !text(input.brochureVersionId) || !text(input.packageCode) ||
      text(input.slug).toLowerCase() !== expectedSlug.toLowerCase() ||
      !Number.isInteger(input.revision) || Number(input.revision) < 1)
    throw new Error('File is not the approved pricing export for this package URL.');
  if (!Array.isArray(input.rows) || !input.rows.length || input.rows.length > 50000)
    throw new Error('No valid published price scenarios in the file.');
  const rows: LocalPrivatePriceRow[] = input.rows.map((value: unknown, i: number) => {
    if (!value || typeof value !== 'object') throw new Error(`Invalid price row ${i + 1}`);
    const r = value as Record<string, unknown>;
    const price = Number(r.pricePerPerson);
    const pax = Number(r.pax);
    const from = text(r.validFrom).slice(0, 10);
    const until = text(r.validTill).slice(0, 10);
    if (!Number.isInteger(pax) || pax < 1 || pax > 200 ||
        !Number.isFinite(price) || price < 0 || price > 1000000000 ||
        !text(r.hotelOptionId) || !text(r.transportId) || !text(r.occupancy) ||
        !datePattern.test(from) || !datePattern.test(until) || from > until ||
        !occupancyName(text(r.occupancy)) || !text(r.currency))
      throw new Error(`Price scenario ${i + 1} has incomplete or invalid fields.`);
    return {
      pax, pricePerPerson: price, hotelOptionId: text(r.hotelOptionId),
      hotelCategory: text(r.hotelCategory), transportId: text(r.transportId),
      transportLabel: text(r.transportLabel), occupancy: text(r.occupancy),
      validFrom: from, validTill: until, currency: text(r.currency),
      scenarioId: text(r.scenarioId),
    };
  });
  return {
    format: 'emp-local-private-pricing-v1', slug: text(input.slug),
    packageCode: text(input.packageCode), packageId: text(input.packageId),
    brochureVersionId: text(input.brochureVersionId), revision: Number(input.revision), rows,
  };
}

export function optionsFromLocalPricing(prices: LocalPrivatePricing): PricingOptions {
  const transports = new Map<string, string>();
  const hotels = new Map<string, string>();
  for (const r of prices.rows) {
    if (!transports.has(r.transportId)) transports.set(r.transportId, r.transportLabel || r.transportId);
    if (!hotels.has(r.hotelOptionId)) hotels.set(r.hotelOptionId, r.hotelCategory || r.hotelOptionId);
  }
  const categoryCounts = new Map<string, number>();
  for (const label of hotels.values()) categoryCounts.set(label, (categoryCounts.get(label) || 0) + 1);
  return {
    transport: Array.from(transports, ([id, label]) => ({ id, label })),
    hotelCategories: Array.from(hotels, ([id, label]) => ({ id, label: categoryCounts.get(label)! > 1 ? `${label} · ${id.slice(0, 8)}` : label })),
    addons: [], mealSupplements: [],
    conditions: [
      `PRIVATE LOCAL TEST — approved Brochure prices from package revision ${prices.revision}. Not a confirmed quotation.`,
      'Only exact published base per-person prices are calculated. Children, infants, add-ons and meal supplements require separate quotation.',
    ],
  };
}

export type LocalPriceResult = { estimate?: PricingEstimate; error?: string };
export function estimateLocalPrivatePricing(data: LocalPrivatePricing, input: PricingSelection): LocalPriceResult {
  const fail = (error: string): LocalPriceResult => ({ error });
  if (!input.travelDate || !datePattern.test(input.travelDate)) return fail('Select a valid travel date.');
  if (!input.transportId || !input.hotelCategoryId) return fail('Select the saved transport and hotel option.');
  if (input.children || input.infants) return fail('Child/infant rate not covered by this saved adult price matrix. Price on Request.');
  if (input.addonIds.length || input.mealSupplementIds.length) return fail('Add-ons and meal supplements are not included in this matrix. Price on Request.');
  const adultCount = input.adults;
  const peopleByOccupancy = input.single + input.double * 2 + input.triple * 3;
  if (adultCount < 1 || !Number.isInteger(adultCount) ||
      [input.single,input.double,input.triple].some(n=>!Number.isInteger(n)||n<0)) return fail('Enter valid adults and room counts.');
  if (peopleByOccupancy !== adultCount) return fail(`Room occupancy covers ${peopleByOccupancy} adults but your selection has ${adultCount}. Match the room mix to passengers.`);
  const currencies = new Set<string>();
  const group = ([['single', input.single, 1], ['double', input.double, 2], ['triple', input.triple, 3]] as const).filter(([,count]) => count > 0);
  let total = 0;
  const lines: string[] = [];
  for (const [occupancy, rooms, perRoom] of group) {
    const matches = data.rows.filter(r => r.pax === adultCount &&
      r.hotelOptionId === input.hotelCategoryId && r.transportId === input.transportId &&
      occupancyName(r.occupancy) === occupancy &&
      r.validFrom <= input.travelDate && r.validTill >= input.travelDate);
    if (!matches.length) return fail(`No approved ${occupancy} sharing price for this combination and date. Price on Request.`);
    if (new Set(matches.map(r=>`${r.currency}|${r.pricePerPerson}`)).size !== 1)
      return fail(`Multiple conflicting ${occupancy} prices found. Price on Request.`);
    const rate = matches[0];
    currencies.add(rate.currency);
    total += rooms * perRoom * rate.pricePerPerson;
    lines.push(`${occupancy}: ${rooms * perRoom} × ${money(rate.pricePerPerson, rate.currency)}`);
  }
  if (currencies.size !== 1) return fail('Mixed currencies in published price matrix. Price on Request.');
  const currency = currencies.values().next().value || 'INR';
  return { estimate: {
    passengerCount: adultCount, occupancyLabel: group.map(([name, count]) => `${count} ${name} room${count > 1 ? 's' : ''}`).join(' · '),
    occupancyCostLabel: lines.join(' + '), selectedItems: [],
    finalCostLabel: `${money(total, currency)} (local test)`,
    conditions: [
      `EXACT saved published adult selling rates · brochure revision ${data.revision} · selected travel date ${input.travelDate}.`,
      'Private localhost calculation only; final agent quotation, availability, taxes and supplements require confirmation.',
    ],
  }};
}
function money(value: number, currency: string): string {
  try { return new Intl.NumberFormat('en-IN', {style:'currency',currency,maximumFractionDigits:2}).format(value); }
  catch { return `${currency} ${value.toFixed(2)}`; }
}
