/**
 * CRM public_payload → frontend PublicPackage mapper — Enchanting B2B
 *
 * Maps the CRM's published `public_payload` JSONB into the existing
 * `PublicPackage` view model used throughout the frontend.
 *
 * Rules:
 *   - Every field is taken from the actual CRM payload.
 *   - No fields are fabricated, guessed or filled in from local data.
 *   - Missing optional fields surface as empty arrays / null.
 *   - Banner media: use `url` directly when present. Never construct
 *     a guessed Storage URL; use bucket+path only when url is absent
 *     and both bucket and path are explicitly provided.
 *   - Slugs are lowercased for route matching (matches existing routes
 *     /packages/exbhp01, /packages/exbhp02, /packages/exbhp03).
 */
import type { PublicPackage, JourneyDay, JourneyFact, JourneyMedia, PackageBanner } from './types';
import type { CrmPortalPackageRow, CrmPublicPayload, CrmBannerMedia } from './crmTypes';

function mapBanner(banner: CrmBannerMedia | undefined): PackageBanner | undefined {
  if (!banner) return undefined;
  return {
    url: banner.url,
    bucket: banner.bucket,
    path: banner.path,
    alt: banner.alt,
    focalPosition: banner.focalPosition,
    version: banner.version,
  };
}

function mapMedia(payload: CrmPublicPayload): JourneyMedia {
  return {
    hero: payload.media?.hero ?? null,
    banner: mapBanner(payload.media?.banner),
    highlights: Array.isArray(payload.media?.highlights) ? payload.media.highlights : [],
    itinerary: Array.isArray(payload.media?.itinerary) ? payload.media.itinerary : [],
  };
}

function mapItineraryDay(day: CrmPublicPayload['itineraries'][number]): JourneyDay {
  return {
    dayLabel: day.dayLabel ?? '',
    title: [Reflect.get(day, 'cityName'), Reflect.get(day, 'city_name'), Reflect.get(day, 'city'), day.title].find((value): value is string => typeof value === 'string' && !!value.trim()) ?? '',
    body: day.body ?? '',
  };
}

function mapFact(fact: CrmPublicPayload['facts'][number]): JourneyFact {
  return {
    title: fact.title ?? '',
    description: fact.description ?? '',
  };
}

/**
 * Maps a single CRM portal_packages row into the frontend PublicPackage model.
 * The result is fully compatible with the existing packageRepository and
 * packageService interfaces; no other files need to change to consume CRM data.
 */
export function mapCrmRowToPublicPackage(row: CrmPortalPackageRow): PublicPackage {
  const p = row.public_payload;
  return {
    schemaVersion: p.schemaVersion ?? 1,
    code: p.code ?? '',
    slug: (p.slug ?? row.slug ?? '').toLowerCase(),
    title: p.title ?? '',
    durationDays: typeof p.durationDays === 'number' ? p.durationDays : 0,
    durationNights: typeof p.durationNights === 'number' ? p.durationNights : 0,
    nightsDerived: Boolean(p.nightsDerived),
    routeRaw: p.routeRaw ?? '',
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
    itineraries: Array.isArray(p.itineraries) ? p.itineraries.map(mapItineraryDay) : [],
    inclusions: Array.isArray(p.inclusions) ? p.inclusions : [],
    exclusions: Array.isArray(p.exclusions) ? p.exclusions : [],
    facts: Array.isArray(p.facts) ? p.facts.map(mapFact) : [],
    publicNotes: Array.isArray(p.publicNotes) ? p.publicNotes : [],
    media: mapMedia(p),
    status: p.status ?? 'published',
    source: {
      workbook: p.source?.workbook ?? '',
      revision: p.source?.revision ?? row.current_revision ?? 0,
      importMode: p.source?.importMode ?? 'crm',
    },
    reviewFlags: Array.isArray(p.reviewFlags) ? p.reviewFlags : [],
    pricingAvailability: p.pricingAvailability && Array.isArray(p.pricingAvailability.hotelCategories) ? {
      status: p.pricingAvailability.status,
      hotelCategories: p.pricingAvailability.hotelCategories
        .filter((entry) => typeof entry.category === "string")
        .map((entry) => ({category: entry.category, available: entry.available === true, label: String(entry.label || "Price Not Available")})),
    } : undefined,
  };
}

/**
 * Maps an array of CRM rows into frontend PublicPackages.
 * Silently drops any row whose payload cannot be parsed safely.
 */
export function mapCrmRowsToPublicPackages(rows: CrmPortalPackageRow[]): PublicPackage[] {
  const result: PublicPackage[] = [];
  for (const row of rows) {
    try {
      result.push(mapCrmRowToPublicPackage(row));
    } catch (err) {
      console.warn('[crmMapper] Skipping malformed CRM row', row?.id, err);
    }
  }
  return result;
}
