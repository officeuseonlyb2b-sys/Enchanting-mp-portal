/**
 * Load the exact CRM-published banner over the browser-configured public API.
 *
 * The staging CRM gateway requires an apikey header even when the Storage
 * bucket itself is public. A CSS background or <img src> cannot attach this
 * header and receives 401 ("No API key found"). Download the exact published
 * object with the browser-safe Supabase publishable key and show its Blob URL.
 *
 * No private key, supplier pricing, image guessing or Storage writes.
 */
import { useEffect, useState } from 'react';
import { getSupabaseClientBoundary } from '../../lib/supabaseClient';
import { publishedCrmBannerUrl } from './mediaResolver';
import type { PublicPackage } from './types';

export function usePublishedCrmBanner(pkg: PublicPackage | undefined, enabled = true): string | undefined {
  const bucket = pkg?.media.banner?.bucket;
  const path = pkg?.media.banner?.path;
  const version = pkg?.media.banner?.version;
  const [imageUrl, setImageUrl] = useState<string | undefined>();

  useEffect(() => {
    setImageUrl(undefined);
    if (!enabled || bucket !== 'portal-package-banners-public' || !path) return;

    const config = getSupabaseClientBoundary();
    const fetchUrl = publishedCrmBannerUrl({ bucket, path, version });
    if (!config || !fetchUrl) return;

    let active = true;
    let objectUrl: string | undefined;
    const controller = new AbortController();
    const headers: Record<string, string> = { apikey: config.publishableKey };
    // JWT-shaped public anon keys are also accepted as Authorization by
    // the gateway. Opaque sb_publishable_ keys must NOT be sent as Bearer.
    if (/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(config.publishableKey)) {
      headers.Authorization = `Bearer ${config.publishableKey}`;
    }

    void fetch(fetchUrl, { method: 'GET', headers, mode: 'cors', signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const blob = await response.blob();
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type) || blob.size < 128) {
          throw new Error('Storage response is not a complete supported image');
        }
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setImageUrl(objectUrl);
      })
      .catch((error: unknown) => {
        if (!active || controller.signal.aborted) return;
        console.warn('[CRM package banner] Read failed (showing neutral placeholder)', error);
      });

    return () => {
      active = false;
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [bucket, path, version, enabled]);

  return imageUrl;
}
