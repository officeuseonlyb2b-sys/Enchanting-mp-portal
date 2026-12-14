import { useEffect, useState } from 'react';
import type { PublicPackage } from './types';
import { getSupabaseClient, isCrmIntegrationEnabled } from '../../lib/supabaseClient';

/**
 * CRM B2B public package banners are stored in a public Supabase bucket.
 * On self-hosted gateways, a bare <img>/CSS URL may receive 401 because the
 * proxy expects the browser-safe publishable key. Supabase Storage.download()
 * sends that key, without exposing it in a query string or HTML attribute.
 *
 * Returns a temporary object URL; revoke when the package changes/unmounts.
 * NO private storage, service key, user token or pricing API is accessed.
 */
export function useCrmPublishedBanner(pkg: PublicPackage | undefined): string | undefined {
  const [objectUrl, setObjectUrl] = useState<string>();
  const slug = pkg?.slug;
  const banner = pkg?.media.banner;
  // Older published payloads may have only a Storage URL. This recovers its
  // explicit public bucket/path, never guesses another image or remote host.
  let bucket = banner?.bucket?.trim();
  let path = banner?.path?.trim();
  if ((!bucket || !path) && banner?.url) {
    try {
      const parsed = new URL(banner.url);
      const match = parsed.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
      if (match) {
        bucket ||= decodeURIComponent(match[1]);
        path ||= match[2].split('/').map(decodeURIComponent).join('/');
      }
    } catch {
      // Keep the original published image URL as the regular first attempt.
    }
  }

  useEffect(() => {
    let active = true;
    let ownedUrl: string | undefined;
    setObjectUrl(undefined);

    if (!isCrmIntegrationEnabled() || !bucket || !path) return;
    const client = getSupabaseClient();
    if (!client) return;

    void (async () => {
      try {
        // The published public_payload provides the exact bucket and path.
        // A bare Storage URL does not attach apikey/authorization headers.
        const { data, error } = await client.storage.from(bucket).download(path);
        if (error || !data) {
          console.warn('[CRM Banner] Published image could not be loaded from Storage', error?.message || 'No image object');
          return;
        }
        const url = URL.createObjectURL(data);
        if (!active) {
          URL.revokeObjectURL(url);
          return;
        }
        ownedUrl = url;
        setObjectUrl(url);
      } catch (error) {
        console.warn('[CRM Banner] Storage request failed', error instanceof Error ? error.message : 'Unknown network error');
      }
    })();

    return () => {
      active = false;
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [slug, bucket, path]);

  return objectUrl;
}
