/**
 * =============================================================================
 * CENTRALIZED DIGITALOCEAN SPACES & CATALOGUE CONFIGURATION — OUR FLEET
 * =============================================================================
 * Single source of truth for `/about/fleet` (grid, filters, carousel, lightbox,
 * demand-driven CDN discovery, and branded downloads).
 *
 * HOW TO CUSTOMIZE THIS CATALOGUE:
 * - Add a vehicle: Append a new `FleetVehicle` entry in `vehicles` at the exact
 *   position where it should appear (sequence is preserved strictly — never sorted).
 * - Remove a vehicle: Delete its entry from `vehicles`.
 * - Rename a vehicle: Update its `name` property in `vehicles`.
 * - Change display order: Move the entry up or down in `vehicles` (or adjust `order`).
 * - Change photo prefix: Edit `prefix` (must match flat `<prefix><slot>.webp` files
 *   in the CDN `/our-fleet/` folder, e.g. `tt9-1.webp`, `urbania17s-1.webp`, `sedan1.webp`).
 * - Change seating configuration: Edit `seatingConfiguration` (secondary card text) and/or
 *   `nominalSeats` (explicitly documented nominal seating number for seating range filter).
 *   Leave both omitted when not officially documented.
 * - Change initial visible card count: Edit `FLEET_INITIAL_VISIBLE_COUNT` (default: 9).
 * - Change maximum photo slots: Edit `FLEET_MAX_PHOTOS_PER_VEHICLE` (default: 20).
 * =============================================================================
 */

export const FLEET_CDN_BASE_URL =
  "https://enchanting-mp-b2b.blr1.cdn.digitaloceanspaces.com/our-fleet/";

export const FLEET_HERO_FILENAME = "hero.webp";
export const FLEET_MAX_PHOTOS_PER_VEHICLE = 20;
export const FLEET_INITIAL_VISIBLE_COUNT = 9;
export const FLEET_CAROUSEL_MAX_DISCOVERY_SLOT = 2; // Bounded progressive discovery when carousel enters view (slots 1..2 only)
export const FLEET_DISCOVERY_CONCURRENCY = 4;
export const FLEET_AVAILABLE_CACHE_TTL_MS = 5 * 60 * 1000;
export const FLEET_MISSING_CACHE_TTL_MS = 3 * 60 * 1000;
export const FLEET_NETWORK_ERROR_RETRY_MS = 30 * 1000;

/**
 * Grid category IDs:
 * 1 = Sedan
 * 2 = SUV / MPV
 * 3 = Tempo Traveller
 * 4 = Urbania
 * 5 = Coaches
 */
export type FleetVehicleType = 1 | 2 | 3 | 4 | 5;

export interface FleetVehicle {
  /** Stable unique frontend identifier */
  readonly id: string;
  /** Official 1-based sequence order */
  readonly order: number;
  /** Flat DigitalOcean filename prefix (`<prefix>1.webp` .. `<prefix>20.webp`) */
  readonly prefix: string;
  /** Exact official display name */
  readonly name: string;
  /** Vehicle category identifier */
  readonly type: FleetVehicleType;
  /** Optional explicitly documented nominal seating number (for range filter only) */
  readonly nominalSeats?: number;
  /** Optional documented internal seating configuration subtitle shown below title */
  readonly seatingConfiguration?: string;
}

export interface FleetPhoto {
  key: string;
  vehicleId: string;
  prefix: string;
  slot: number;
  type: FleetVehicleType;
  label: string;
  url: string;
}

export const types = [
  "All Vehicles",
  "Sedan",
  "SUV / MPV",
  "Tempo Traveller",
  "Urbania",
  "Coaches",
] as const;

export const carouselCategories = [
  "All Vehicles",
  "Cars & SUVs",
  "Tempo Travellers",
  "Urbania",
  "Coaches",
] as const;

export const seatingRanges = ["All Seating", "1–5", "6–9", "10–20", "21+"] as const;

