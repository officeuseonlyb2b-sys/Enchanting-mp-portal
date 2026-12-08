/**
 * CRM public_payload schema types — Enchanting B2B
 *
 * These types describe the shape of the `public_payload` JSONB column
 * in the `portal_packages` table as published by the CRM backend.
 *
 * IMPORTANT:
 *   - These types are READ-ONLY representations of the backend contract.
 *   - Do NOT write to these fields from the frontend.
 *   - Pricing, commissions, supplier costs, and private notes are
 *     NOT part of this payload and must never appear here.
 */

export interface CrmItineraryDay {
  dayLabel: string;
  title: string;
  body: string;
}

export interface CrmJourneyFact {
  title: string;
  description: string;
}

export interface CrmBannerMedia {
  /** Direct CDN or Storage URL — use this if present. */
  url?: string;
  /** Supabase Storage bucket name — used only if url is absent. */
  bucket?: string;
  /** Supabase Storage object path within the bucket. */
  path?: string;
  alt?: string;
  focalPosition?: string;
  /** Cache-busting version token. */
  version?: string;
}

export interface CrmPackageMedia {
  hero: string | null;
  banner?: CrmBannerMedia;
  highlights: string[];
  itinerary: string[];
}

export interface CrmPublicPayload {
  schemaVersion: number;
  code: string;
  slug: string;
  title: string;
  durationDays: number;
  durationNights: number;
  nightsDerived: boolean;
  routeRaw: string;
  highlights: string[];
  /** Day-wise itinerary entries. */
  itineraries: CrmItineraryDay[];
  inclusions: string[];
  exclusions: string[];
  facts: CrmJourneyFact[];
  publicNotes: string[];
  media: CrmPackageMedia;
  status: string;
  source: {
    workbook: string;
    revision: number;
    importMode: string;
  };
  reviewFlags: string[];
  pricingAvailability?: { status: string; hotelCategories: { category: string; available: boolean; label: string }[] };
}

/**
 * Row shape returned by:
 *   SELECT id, slug, current_revision, public_payload
 *   FROM portal_packages
 *   WHERE publication_state = 'published'
 */
export interface CrmPortalPackageRow {
  id: string;
  slug: string;
  current_revision: number;
  public_payload: CrmPublicPayload;
}
