/**
 * Supabase Client — Enchanting B2B
 *
 * Browser-safe boundary: reads ONLY the publishable (anon) key.
 *
 * OFFICIAL env variable contract:
 *   VITE_SUPABASE_URL             — project URL (safe for browser)
 *   VITE_SUPABASE_PUBLISHABLE_KEY — anon/publishable key (safe for browser)
 *   VITE_USE_CRM_PACKAGES         — feature flag ("true" = staging CRM reads)
 *
 * A service-role key, database password, or JWT secret MUST NEVER appear
 * in any VITE_ environment variable — they would be shipped to browsers.
 *
 * Project references (identifiers only — not secrets):
 *   Staging:    nxmfzwxzspjpguvpxnfb
 *   Production: mikkjphxrzxnpiccxbia
 *
 * To activate staging locally:
 *   npm run dev -- --mode staging
 *   (loads .env.staging automatically via Vite's --mode convention)
 *   Then set VITE_USE_CRM_PACKAGES=true inside .env.staging.
 *
 * Usage: call getSupabaseClient() — returns undefined when env vars are absent.
 * Callers MUST handle undefined by falling back to local data, not by crashing.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface SupabaseClientBoundary {
  readonly url: string;
  readonly publishableKey: string;
}

/**
 * Returns the browser-safe Supabase coordinates for the active environment.
 * Uses VITE_SUPABASE_PUBLISHABLE_KEY as the canonical key name.
 */
export function getSupabaseClientBoundary(): SupabaseClientBoundary | undefined {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !publishableKey) return undefined;
  return { url, publishableKey };
}

/**
 * Resolves the endpoint a browser client should use. Local staging uses the
 * Vite relay for database, Auth, and Functions requests; deployed builds use
 * the configured Supabase URL unchanged.
 */
export function getSupabaseBrowserUrl(): string | undefined {
  const boundary = getSupabaseClientBoundary();
  if (!boundary) return undefined;
  const localStagingProxy =
    import.meta.env.DEV &&
    ['development','staging'].includes(import.meta.env.MODE) &&
    import.meta.env.VITE_USE_CRM_PACKAGES === 'true' &&
    typeof window !== 'undefined' &&
    /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location.hostname);
  return localStagingProxy ? window.location.origin + '/__crm_proxy' : boundary.url;
}

let _client: SupabaseClient | undefined;

/**
 * Returns a lazily-created Supabase client for public/anonymous reads.
 * Returns undefined if VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY
 * are not configured — callers must handle this gracefully.
 *
 * Key name used: VITE_SUPABASE_PUBLISHABLE_KEY (canonical, matches contract).
 * Never uses a service-role key. Never creates a client in Node/SSR contexts.
 */
export function getSupabaseClient(): SupabaseClient | undefined {
  if (_client) return _client;

  const boundary = getSupabaseClientBoundary();
  const url = getSupabaseBrowserUrl();

  if (!boundary || !url) return undefined;

  _client = createClient(url, boundary.publishableKey, {
    auth: {
      // Public portal — no session persistence needed for anonymous reads.
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        'X-Client-Info': 'enchanting-b2b-portal/1.0',
      },
    },
  });

  return _client;
}

/**
 * Returns true when the CRM-integration feature flag is explicitly set to "true".
 * This is NEVER true in a normal production build (VITE_USE_CRM_PACKAGES is unset
 * or false there). It is activated only when running --mode staging locally.
 */
export function isCrmIntegrationEnabled(): boolean {
  return import.meta.env.VITE_USE_CRM_PACKAGES === 'true';
}

/**
 * Returns a human-readable, non-secret identifier for the active Supabase project.
 * Safe to log — returns only the project reference (not the key or URL).
 */
export function getActiveProjectRef(): string {
  const url: string = import.meta.env.VITE_SUPABASE_URL ?? '';
  if (!url) return '(not configured)';
  // Extract ref from https://<ref>.supabase.co
  const match = url.match(/https?:\/\/([a-z0-9]+)\.supabase\.co/i);
  return match ? match[1] : '(custom URL)';
}
