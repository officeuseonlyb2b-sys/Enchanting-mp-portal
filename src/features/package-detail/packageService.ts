/**
 * Package Service — Enchanting B2B
 *
 * Single entry point for package data throughout the frontend.
 *
 * Data sources (controlled by feature flag VITE_USE_CRM_PACKAGES):
 *   false (default): LocalMockPackageRepository — reads from local JSON (safe, always works)
 *   true  (staging): SupabaseCrmPackageRepository — reads live CRM published packages
 *
 * SAFETY & INTEGRATION RULES:
 *   - CRM integration is NEVER automatically active in production builds.
 *   - When VITE_USE_CRM_PACKAGES=true is active, Supabase staging credentials
 *     (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) must be provided.
 *   - No silent fallback to local sample data when CRM retrieval fails or when
 *     credentials are missing: an explicit error is thrown and logged.
 *   - Never report a local fallback as a successful CRM read.
 *   - Safe project references (e.g. 'nxmfzwxzspjpguvpxnfb') are reported without
 *     exposing keys or secrets.
 */
import type { PublicPackage } from './types';
import rawPackages from './data/public-packages.json';
import {
  localMockPackageRepository,
  type PackageQuery,
  type PackageRepository,
} from './packageRepository';
import {
  getSupabaseClient,
  isCrmIntegrationEnabled,
  getActiveProjectRef,
} from '../../lib/supabaseClient';
import { SupabaseCrmPackageRepository } from './supabaseCrmRepository';
import { HostingerCrmPackageRepository } from './hostingerCrmRepository';

// ─── Local synchronous helpers (always from local JSON) ───────────────────────

const publicPackages: PublicPackage[] = (rawPackages as PublicPackage[]).filter(
  (pkg) => pkg.status === 'preview' || pkg.status === 'published'
);

const packageBySlug = new Map<string, PublicPackage>();
const packageByCode = new Map<string, PublicPackage>();

for (const pkg of publicPackages) {
  packageBySlug.set(pkg.slug.toLowerCase(), pkg);
  packageByCode.set(pkg.code.toLowerCase(), pkg);
}

export function getAllPublicPackages(): PublicPackage[] {
  return publicPackages;
}

export function getPublicPackageBySlug(slug: string | undefined): PublicPackage | undefined {
  if (!slug) return undefined;
  return packageBySlug.get(slug.toLowerCase().trim());
}

export function getPublicPackageByCode(code: string | undefined): PublicPackage | undefined {
  if (!code) return undefined;
  return packageByCode.get(code.toLowerCase().trim());
}

export function getRelatedPackages(currentSlug: string): PublicPackage[] {
  const norm = currentSlug.toLowerCase().trim();
  return publicPackages.filter((p) => p.slug.toLowerCase() !== norm);
}

// ─── Missing Credentials Guard Repository ─────────────────────────────────

class MissingCredentialsCrmPackageRepository implements PackageRepository {
  private readonly projectRef: string;

  constructor(projectRef: string) {
    this.projectRef = projectRef;
  }

  async listPublishedPackages(): Promise<PublicPackage[]> {
    const errorMsg =
      `[CRM Staging Error] VITE_USE_CRM_PACKAGES=true is enabled, but Supabase staging credentials ` +
      `(VITE_SUPABASE_URL and/or VITE_SUPABASE_PUBLISHABLE_KEY) are not configured. ` +
      `Target project ref: '${this.projectRef}'. Cannot list packages from CRM. ` +
      `Configure credentials in .env.staging or .env.staging.local.`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  async getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
    const errorMsg =
      `[CRM Staging Error] VITE_USE_CRM_PACKAGES=true is enabled, but Supabase staging credentials ` +
      `are not configured. Target project ref: '${this.projectRef}'. ` +
      `Cannot fetch package '${slug}' from CRM.`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  async getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
    const errorMsg =
      `[CRM Staging Error] VITE_USE_CRM_PACKAGES=true is enabled, but Supabase staging credentials ` +
      `are not configured. Target project ref: '${this.projectRef}'. ` +
      `Cannot fetch related packages for '${packageId}' from CRM.`;
    console.error(errorMsg);
    throw new Error(errorMsg);
  }
}

// ─── Active repository (feature-flagged) ───────────────────────────────────

function buildActiveRepository(): PackageRepository {
  if (!isCrmIntegrationEnabled()) {
    return localMockPackageRepository;
  }

  // Prefer the Hostinger VPS-backed CRM API when explicitly configured.
  // Existing Supabase behavior remains available for legacy environments.
  if (String(import.meta.env.VITE_CRM_API_BASE_URL ?? '').trim()) {
    return new HostingerCrmPackageRepository();
  }

  const projectRef = getActiveProjectRef();
  const client = getSupabaseClient();
  if (!client) {
    console.error(
      `[packageService] CRM integration requested (VITE_USE_CRM_PACKAGES=true), but Supabase ` +
      `credentials (VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY) are missing. ` +
      `Target project: ${projectRef}. Live CRM reads cannot proceed. No silent fallback to local JSON.`
    );
    return new MissingCredentialsCrmPackageRepository(projectRef);
  }

  console.info(
    `[packageService] Live CRM integration active — targeting Supabase project: ${projectRef}. ` +
    `Querying portal_packages (publication_state = 'published').`
  );
  return new SupabaseCrmPackageRepository(client);
}

// Lazily initialized to allow env vars to settle at module load time.
let _activeRepository: PackageRepository | undefined;

function getActiveRepository(): PackageRepository {
  if (!_activeRepository) _activeRepository = buildActiveRepository();
  return _activeRepository;
}

// ─── Async public API (routed through the active repository) ───────────────

export async function listPublishedPackages(query?: PackageQuery): Promise<PublicPackage[]> {
  return getActiveRepository().listPublishedPackages(query);
}

export async function getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
  return getActiveRepository().getPublishedPackageBySlug(slug);
}

export async function getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
  return getActiveRepository().getRelatedPublishedPackages(packageId);
}
