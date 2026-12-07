/**
 * Read-only public package adapter for the Hostinger VPS CRM API.
 *
 * The API must return only approved, published public itinerary content.
 * Never send internal quote/rate-sheet values or any service/database credentials.
 */
import type { PackageRepository, PackageQuery } from './packageRepository';
import type { PublicPackage } from './types';

type PackageEnvelope = PublicPackage | { package: PublicPackage };
type ListEnvelope = PublicPackage[] | { packages: PublicPackage[] };

function getApiBase(): string {
  const configured = String(import.meta.env.VITE_CRM_API_BASE_URL ?? '').trim();
  if (!configured) throw new Error('CRM API URL is not configured (VITE_CRM_API_BASE_URL).');
  const url = new URL(configured);
  if (url.protocol !== 'https:' && !(url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
    throw new Error('CRM API must use HTTPS except when running against localhost.');
  }
  return url.href.replace(/\/$/, '');
}

function isPublicPackage(value: unknown): value is PublicPackage {
  if (!value || typeof value !== 'object') return false;
  const p = value as Partial<PublicPackage>;
  return p.status === 'published' && typeof p.slug === 'string' &&
    typeof p.code === 'string' && typeof p.title === 'string' &&
    Array.isArray(p.itineraries) && Array.isArray(p.inclusions) &&
    Array.isArray(p.exclusions) && !!p.media;
}

async function getJson(url: URL): Promise<unknown> {
  const publicKey = String(import.meta.env.VITE_CRM_API_PUBLISHABLE_KEY ?? '').trim();
  if (!publicKey) throw new Error('CRM API publishable key is not configured.');
  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: { Accept: 'application/json', apikey: publicKey },
    credentials: 'omit',
    cache: 'no-store',
  });
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`CRM package API returned HTTP ${response.status}.`);
  return response.json();
}

export class HostingerCrmPackageRepository implements PackageRepository {
  private readonly base = getApiBase();

  async listPublishedPackages(query: PackageQuery = {}): Promise<PublicPackage[]> {
    const url = new URL(this.base + '/functions/v1/portal-public-packages');
    url.searchParams.set('offset', String(Math.max(0, query.offset ?? 0)));
    url.searchParams.set('limit', String(Math.max(0, Math.min(100, query.limit ?? 100))));
    if (query.search?.trim()) url.searchParams.set('search', query.search.trim());
    const result = await getJson(url) as ListEnvelope | undefined;
    if (!result) throw new Error('CRM packages endpoint was not found.');
    const items = Array.isArray(result) ? result : result.packages;
    if (!Array.isArray(items) || !items.every(isPublicPackage)) {
      throw new Error('CRM returned invalid or unpublished package data.');
    }
    return items;
  }

  async getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
    const normalized = slug.trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(normalized)) return undefined;
    const url = new URL(this.base + '/functions/v1/portal-public-packages');
    url.searchParams.set('slug', normalized);
    const result = await getJson(url) as PackageEnvelope | undefined;
    if (!result) return undefined;
    const pkg = 'package' in result ? result.package : result;
    if (!isPublicPackage(pkg) || pkg.slug.toLowerCase() !== normalized) {
      throw new Error('CRM returned an invalid package or incorrect slug.');
    }
    return pkg;
  }

  async getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
    const packages = await this.listPublishedPackages({ limit: 100 });
    return packages.filter((item) => item.slug !== packageId.toLowerCase() &&
      item.code.toLowerCase() !== packageId.toLowerCase()).slice(0, 6);
  }
}
