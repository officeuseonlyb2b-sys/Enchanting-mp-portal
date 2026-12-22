import type { PackagePhotoConfig, PublicPackage, ResolvedPhoto } from './types';
import { getPackagePhotos } from './photoMapping';

export interface PackageBanner {
  url?: string;
  bucket?: string;
  path?: string;
  alt?: string;
  focalPosition?: string;
  version?: string;
}

export const PACKAGE_BANNER_PLACEHOLDER = '/package-assets/package-banner-placeholder.svg';

/**
 * The staging publisher may emit an INTERNAL SUPABASE_URL in media.banner.url.
 * Its approved public bucket and exact object path also travel in the public
 * DTO; use those explicit identifiers with the browser's configured CRM API
 * gateway so the original uploaded image is reachable on the Portal.
 * Never infer images from names, destinations or demo galleries.
 */
export function publishedCrmBannerUrl(banner: PublicPackage['media']['banner']): string | undefined {
  if (!banner) return undefined;
  const api = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  if (api && /^https:\/\//i.test(api) &&
      banner.bucket === 'portal-package-banners-public' &&
      typeof banner.path === 'string' && banner.path.length > 0 &&
      !banner.path.split('/').some(segment => !segment || segment === '.' || segment === '..')) {
    const encodedPath = banner.path.split('/').map(encodeURIComponent).join('/');
    const version = banner.version ? `?v=${encodeURIComponent(banner.version)}` : '';
    return `${api.replace(/\/$/, '')}/storage/v1/object/public/${banner.bucket}/${encodedPath}${version}`;
  }
  // An explicit browser-reachable CDN URL remains valid for older payloads.
  if (banner.url && /^https:\/\//i.test(banner.url)) return banner.url;
  return undefined;
}

export function resolvePackageBanner(pkg: PublicPackage, production = false): ResolvedPhoto {
  const banner = pkg.media.banner;
  const browserUrl = publishedCrmBannerUrl(banner);
  if (browserUrl && banner) {
    return {
      src: browserUrl,
      alt: banner.alt || `${pkg.title} package banner`,
      isDemo: false,
      source: 'backend',
      focalPosition: banner.focalPosition,
      version: banner.version,
    };
  }

  if (!production) {
    return { ...getPackagePhotos(pkg).hero, source: 'local-demo' };
  }

  return {
    src: PACKAGE_BANNER_PLACEHOLDER,
    alt: `${pkg.title} package banner is not available`,
    isDemo: false,
    source: 'placeholder',
  };
}

export function resolvePackageMedia(pkg: PublicPackage, production = false): PackagePhotoConfig {
  const photos = getPackagePhotos(pkg);
  return { ...photos, hero: resolvePackageBanner(pkg, production) };
}
