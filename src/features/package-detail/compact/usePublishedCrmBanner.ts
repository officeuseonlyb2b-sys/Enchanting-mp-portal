import { useEffect, useState } from 'react';
import { getSupabaseClient, isCrmIntegrationEnabled } from '../../../lib/supabaseClient';

type PublicBanner = { bucket?: string; path?: string; url?: string };
type PublicContent = { slug?: string; media?: { banner?: PublicBanner } };

/** Load the EXACT published public Storage banner using the browser-safe Supabase key.
 * The public payload is never written or supplemented with guessed media.
 * Direct public URL remains the existing fallback if the Storage read is denied. */
export function usePublishedCrmBanner(input: unknown): string | undefined {
  const [objectUrl, setObjectUrl] = useState<string>();
  const record = input && typeof input === 'object' ? input as PublicContent : undefined;
  const banner = record?.media?.banner;
  const slug = record?.slug;
  let bucket = typeof banner?.bucket === 'string' ? banner.bucket.trim() : '';
  let objectPath = typeof banner?.path === 'string' ? banner.path.trim() : '';
  if ((!bucket || !objectPath) && typeof banner?.url === 'string') {
    try {
      const u = new URL(banner.url);
      const m = u.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
      if (m) {
        bucket ||= decodeURIComponent(m[1]);
        objectPath ||= m[2].split('/').map(decodeURIComponent).join('/');
      }
    } catch { /* Never guess paths from non-Storage URLs. */ }
  }

  useEffect(() => {
    let active = true;
    let ownedUrl: string | undefined;
    setObjectUrl(undefined);
    if (!isCrmIntegrationEnabled() || !bucket || !objectPath) return;
    const client = getSupabaseClient();
    if (!client) return;
    void (async () => {
      try {
        const { data, error } = await client.storage.from(bucket).download(objectPath);
        if (error || !data) {
          console.warn('[EMP Portal] CRM public banner Storage read failed', error?.message || 'Missing object');
          return;
        }
        const url = URL.createObjectURL(data);
        if (!active) { URL.revokeObjectURL(url); return; }
        ownedUrl = url;
        setObjectUrl(url);
      } catch (error) {
        console.warn('[EMP Portal] CRM banner download unavailable', error instanceof Error ? error.message : 'Network error');
      }
    })();
    return () => {
      active = false;
      if (ownedUrl) URL.revokeObjectURL(ownedUrl);
    };
  }, [slug, bucket, objectPath]);
  return objectUrl;
}