export function matchesSeatingRange(vehicle: FleetVehicle, rangeIndex: number): boolean {
  if (!rangeIndex) return true;
  if (typeof vehicle.nominalSeats !== "number") return false;
  if (rangeIndex === 1) return vehicle.nominalSeats <= 5;
  if (rangeIndex === 2) return vehicle.nominalSeats >= 6 && vehicle.nominalSeats <= 9;
  if (rangeIndex === 3) return vehicle.nominalSeats >= 10 && vehicle.nominalSeats <= 20;
  return vehicle.nominalSeats >= 21;
}

export function getCarouselCategoryForVehicleType(type: FleetVehicleType): number {
  if (type === 1 || type === 2) return 1; // Cars & SUVs
  return type - 1; // 3 -> 2 (Tempo Travellers), 4 -> 3 (Urbania), 5 -> 4 (Coaches)
}

export const vehicles: readonly FleetVehicle[] = [
  {
    id: "ac-sedan",
    order: 1,
    prefix: "sedan",
    name: "AC Sedan (Swift Dzire / Etios / Aura)",
    type: 1,
  },
  {
    id: "ac-ertiga-rumion",
    order: 2,
    prefix: "ertiga",
    name: "AC Ertiga / Rumion",
    type: 2,
  },
  {
    id: "ac-toyota-innova-crysta",
    order: 3,
    prefix: "innova",
    name: "AC Toyota Innova Crysta",
    type: 2,
  },
  {
    id: "hycross",
    order: 4,
    prefix: "hycross",
    name: "AC Toyota Innova Hycross",
    type: 2,
  },
  {
    id: "ac-toyota-fortuner",
    order: 5,
    prefix: "fortuner",
    name: "AC Toyota Fortuner",
    type: 2,
  },
  {
    id: "tempo-traveller-1x1-09",
    order: 6,
    prefix: "tt9-",
    name: "Tempo Traveller 1×1 – 09 Seater",
    type: 3,
    nominalSeats: 9,
    seatingConfiguration: "06 Maharaja Seats + Sofa",
  },
  {
    id: "urbania-1x1-09-modified",
    order: 7,
    prefix: "urbania9-",
    name: "Urbania 1×1 – 09 Seater Modified",
    type: 4,
    nominalSeats: 9,
    seatingConfiguration: "09 Maharaja Seats",
  },
  {
    id: "tempo-traveller-1x1-12",
    order: 8,
    prefix: "tt12-",
    name: "Tempo Traveller 1×1 – 12 Seater",
    type: 3,
    nominalSeats: 12,
    seatingConfiguration: "08 Maharaja Seats + Sofa",
  },
  {
    id: "tempo-traveller-1x1-13",
    order: 9,
    prefix: "tt13a-",
    name: "Tempo Traveller 1×1 – 13 Seater",
    type: 3,
    nominalSeats: 13,
    seatingConfiguration: "10 Maharaja Seats + Sofa",
  },
  {
    id: "tempo-traveller-2x1-13",
    order: 10,
    prefix: "tt13b-",
    name: "Tempo Traveller 2×1 – 13 Seater",
    type: 3,
    nominalSeats: 13,
    seatingConfiguration: "09 Modified Seats + Sofa",
  },
  {
    id: "tempo-traveller-2x1-17",
    order: 11,
    prefix: "tt17-",
    name: "Tempo Traveller 2×1 – 17 Seater",
    type: 3,
    nominalSeats: 17,
    seatingConfiguration: "12 Modified Seats + Sofa",
  },
  {
    id: "urbania-2x1-17-standard",
    order: 12,
    prefix: "urbania17s-",
    name: "Urbania 2×1 – 17 Seater Standard",
    type: 4,
    nominalSeats: 17,
    seatingConfiguration: "11 Rear Seats + 02 Front Seats",
  },
  {
    id: "urbania-2x1-17-modified",
    order: 13,
    prefix: "urbania17m-",
    name: "Urbania 2×1 – 17 Seater Modified",
    type: 4,
    nominalSeats: 17,
    seatingConfiguration: "11 Rear Seats + 02 Front Seats",
  },
  {
    id: "tempo-traveller-2x1-20",
    order: 14,
    prefix: "tt20-",
    name: "Tempo Traveller 2×1 – 20 Seater",
    type: 3,
    nominalSeats: 20,
    seatingConfiguration: "15 Modified Seats + Sofa",
  },
  {
    id: "tempo-traveller-2x2-25",
    order: 15,
    prefix: "tt25-",
    name: "Tempo Traveller 2×2 – 25 Seater",
    type: 3,
    nominalSeats: 25,
    seatingConfiguration: "20 Modified Seats + Sofa",
  },
  {
    id: "ac-mini-coach-27",
    order: 16,
    prefix: "coach27-",
    name: "AC Mini Coach – 27 Seater",
    type: 5,
    nominalSeats: 27,
  },
  {
    id: "ac-large-coach-35",
    order: 17,
    prefix: "coach35-",
    name: "AC Large Coach – 35 Seater",
    type: 5,
    nominalSeats: 35,
  },
  {
    id: "ac-large-coach-40",
    order: 18,
    prefix: "coach40-",
    name: "AC Large Coach – 40 Seater",
    type: 5,
    nominalSeats: 40,
  },
  {
    id: "ac-large-coach-45",
    order: 19,
    prefix: "coach45-",
    name: "AC Large Coach – 45 Seater",
    type: 5,
    nominalSeats: 45,
  },
  {
    id: "ac-large-coach-volvo-style-45",
    order: 20,
    prefix: "volvostyle45-",
    name: "AC Large Coach (Volvo Style) – 45 Seater",
    type: 5,
    nominalSeats: 45,
  },
  {
    id: "ac-volvo-45",
    order: 21,
    prefix: "volvo",
    name: "AC Volvo – 45 Seater",
    type: 5,
    nominalSeats: 45,
  },
];

