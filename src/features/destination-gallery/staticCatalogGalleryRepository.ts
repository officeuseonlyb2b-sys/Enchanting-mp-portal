import { destinationMediaCatalogue } from "../../data/destinationMediaCatalogue";
import { getPremiumDestination } from "../../premium-destinations/destinationRegistry";
import type { DestinationPhoto } from "../../premium-destinations/gallery/types/gallery";
import type {
  DestinationGallery,
  GalleryRepository,
} from "./galleryRepository";

function getPhotoAspect(asset: {
  width?: number;
  height?: number;
}): DestinationPhoto["aspect"] {
  if (!asset.width || !asset.height) return "landscape";
  const ratio = asset.width / asset.height;
  if (ratio < 0.9) return "portrait";
  if (ratio > 1.8) return "wide";
  if (ratio < 1.1) return "square";
  return "landscape";
}

function getCataloguePhotos(slug: string): DestinationPhoto[] | undefined {
  const media = destinationMediaCatalogue[slug];
  if (!media) return undefined;

  if (media.gallery?.length) {
    return [...media.gallery]
      .sort((a, b) => a.order - b.order)
      .map(({ asset, title, category, caption, focal, aspect }) => ({
        id: `${slug}-${asset.filename}`,
        title,
        category,
        image: asset.url,
        alt: asset.alt,
        caption,
        focal,
        aspect,
      }));
  }

  const content = getPremiumDestination(slug);
  if (!content) {
    throw new Error(`Missing registered destination content for gallery ${slug}`);
  }

  const highlights = content.highlights.map((highlight) => {
    const asset = media.roles.highlights[highlight.id];
    if (!asset) {
      throw new Error(
        `Missing catalogue gallery asset for ${slug} highlight ${highlight.id}`,
      );
    }
    return {
      id: `${slug}-${asset.filename}`,
      title: highlight.name,
      category: highlight.category,
      image: asset.url,
      alt: `${highlight.name} in ${content.title}`,
      caption: highlight.description,
      focal: "center center",
      aspect: getPhotoAspect(asset),
    };
  });
  const themes = content.themes.map((theme) => {
    const asset = media.roles.themes[theme.id];
    if (!asset) {
      throw new Error(
        `Missing catalogue gallery asset for ${slug} theme ${theme.id}`,
      );
    }
    return {
      id: `${slug}-${asset.filename}`,
      title: theme.title,
      category: "Theme",
      image: asset.url,
      alt: `${theme.title} in ${content.title}`,
      caption: theme.note,
      focal: "center center",
      aspect: getPhotoAspect(asset),
    };
  });

  return [
    {
      id: `${slug}-${media.roles.hero.filename}`,
      title: content.title,
      category: "Destination",
      image: media.roles.hero.url,
      alt: `${content.title} destination overview`,
      caption: content.subtitle,
      focal: "center center",
      aspect: getPhotoAspect(media.roles.hero),
    },
    ...highlights,
    ...themes,
  ];
}

export class StaticCatalogGalleryRepository implements GalleryRepository {
  async getGalleryByDestinationSlug(slug: string): Promise<DestinationGallery> {
    const normalized = slug.trim().toLowerCase();
    const photos = getCataloguePhotos(normalized);
    if (!photos) {
      return {
        destinationId: normalized,
        destinationSlug: normalized,
        galleryId: `${normalized}-static-catalogue`,
        revision: "unconfigured",
        publicationState: "unconfigured",
        items: [],
      };
    }

    if (photos.length !== 11) {
      throw new Error(
        `Expected 11 approved gallery images for ${normalized}, got ${photos.length}`,
      );
    }

    return {
      destinationId: normalized,
      destinationSlug: normalized,
      galleryId: `${normalized}-static-catalogue`,
      revision: `${normalized}-catalogue-v1`,
      publicationState: "published",
      items: photos.map((photo) => ({ ...photo })),
    };
  }

  async getGalleryRevision(slug: string): Promise<string | undefined> {
    const gallery = await this.getGalleryByDestinationSlug(slug);
    return gallery.publicationState === "error" ? undefined : gallery.revision;
  }
}
