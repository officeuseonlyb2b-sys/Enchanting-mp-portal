import { empHotels, hotelMedia } from "./empHotelCatalogue";

export interface ExperientialStay {
  id: string;
  name: string;
  location: string;
  stayType: string;
  shortDescription: string;
  experienceCues: string[];
  image: string;
  imageAlt: string;
  detailUrl?: string;
}

export const experientialStays: ExperientialStay[] = empHotels.filter(h => h.collection === "luxury").map(h => ({
  id:h.id, name:h.name, location:h.location, stayType:h.stayType, shortDescription:h.summary,
  experienceCues:h.experienceCues, image:hotelMedia(h.id).cover, imageAlt:h.name + ", " + h.location
}));
