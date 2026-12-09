/**
 * Supabase CRM Package Repository — Enchanting B2B
 *
 * Implements the existing PackageRepository interface against the
 * CRM's `portal_packages` table in Supabase.
 *
 * SAFETY CONTRACT:
 *   - Reads ONLY: id, slug, current_revision, public_payload
 *   - Filter: publication_state = 'published' (enforced server-side via RLS)
 *   - Never reads: portal_package_prices, private_brochures, supplier_costs
 *   - Never writes to any CRM table
 *   - Never invokes publishing actions
 *   - Caller is responsible for supplying an authenticated Supabase client
 *
 * RLS NOTE:
 *   The frontend filter `publication_state = 'published'` is an additional
 *   defensive guard. Actual access control MUST be enforced by Supabase RLS
 *   policies on portal_packages. Do NOT rely solely on this client-side filter.
 *
 * Table: portal_packages
 * Filter: publication_state = 'published'
 * Select: id, slug, current_revision, public_payload
 */
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PackageRepository, PackageQuery } from './packageRepository';
import type { PublicPackage } from './types';
import type { CrmPortalPackageRow } from './crmTypes';
import { mapCrmRowsToPublicPackages, mapCrmRowToPublicPackage } from './crmMapper';

const TABLE = 'portal_packages';
const PUBLICATION_STATE_FILTER = 'published';
const SELECT_FIELDS = 'id, slug, current_revision, public_payload';

export class SupabaseCrmPackageRepository implements PackageRepository {
  constructor(private readonly client: SupabaseClient) {}

  async listPublishedPackages(query: PackageQuery = {}): Promise<PublicPackage[]> {
    const offset = Math.max(0, query.offset ?? 0);
    const limit = query.limit !== undefined ? Math.max(0, query.limit) : 100;

    let req = this.client
      .from(TABLE)
      .select(SELECT_FIELDS)
      .eq('publication_state', PUBLICATION_STATE_FILTER)
      .order('id', { ascending: true })
      .range(offset, offset + limit - 1);

    const { data, error } = await req;

    if (error) {
      console.error('[SupabaseCrmPackageRepository] listPublishedPackages error', error);
      throw new Error(`CRM package listing failed: ${error.message}`);
    }

    const rows = (data ?? []) as CrmPortalPackageRow[];
    const packages = mapCrmRowsToPublicPackages(rows);

    // Optional client-side text search (server-side full-text search is preferred when available)
    if (query.search) {
      const term = query.search.trim().toLowerCase();
      return packages.filter((pkg) =>
        [pkg.title, pkg.code, pkg.slug, pkg.routeRaw].some((v) =>
          v?.toLowerCase().includes(term)
        )
      );
    }

    return packages;
  }

  async getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
    const normalized = slug.trim().toLowerCase();

    const { data, error } = await this.client
      .from(TABLE)
      .select(SELECT_FIELDS)
      .eq('publication_state', PUBLICATION_STATE_FILTER)
      .eq('slug', normalized)
      .maybeSingle();

    if (error) {
      console.error('[SupabaseCrmPackageRepository] getPublishedPackageBySlug error', slug, error);
      throw new Error(`CRM package fetch failed: ${error.message}`);
    }

    if (!data) return undefined;
    return mapCrmRowToPublicPackage(data as CrmPortalPackageRow);
  }

  async getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
    const normalized = packageId.trim().toLowerCase();

    // Related = all published packages excluding the given slug/id
    const { data, error } = await this.client
      .from(TABLE)
      .select(SELECT_FIELDS)
      .eq('publication_state', PUBLICATION_STATE_FILTER)
      .neq('slug', normalized)
      .limit(6);

    if (error) {
      console.error('[SupabaseCrmPackageRepository] getRelatedPublishedPackages error', error);
      throw new Error(`CRM related packages fetch failed: ${error.message}`);
    }

    return mapCrmRowsToPublicPackages((data ?? []) as CrmPortalPackageRow[]);
  }
}
