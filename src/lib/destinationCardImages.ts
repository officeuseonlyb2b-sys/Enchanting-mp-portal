import type { SyntheticEvent } from "react";
import type { Destination } from "../types";
import { destinationCardImageManifest } from "../data/destinationCardImages.generated";
import { destinationMediaCatalogue } from "../data/destinationMediaCatalogue";

const PRIMARY_THEME_FOLDERS: Record<string, string> = {
  nature: "nature",
  heritage: "heritage",
  wildlife: "wildlife",
  spirituality: "spiritual",
};

export function getDestinationCardImage(destination: Destination): string {
  const catalogueImage =
    destinationMediaCatalogue[destination.slug]?.roles.destinationCard.url;
  if (catalogueImage) return catalogueImage;

  const folder = PRIMARY_THEME_FOLDERS[destination.themes[0] ?? ""];
  const entry = folder ? destinationCardImageManifest[folder]?.[destination.slug] : undefined;
  if (entry) return `${entry.path}?v=${entry.version}`;
  return destination.image || "";
}

export function getDestinationCardFallbackImage(destination: Destination): string {
  const catalogueEntry = destinationMediaCatalogue[destination.slug];
  if (catalogueEntry) {
    const approvedHighlight = Object.values(catalogueEntry.roles.highlights)[0];
    return (approvedHighlight ?? catalogueEntry.roles.hero).url;
  }
  return destination.image || "";
}

export function handleDestinationCardImageError(
  event: SyntheticEvent<HTMLImageElement>,
  destination: Destination,
) {
  const image = event.currentTarget;
  const fallback = getDestinationCardFallbackImage(destination);
  if (
    image.dataset.destinationFallback !== "true" &&
    fallback &&
    fallback !== (image.currentSrc || image.src)
  ) {
    image.dataset.destinationFallback = "true";
    image.src = fallback;
    return;
  }

  image.onerror = null;
  image.style.display = "none";
  if (image.parentElement) {
    image.parentElement.style.background =
      "linear-gradient(135deg, rgba(23, 56, 42, 0.9) 0%, rgba(6, 30, 21, 0.96) 100%)";
  }
}
