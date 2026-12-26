import { empHotels, hotelMedia } from "./empHotelCatalogue";

export type FeaturedAccommodation = {
  id: string;
  name: string;
  destination: string;
  destinationSlug: string;
  propertyType: string;
  summary: string;
  amenities: readonly string[];
  image: string;
  imageAlt: string;
  videoUrl?: string;
  /** Links to the real master destination page — /destinations/:slug */
  route: string;
  /** Points to the real Create Query workflow */
  queryUrl: string;
};

export const featuredAccommodations: FeaturedAccommodation[] = empHotels.filter(h => h.collection === "featured").map(h => ({
  id:h.id, name:h.name, destination:h.location, destinationSlug:h.destinationSlug,
  propertyType:h.sourceCategory || h.stayType, summary:h.summary, amenities:h.amenities,
  image:hotelMedia(h.id).cover, imageAlt:h.name + ", " + h.location,
  route:"/destinations/"+h.destinationSlug, queryUrl:"/create-query"
}));

/** Returns unique destination names in the order they first appear in the array. */
export function getAccommodationDestinations(): string[] {
  return Array.from(new Set(featuredAccommodations.map((item) => item.destination)));
}

/** Returns all properties for a given destination label. */
export function getPropertiesByDestination(destination: string): readonly FeaturedAccommodation[] {
  return featuredAccommodations.filter((item) => item.destination === destination);
}

/** Returns the property count for a given destination. */
export function getPropertyCount(destination: string): number {
  return featuredAccommodations.filter((item) => item.destination === destination).length;
}
