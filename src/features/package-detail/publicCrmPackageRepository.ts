/**
 * Public CRM catalog reader. Uses the existing audited Edge Function rather
 * than querying portal_packages (whose RLS intentionally denies anonymous
 * browser SELECT). No service-role credentials or private selling prices enter
 * the Portal bundle.
 */
import type { PackageRepository, PackageQuery } from "./packageRepository";
import type { PublicPackage } from "./types";
import type { CrmPortalPackageRow, CrmPublicPayload } from "./crmTypes";
import { mapCrmRowToPublicPackage } from "./crmMapper";
import { getSupabaseBrowserUrl, getSupabaseClientBoundary } from "../../lib/supabaseClient";

type PublicCatalogResponse = { packages?: unknown; package?: unknown; error?: unknown };

export class PublicCrmPackageRepository implements PackageRepository {
  private readonly endpoint: string;
  private readonly publishableKey: string;

  constructor(url: string, publishableKey: string) {
    const local = import.meta.env.DEV && typeof window !== "undefined" &&
      ["localhost","127.0.0.1","[::1]"].includes(window.location.hostname) &&
      url === window.location.origin + "/__crm_proxy";
    if (!local && (!/^https:\/\//i.test(url) || !publishableKey.trim())) {
      throw new Error("CRM public package catalog requires a secure Supabase project URL and publishable key.");
    }
    this.endpoint = url.replace(/\/+$/, "") + "/functions/v1/portal-public-packages";
    this.publishableKey = publishableKey;
  }

  private async request(searchParams: URLSearchParams): Promise<PublicCatalogResponse | null> {
    const uri = this.endpoint + (searchParams.size ? "?" + searchParams.toString() : "");
    // Legacy anon keys are JWTs; newer sb_publishable_* keys are not. Kong
    // receives the public apikey in both cases. Never send a made-up Bearer
    // token or a privileged service-role key from the browser.
    const headers: Record<string,string> = {
      ...(this.publishableKey ? {apikey: this.publishableKey} : {}),
      Accept: "application/json",
    };
    if (this.publishableKey.split(".").length === 3)
      headers.Authorization = "Bearer " + this.publishableKey;
    const response = await fetch(uri, {
      method: "GET",
      headers,
      cache: "no-store",
    });
    if (response.status === 404 && searchParams.has("slug")) return null;
    if (!response.ok) {
      throw new Error("Published CRM packages are unavailable (" + response.status + ").");
    }
    const body: unknown = await response.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new Error("The CRM returned an invalid public package response.");
    }
    return body as PublicCatalogResponse;
  }

  private asPublished(item: unknown): PublicPackage {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error("Invalid public package record.");
    }
    const payload = item as Partial<CrmPublicPayload>;
    if (payload.status !== "published" ||
        typeof payload.slug !== "string" || !/^[a-z0-9-]{1,150}$/.test(payload.slug) ||
        typeof payload.code !== "string" || !payload.code.trim() ||
        typeof payload.title !== "string" || !payload.title.trim() ||
        !Array.isArray(payload.itineraries)) {
      throw new Error("The CRM public package record is incomplete or unpublished.");
    }
    return mapCrmRowToPublicPackage({
      id: payload.slug,
      slug: payload.slug,
      current_revision: Number(payload.source?.revision) || 1,
      public_payload: payload as CrmPublicPayload,
    } satisfies CrmPortalPackageRow);
  }

  async listPublishedPackages(query: PackageQuery = {}): Promise<PublicPackage[]> {
    const offset = Math.max(0, Math.trunc(query.offset || 0));
    const limit = Math.min(100, Math.max(1, Math.trunc(query.limit || 50)));
    const search = (query.search || "").trim();
    const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
    if (search) params.set("search", search);
    const data = await this.request(params);
    if (!Array.isArray(data?.packages)) throw new Error("The CRM did not return a public package list.");
    return data.packages.map((item) => this.asPublished(item));
  }

  async getPublishedPackageBySlug(slug: string): Promise<PublicPackage | undefined> {
    const safe = slug.trim().toLowerCase();
    if (!/^[a-z0-9-]{1,150}$/.test(safe)) return undefined;
    const data = await this.request(new URLSearchParams({ slug: safe }));
    if (data === null) return undefined;
    if (!data?.package) throw new Error("The CRM returned an incomplete public package.");
    const pkg = this.asPublished(data.package);
    return pkg.slug === safe ? pkg : undefined;
  }

  async getRelatedPublishedPackages(packageId: string): Promise<PublicPackage[]> {
    const norm = packageId.trim().toLowerCase();
    const packages = await this.listPublishedPackages({ limit: 100 });
    return packages.filter((pkg) => pkg.slug !== norm && pkg.code.toLowerCase() !== norm).slice(0, 6);
  }
}

export function createPublicCrmPackageRepository(): PackageRepository {
  const boundary = getSupabaseClientBoundary();
  const url = getSupabaseBrowserUrl();
  if (!boundary || !url) {
    throw new Error("CRM public catalog is enabled without VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.");
  }
  return new PublicCrmPackageRepository(url, boundary.publishableKey);
}
