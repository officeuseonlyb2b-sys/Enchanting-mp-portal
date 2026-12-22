/**
 * Presentation-layer contracts and helpers for Homepage Upcoming Group Tours
 * and Curated Luxury Premium Packages.
 *
 * Intentionally decoupled from dummy seed arrays so sections render safely
 * with zero, one, or multiple backend-supplied records.
 */

export type DepartureStatus =
  | "available"
  | "few-seats"
  | "sold-out"
  | "completed"
  | "on-request";

export interface TourDeparture {
  id: string;
  /** ISO 8601 date string: YYYY-MM-DD */
  date: string;
  status: DepartureStatus;
  availableSeats?: number;
}

export interface UpcomingGroupTour {
  id: string;
  tourCode: string;
  title: string;
  category: string;
  groupType: string;
  days: number;
  nights: number;
  /** Ordered route stops */
  route: string[];
  /** Short editorial summary */
  summary: string;
  /** Genuine supplied package poster URL (optional until uploaded) */
  image?: string | null;
  /** Accessible alt text for the tour poster */
  imageAlt?: string;
  /** Authorized trade starting price only; never fabricated on client */
  startingPrice?: number;
  currency?: "INR";
  departureKind: "Guaranteed Departure" | "Fixed Departure";
  departures: TourDeparture[];
  /** Optional SPA-safe tour detail URL */
  tourUrl?: string;
  /** Optional Create Query URL — falls back to /create-query */
  queryUrl?: string;
  bookingUrl?: string;
}

export interface PremiumPackage {
  id: string;
  title: string;
  category: string;
  duration: string;
  nights: number;
  route: string[];
  shortDescription: string;
  signatureCues: string[];
  /** Genuine supplied package poster URL (optional until uploaded) */
  image?: string | null;
  imageAlt?: string;
  journeyDesignUrl?: string;
  proposalUrl?: string;
  featured?: boolean;
}

export const DEPARTURE_STATUS_LABEL: Record<DepartureStatus, string> = {
  available: "Available",
  "few-seats": "Few Seats",
  "sold-out": "Sold Out",
  completed: "Completed",
  "on-request": "On Request",
};

const BUSINESS_TIMEZONE = "Asia/Kolkata";

/**
 * Returns YYYY-MM-DD in the portal's business timezone (Asia/Kolkata).
 */
export function getBusinessTodayISO(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/**
 * Evaluates a departure's effective display status, marking past dates in the
 * business timezone as "completed".
 */
export function resolveEffectiveDepartureStatus(
  departure: TourDeparture,
  now: Date = new Date(),
): DepartureStatus {
  if (departure.status === "completed") return "completed";
  if (departure.date && departure.date < getBusinessTodayISO(now)) {
    return "completed";
  }
  return departure.status;
}

/**
 * Completed and sold-out departures remain visible but cannot be booked.
 */
export function isDepartureBookable(status: DepartureStatus): boolean {
  return status !== "completed" && status !== "sold-out";
}

/**
 * Returns the ID of the first open (available / few-seats) departure,
 * falling back to an on-request departure or the first listed departure.
 */
export function getDefaultDepartureId(
  tour: UpcomingGroupTour,
  now: Date = new Date(),
): string {
  const departures = tour.departures ?? [];
  if (departures.length === 0) return "";
  const open = departures.find((d) => {
    const status = resolveEffectiveDepartureStatus(d, now);
    return status === "available" || status === "few-seats";
  });
  const bookable = departures.find((d) =>
    isDepartureBookable(resolveEffectiveDepartureStatus(d, now)),
  );
  return (open ?? bookable ?? departures[0])?.id ?? "";
}
