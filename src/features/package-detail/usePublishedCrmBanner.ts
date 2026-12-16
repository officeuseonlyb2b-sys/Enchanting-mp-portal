/**
 * CRM-published banner: use the exact public Storage object as a native image
 * URL. Kong's key-auth gateway in this staging installation requires apikey;
 * query-key support MUST have been positively probed before this is installed.
 * Native image loading avoids cross-origin fetch/CORS preflight, and the key
 * used is the browser-safe public anon/publishable key already in VITE_ env.
 * Do not use a secret/service-role key in this client-side path.
 */
import { getSupabaseClientBoundary } from '../../lib/supabaseClient';
import type { PublicPackage } from './types';

export function usePublishedCrmBanner(pkg: PublicPackage | undefined, enabled = true): string | undefined {
  const banner = pkg?.media.banner;
  if (!enabled || banner?.bucket !== 'portal-package-banners-public') return undefined;
  const objectPath = banner.path;
  if (typeof objectPath !== 'string' || !objectPath ||
      objectPath.split('/').some(part => !part || part === '.' || part === '..')) return undefined;
  const config = getSupabaseClientBoundary();
  if (!config?.publishableKey || !config.url || !/^https:\/\//i.test(config.url)) return undefined;
  const encodedPath = objectPath.split('/').map(encodeURIComponent).join('/');
  const target = new URL(config.url.replace(/\/$/, '') +
    '/storage/v1/object/public/portal-package-banners-public/' + encodedPath);
  target.searchParams.set('apikey', config.publishableKey);
  if (banner.version) target.searchParams.set('v', banner.version);
  return target.href;
}
