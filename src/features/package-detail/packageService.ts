/**
 * Package Service — Enchanting B2B
 *
 * Single entry point for package data throughout the frontend.
 *
 * Data sources (controlled by feature flag VITE_USE_CRM_PACKAGES):
 *   false (default): Rejects live package requests until the public CRM endpoint is configured; no demo fallback
 *   true: PublicCrmPackageRepository — reads approved CRM publications only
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
import { getSupabaseClient as getCrmDirectClientV5, isCrmIntegrationEnabled as crmFlagV5 } from '../../lib/supabaseClient';
import { SupabaseCrmPackageRepository as DirectPublishedRepositoryV5 } from './supabaseCrmRepository';
import type { PublicPackage } from './types';
import rawPackages from './data/public-packages.json';
import {
  type PackageQuery,
  type PackageRepository,
} from './packageRepository';
import {
  isCrmIntegrationEnabled,
  getActiveProjectRef,
} from '../../lib/supabaseClient';
import { createPublicCrmPackageRepository } from './publicCrmPackageRepository';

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
    // CRM-only production rule: never show illustrative journeys when the
    // verified published-package endpoint is not configured.
    return new MissingCredentialsCrmPackageRepository(getActiveProjectRef());
  }

  // Public Portal users are anonymous. The portal_packages table intentionally
  // blocks direct anon SELECT via RLS. Use the CRM's published-only, public-field
  // projection Edge Function; never fall back to mock records on an API error.
  const projectRef = getActiveProjectRef();
  console.info("[packageService] Approved CRM package catalog enabled for project:", projectRef);
  try {
    return createPublicCrmPackageRepository();
  } catch (error) {
    console.error("[packageService] Public CRM package catalog configuration error:", error);
    return new MissingCredentialsCrmPackageRepository(projectRef);
  }
}

// Lazily initialized to allow env vars to settle at module load time.
let _activeRepository: PackageRepository | undefined;

function getActiveRepository(): PackageRepository {
  if (!_activeRepository) _activeRepository = buildActiveRepository();
  return _activeRepository;
}

// ─── Async public API (routed through the active repository) ───────────────

export async function listPublishedPackages(query?: PackageQuery): Promise<PublicPackage[]> {
  const crmDirectReadV5 = getVerifiedDirectCrmRepositoryV5();
  if (crmDirectReadV5) return crmDirectReadV5.listPublishedPackages(query);
  return getActiveRepository().listPublishedPackages(query);
}

export async function getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
  const crmDirectReadV5 = getVerifiedDirectCrmRepositoryV5();
  if (crmDirectReadV5) return crmDirectReadV5.getPublishedPackageBySlug(slug);
  return getActiveRepository().getPublishedPackageBySlug(slug);
}

export async function getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
  const crmDirectReadV5 = getVerifiedDirectCrmRepositoryV5();
  if (crmDirectReadV5) return crmDirectReadV5.getRelatedPublishedPackages(packageId);
  return getActiveRepository().getRelatedPublishedPackages(packageId);
}


/* VERIFIED_CRM_DIRECT_READ_CORS_RECOVERY_V5 */
function getVerifiedDirectCrmRepositoryV5(): DirectPublishedRepositoryV5 | undefined {
  if (!crmFlagV5()) return undefined;
  const client = getCrmDirectClientV5();
  if (!client) throw new Error("Portal CRM public client configuration is missing; no mock data fallback.");
  return new DirectPublishedRepositoryV5(client);
}
