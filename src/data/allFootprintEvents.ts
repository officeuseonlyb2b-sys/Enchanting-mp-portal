import { footprintEvents, type FootprintEvent } from "./footprints";
import { motionMarathons, type MotionMarathon } from "./motionMarathons";

export type AnyFootprintEvent = FootprintEvent | MotionMarathon;

function dedupeById(items: readonly AnyFootprintEvent[]): readonly AnyFootprintEvent[] {
  const seen = new Set<string>();
  const out: AnyFootprintEvent[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/**
 * Single centralized event collection shared by Homepage Footprints
 * and /about/mp-in-motion. Future events added to either source appear
 * automatically in both sections with dynamic years and counts.
 */
export const allFootprintEvents: readonly AnyFootprintEvent[] = dedupeById([
  ...footprintEvents,
  ...motionMarathons,
]);

export function getFootprintYears(events: readonly AnyFootprintEvent[]): number[] {
  return Array.from(new Set(events.map((event) => event.year))).sort((a, b) => a - b);
}

export function getEventsByYearFrom(
  events: readonly AnyFootprintEvent[],
  year: number,
): AnyFootprintEvent[] {
  return events.filter((event) => event.year === year);
}

export function getEventByIdFrom(
  events: readonly AnyFootprintEvent[],
  id: string,
): AnyFootprintEvent | undefined {
  return events.find((event) => event.id === id);
}

export const allFootprintYears: number[] = getFootprintYears(allFootprintEvents);

export function getAllEventsByYear(year: number): AnyFootprintEvent[] {
  return getEventsByYearFrom(allFootprintEvents, year);
}

export function getAllEventById(id: string): AnyFootprintEvent | undefined {
  return getEventByIdFrom(allFootprintEvents, id);
}