export function buildFleetImageUrl(filename: string): string {
  const base = FLEET_CDN_BASE_URL.endsWith("/") ? FLEET_CDN_BASE_URL : `${FLEET_CDN_BASE_URL}/`;
  return `${base}${filename}`;
}

export const FLEET_HERO_URL = buildFleetImageUrl(FLEET_HERO_FILENAME);

export function buildVehiclePhotoFilename(prefix: string, slot: number): string {
  return `${prefix}${slot}.webp`;
}

export function buildVehiclePhotoUrl(prefix: string, slot: number): string {
  return buildFleetImageUrl(buildVehiclePhotoFilename(prefix, slot));
}

export function createVehiclePhotoCandidate(vehicle: FleetVehicle, slot: number): FleetPhoto {
  const key = `${vehicle.prefix}${slot}`;
  return {
    key,
    vehicleId: vehicle.id,
    prefix: vehicle.prefix,
    slot,
    type: vehicle.type,
    label: vehicle.name,
    url: buildVehiclePhotoUrl(vehicle.prefix, slot),
  };
}

/**
 * Interleaved candidate order: slot 1 covers first across all vehicles, then
 * slot 2 across all vehicles, ..., up to slot 20.
 */
export const allFleetPhotoCandidates: readonly FleetPhoto[] = Array.from(
  { length: FLEET_MAX_PHOTOS_PER_VEHICLE },
  (_, slotZero) => vehicles.map((vehicle) => createVehiclePhotoCandidate(vehicle, slotZero + 1)),
).flat();

export const fleetCoverCandidates: readonly FleetPhoto[] = allFleetPhotoCandidates.filter(
  (candidate) => candidate.slot === 1,
);

export const fleetCarouselBoundedCandidates: readonly FleetPhoto[] = allFleetPhotoCandidates.filter(
  (candidate) => candidate.slot <= FLEET_CAROUSEL_MAX_DISCOVERY_SLOT,
);
