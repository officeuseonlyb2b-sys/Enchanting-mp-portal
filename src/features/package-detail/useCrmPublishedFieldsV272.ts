import { useEffect, useState } from 'react';
import { getSupabaseClient, isCrmIntegrationEnabled } from '../../lib/supabaseClient';
type FieldState = { slug: string; overview?: string; image?: string };
/** Read only the ACTUAL published CRM payload by slug. No local demo text or guessed media. */
export function useCrmPublishedFieldsV272(input: unknown): { overview?: string; image?: string } {
  const record = input && typeof input === 'object' && !Array.isArray(input) ? input as { slug?: string } : undefined;
  const slug = typeof record?.slug === 'string' ? record.slug.trim().toLowerCase() : '';
  const [result,setResult] = useState<FieldState>();
  useEffect(() => {
    let active = true;
    let blobUrl: string | undefined;
    setResult(undefined);
    if (!slug || !isCrmIntegrationEnabled()) return;
    const client = getSupabaseClient();
    if (!client) return;
    void (async () => {
      try {
        const { data: row, error } = await client.from('portal_packages')
          .select('slug,public_payload').eq('publication_state','published').eq('slug',slug).maybeSingle();
        if (!active) return;
        if (error || !row || String(row.slug).toLowerCase() !== slug) {
          console.warn('[EMP V27.2] Published CRM row unavailable',slug,error?.message || 'No row'); return;
        }
        const payload = row.public_payload as { overview?: string; media?: { banner?: { bucket?: string; path?: string; url?: string } } };
        const overview = typeof payload?.overview === 'string' ? payload.overview.trim() : '';
        if (overview) setResult({slug,overview});
        const banner = payload?.media?.banner;
        let bucket = banner?.bucket?.trim() || '';
        let objectPath = banner?.path?.trim() || '';
        if ((!bucket || !objectPath) && banner?.url) {
          try { const u=new URL(banner.url); const m=u.pathname.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+)$/);
            if(m){bucket ||= decodeURIComponent(m[1]);objectPath ||= m[2].split('/').map(decodeURIComponent).join('/');} }
          catch { /* No guessed image. */ }
        }
        if (!/^[a-z0-9][a-z0-9_-]{0,100}$/i.test(bucket) || !objectPath) {
          console.warn('[EMP V27.2] Exact published banner metadata missing',slug); return;
        }
        // V27.3: Vite local proxy + public Storage endpoint are tested in
        // V26.1's read-only audit (HTTP 206). SDK .download() may take an
        // authenticated object route and fail for anonymous public visitors.
        // Never put API keys in image URLs, query strings, HTML, or logs.
        const anonKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
        const configuredApi = import.meta.env.VITE_SUPABASE_URL;
        const localProxy = import.meta.env.DEV && import.meta.env.MODE === 'staging' &&
          import.meta.env.VITE_USE_CRM_PACKAGES === 'true' &&
          typeof window !== 'undefined' &&
          /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
        if (!anonKey || !configuredApi) {
          console.warn('[EMP V27.3] CRM Storage configuration missing',slug);
          return;
        }
        const base = localProxy
          ? window.location.origin + '/__crm_proxy'
          : String(configuredApi).replace(/\/+$/, '');
        const objectUrl = base + '/storage/v1/object/public/' +
          encodeURIComponent(bucket) + '/' +
          objectPath.split('/').map(segment => encodeURIComponent(segment)).join('/');
        const apiResponse = await fetch(objectUrl, {
          method: 'GET',
          headers: { apikey: anonKey, Authorization: 'Bearer ' + anonKey },
          redirect: 'error',
          cache: 'no-store',
        });
        if (!active) return;
        if (!apiResponse.ok) {
          console.warn('[EMP V27.3] Published Banner HTTP',apiResponse.status,slug);
          return;
        }
        const rawImage = await apiResponse.blob();
        if (!active) return;
        if (rawImage.size < 12) {
          console.warn('[EMP V27.3] Empty or truncated published banner',slug);
          return;
        }
        // Only display real supported banner image bytes, never API error HTML.
        const first = new Uint8Array(await rawImage.slice(0,12).arrayBuffer());
        const header = String.fromCharCode(...first);
        const isWebp = header.slice(0,4) === 'RIFF' && header.slice(8,12) === 'WEBP';
        const isPng = first[0] === 137 && header.slice(1,4) === 'PNG';
        const isJpeg = first[0] === 255 && first[1] === 216 && first[2] === 255;
        const mime = isWebp ? 'image/webp' : isPng ? 'image/png' : isJpeg ? 'image/jpeg' : '';
        if (!mime) {
          console.warn('[EMP V27.3] Published banner response was not a supported image',slug);
          return;
        }
        const file = rawImage.type === mime ? rawImage : new Blob([rawImage],{type:mime});
        console.info('[EMP V27.3] Published banner loaded',slug,mime,file.size+' bytes');
        const url=URL.createObjectURL(file);
        if (!active){URL.revokeObjectURL(url);return;}
        blobUrl=url;
        setResult({slug,overview:overview||undefined,image:url});
      } catch (error) {
        if(active) console.warn('[EMP V27.2] CRM package reader failed',slug,error instanceof Error?error.message:'Network error');
      }
    })();
    return () => { active=false; if(blobUrl) URL.revokeObjectURL(blobUrl); };
  },[slug]);
  return result?.slug === slug ? {overview:result.overview,image:result.image} : {};
}
