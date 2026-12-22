/**
 * UpcomingGroupsSection
 *
 * Departure Spotlight for Upcoming Groups & Fixed Tours.
 * Safe across zero, one, and multiple genuine supplied tour records.
 * When empty, displays static branded placeholder containers and a clean
 * "Create Custom Query" CTA without fake tours, dates, seats, or prices.
 */

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  DEPARTURE_STATUS_LABEL,
  getDefaultDepartureId,
  isDepartureBookable,
  resolveEffectiveDepartureStatus,
  type DepartureStatus,
  type TourDeparture,
  type UpcomingGroupTour,
} from "../../types/homePackages";
import { EditorialSectionHeading } from "./EditorialSectionHeading";
import { BrandedEmptyPlaceholder } from "./BrandedEmptyPlaceholder";
import { PremiumTilt } from "../ui/PremiumTilt";
import { Link } from "../../router/Router";
import "./UpcomingGroupsSection.css";

export type {
  DepartureStatus,
  TourDeparture,
  UpcomingGroupTour,
} from "../../types/homePackages";

export interface UpcomingGroupsSectionProps {
  tours?: UpcomingGroupTour[];
  /** Enable only when prices have been authorized for the active user */
  canShowPrice?: boolean;
  /** Enable direct departure booking actions when authorized */
  canBookDeparture?: boolean;
}

const EMPTY_DATE_SLOTS = [0, 1, 2] as const;
const EMPTY_PICKER_SLOTS = [0, 1, 2, 3] as const;

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year || 2000, (month ?? 1) - 1, day ?? 1);
}

function formatDepartureParts(iso: string): { day: string; month: string } {
  const date = parseISODate(iso);
  return {
    day: pad2(date.getDate()),
    month: date
      .toLocaleDateString("en-GB", { month: "short" })
      .toUpperCase(),
  };
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatReadableDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function seatsCopy(
  departure: TourDeparture,
  effectiveStatus: DepartureStatus,
): string | null {
  if (effectiveStatus === "completed") {
    return "This departure date has passed.";
  }
  if (effectiveStatus === "sold-out") {
    return "This departure is sold out. Raise a query for waitlist or the next date.";
  }
  if (effectiveStatus === "on-request") {
    return "On request — confirm availability with the operations desk before selling.";
  }
  if (typeof departure.availableSeats === "number") {
    const n = departure.availableSeats;
    return n === 1
      ? "1 seat remaining on this departure."
      : `${n} seats remaining on this departure.`;
  }
  return null;
}

/* -------------------------------------------------------------------------- */
/* Empty State Presentation                                                   */
/* -------------------------------------------------------------------------- */

function UpcomingGroupsEmpty({ headingId }: { headingId: string }) {
  return (
    <section
      id="upcoming-groups"
      className="ug-section"
      aria-labelledby={headingId}
    >
      <div className="ug-inner">
        <div id={headingId}>
          <EditorialSectionHeading
            eyebrow="GUARANTEED & FIXED DEPARTURES"
            scriptWord="Upcoming"
            title="Groups & Fixed Tours"
            intro="Guaranteed departures. Clear dates. Ready to sell — share directly with your clients."
          />
        </div>

        <div
          className="ug-spotlight ug-spotlight--empty"
          style={{ marginTop: "clamp(2rem, 3.5vw, 3rem)" }}
        >
          {/* Left media branded placeholder */}
          <div className="ug-media ug-media--empty" aria-hidden="true">
            <BrandedEmptyPlaceholder tone="sandstone" size="lg" />
          </div>

          {/* Right structured empty layout + accessible primary CTA */}
          <div className="ug-panel ug-panel--empty">
            <div className="ug-panel-placeholders" aria-hidden="true">
              <div className="ug-ph-top">
                <span className="ug-ph-pill" />
                <span className="ug-ph-count" />
              </div>

              <span className="ug-ph-code" />
              <span className="ug-ph-title" />
              <span className="ug-ph-title ug-ph-title--short" />

              <div className="ug-ph-meta">
                <span className="ug-ph-chip" />
                <span className="ug-ph-chip ug-ph-chip--wide" />
              </div>

              <div className="ug-ph-summary">
                <span className="ug-ph-line" />
                <span className="ug-ph-line ug-ph-line--mid" />
              </div>

              <div className="ug-departures ug-departures--empty">
                <div className="ug-dates ug-dates--empty">
                  {EMPTY_DATE_SLOTS.map((slot) => (
                    <div key={slot} className="ug-date ug-date--empty">
                      <BrandedEmptyPlaceholder tone="sandstone" size="xs" />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="ug-actions ug-actions--empty">
              <Link className="ug-btn ug-btn--primary" to="/create-query">
                Create Custom Query
                <span className="ug-btn__arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* Non-interactive placeholder picker strip matching normal composition */}
        <div className="ug-picker ug-picker--empty" aria-hidden="true">
          <div className="ug-picker__list ug-picker__list--empty">
            {EMPTY_PICKER_SLOTS.map((slot) => (
              <div key={slot} className="ug-pick--empty" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Populated Presentation (1 or Multiple Supplied Tours)                      */
/* -------------------------------------------------------------------------- */

function UpcomingGroupsPopulated({
  tours,
  canShowPrice,
  canBookDeparture,
}: {
  tours: UpcomingGroupTour[];
  canShowPrice: boolean;
  canBookDeparture: boolean;
}) {
  const headingId = useId();
  const spotlightId = useId();
  const datesLabelId = useId();
  const pickerLabelId = useId();

  const [selectedTourId, setSelectedTourId] = useState(tours[0]?.id ?? "");
  const selectedTour =
    tours.find((tour) => tour.id === selectedTourId) ?? tours[0];

  const [selectedDepartureId, setSelectedDepartureId] = useState(() =>
    selectedTour ? getDefaultDepartureId(selectedTour) : "",
  );

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const tourBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const dateBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    if (!selectedTour) return;
    const departures = selectedTour.departures ?? [];
    const stillValid = departures.some(
      (departure) => departure.id === selectedDepartureId,
    );
    if (!stillValid) {
      setSelectedDepartureId(getDefaultDepartureId(selectedTour));
    }
  }, [selectedTour, selectedDepartureId]);

  if (!selectedTour) {
    return <UpcomingGroupsEmpty headingId={headingId} />;
  }

  const departures = selectedTour.departures ?? [];
  const selectedDeparture =
    departures.find((d) => d.id === selectedDepartureId) ?? departures[0];

  const selectedEffectiveStatus = selectedDeparture
    ? resolveEffectiveDepartureStatus(selectedDeparture)
    : undefined;
  const selectedBookable = selectedEffectiveStatus
    ? isDepartureBookable(selectedEffectiveStatus)
    : true;

  const selectedIndex = Math.max(
    0,
    tours.findIndex((tour) => tour.id === selectedTour.id),
  );
  const hasMultipleTours = tours.length > 1;

  const liveMessage = selectedDeparture && selectedEffectiveStatus
    ? `${selectedTour.title}. ${formatReadableDate(selectedDeparture.date)}, ${DEPARTURE_STATUS_LABEL[selectedEffectiveStatus]}.`
    : selectedTour.title;

  const selectTour = (tour: UpcomingGroupTour, focus = false) => {
    setSelectedTourId(tour.id);
    setSelectedDepartureId(getDefaultDepartureId(tour));
    if (focus) {
      const index = tours.findIndex((item) => item.id === tour.id);
      requestAnimationFrame(() => tourBtnRefs.current[index]?.focus());
    }
  };

  const onTourKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const last = tours.length - 1;
    let next = index;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      next = index === last ? 0 : index + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      next = index === 0 ? last : index - 1;
    } else if (event.key === "Home") {
      event.preventDefault();
      next = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      next = last;
    } else {
      return;
    }

    const target = tours[next];
    if (target) selectTour(target, true);
  };

  const selectDeparture = (departure: TourDeparture, focus = false) => {
    setSelectedDepartureId(departure.id);
    if (focus) {
      const index = departures.findIndex((item) => item.id === departure.id);
      requestAnimationFrame(() => dateBtnRefs.current[index]?.focus());
    }
  };

  const onDateKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    const last = departures.length - 1;
    if (last < 0) return;
    let next = index;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      next = index === last ? 0 : index + 1;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      next = index === 0 ? last : index - 1;
    } else if (event.key === "Home") {
      event.preventDefault();
      next = 0;
    } else if (event.key === "End") {
      event.preventDefault();
      next = last;
    } else {
      return;
    }

    const target = departures[next];
    if (target) selectDeparture(target, true);
  };

  const seatNote =
    selectedDeparture && selectedEffectiveStatus
      ? seatsCopy(selectedDeparture, selectedEffectiveStatus)
      : null;

  const queryHref = selectedTour.queryUrl ?? "/create-query";

  return (
    <section
      id="upcoming-groups"
      className="ug-section"
      aria-labelledby={headingId}
    >
      <div className="ug-inner">
        <EditorialSectionHeading
          eyebrow="GUARANTEED & FIXED DEPARTURES"
          scriptWord="Upcoming"
          title="Groups & Fixed Tours"
          intro="Guaranteed departures. Clear dates. Ready to sell — share directly with your clients."
        />

        <p className="ug-sr" aria-live="polite" aria-atomic="true">
          {liveMessage}
        </p>

        <PremiumTilt
          strength="featured"
          className="ug-spotlight-tilt"
          id={spotlightId}
          style={{ marginTop: "clamp(2rem, 3.5vw, 3rem)" }}
        >
          <div className="ug-spotlight">
            {/* Image / Branded Placeholder Pane */}
            <div className="ug-media">
              {tours.map((tour) => {
                const isActive = tour.id === selectedTour.id;
                const hasValidPoster = Boolean(tour.image) && !failedImages[tour.id];

                if (!isActive) return null;

                if (!hasValidPoster) {
                  return (
                    <BrandedEmptyPlaceholder
                      key={tour.id}
                      tone="sandstone"
                      size="lg"
                      className="ug-media__placeholder"
                    />
                  );
                }

                return (
                  <img
                    key={tour.id}
                    className="ug-media__img is-active"
                    src={tour.image as string}
                    alt={tour.imageAlt || tour.title}
                    loading="lazy"
                    decoding="async"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [tour.id]: true }))
                    }
                  />
                );
              })}
              {hasMultipleTours && (
                <p className="ug-media__index" aria-hidden="true">
                  {pad2(selectedIndex + 1)} / {pad2(tours.length)}
                </p>
              )}
            </div>

            {/* Content Panel */}
            <div className="ug-panel">
              <div className="ug-panel__body" key={selectedTour.id}>
                <div className="ug-panel__top">
                  <p className="ug-badge">{selectedTour.departureKind}</p>
                  {hasMultipleTours && (
                    <span className="ug-panel__count" aria-hidden="true">
                      {pad2(selectedIndex + 1)} / {pad2(tours.length)}
                    </span>
                  )}
                </div>

                <p className="ug-code">{selectedTour.tourCode}</p>

                <h3 className="ug-tour-title" id={headingId}>
                  {selectedTour.title}
                </h3>

                <div className="ug-meta">
                  <p className="ug-meta__item">
                    {pad2(selectedTour.days)} Days
                    <span className="ug-meta__dot" aria-hidden="true">
                      •
                    </span>
                    {pad2(selectedTour.nights)} Nights
                  </p>
                  <span className="ug-meta__dot" aria-hidden="true">
                    •
                  </span>
                  <p className="ug-meta__item">{selectedTour.groupType}</p>
                </div>

                <p
                  className="ug-route"
                  aria-label={`Route: ${selectedTour.route.join(" to ")}`}
                >
                  {selectedTour.route.map((stop, index) => (
                    <span key={`${selectedTour.id}-${stop}`}>
                      {stop}
                      {index < selectedTour.route.length - 1 ? (
                        <span className="ug-route__sep" aria-hidden="true">
                          →
                        </span>
                      ) : null}
                    </span>
                  ))}
                </p>

                <p className="ug-summary">{selectedTour.summary}</p>

                {canShowPrice && typeof selectedTour.startingPrice === "number" ? (
                  <p className="ug-price">
                    <span className="ug-price__from">Starting from</span>
                    <span className="ug-price__value">
                      {formatPrice(
                        selectedTour.startingPrice,
                        selectedTour.currency ?? "INR",
                      )}
                    </span>
                    <span className="ug-price__note">per person</span>
                  </p>
                ) : null}

                {/* Departure Dates */}
                {departures.length > 0 && (
                  <div className="ug-departures">
                    <p className="ug-departures__label" id={datesLabelId}>
                      Upcoming Departures
                    </p>
                    <div
                      className="ug-dates"
                      role="radiogroup"
                      aria-labelledby={datesLabelId}
                    >
                      {departures.map((departure, index) => {
                        const parts = formatDepartureParts(departure.date);
                        const isSelected = departure.id === selectedDeparture?.id;
                        const effectiveStatus =
                          resolveEffectiveDepartureStatus(departure);
                        const statusLabel =
                          DEPARTURE_STATUS_LABEL[effectiveStatus];
                        const isClosed = !isDepartureBookable(effectiveStatus);

                        return (
                          <button
                            key={departure.id}
                            type="button"
                            className={[
                              "ug-date",
                              isSelected ? "is-selected" : "",
                              isClosed ? "is-sold" : "",
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            data-status={effectiveStatus}
                            role="radio"
                            aria-checked={isSelected}
                            aria-label={`${formatReadableDate(departure.date)}, ${statusLabel}`}
                            ref={(node) => {
                              dateBtnRefs.current[index] = node;
                            }}
                            tabIndex={isSelected ? 0 : -1}
                            onClick={() => selectDeparture(departure)}
                            onKeyDown={(event) => onDateKeyDown(event, index)}
                          >
                            <span>
                              <span className="ug-date__day">{parts.day}</span>
                              <span className="ug-date__month">
                                {parts.month}
                              </span>
                            </span>
                            <span className="ug-date__status">
                              {statusLabel}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {seatNote ? (
                      <p className="ug-seats">{seatNote}</p>
                    ) : (
                      <p className="ug-seats" aria-hidden="true" />
                    )}
                  </div>
                )}

                {/* Actions Row */}
                <div className="ug-actions">
                  {selectedTour.tourUrl ? (
                    <Link
                      className="ug-btn ug-btn--ghost"
                      to={selectedTour.tourUrl}
                    >
                      View Tour
                      <span className="ug-btn__arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  ) : null}

                  {selectedTour.bookingUrl &&
                  (!canBookDeparture || !selectedBookable) ? (
                    <button
                      type="button"
                      className="ug-btn ug-btn--disabled"
                      disabled
                      aria-disabled="true"
                    >
                      {selectedEffectiveStatus === "completed"
                        ? "Completed"
                        : selectedEffectiveStatus === "sold-out"
                          ? "Sold Out"
                          : "Unavailable"}
                    </button>
                  ) : selectedTour.bookingUrl && canBookDeparture && selectedBookable ? (
                    <Link
                      className="ug-btn ug-btn--primary"
                      to={selectedTour.bookingUrl}
                    >
                      Book Departure
                      <span className="ug-btn__arrow" aria-hidden="true">
                        →
                      </span>
                    </Link>
                  ) : null}

                  <Link className="ug-btn ug-btn--primary" to={queryHref}>
                    {selectedTour.bookingUrl ? "Create Custom Query" : "Create Query"}
                    <span className="ug-btn__arrow" aria-hidden="true">
                      →
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </PremiumTilt>

        {hasMultipleTours && (
          <nav className="ug-picker" aria-labelledby={pickerLabelId}>
            <p className="ug-picker__label" id={pickerLabelId}>
              Other Fixed Tours
            </p>
            <div
              className="ug-picker__list"
              role="listbox"
              aria-label="Fixed tours"
              aria-orientation="horizontal"
            >
              {tours.map((tour, index) => {
                const isSelected = tour.id === selectedTour.id;
                return (
                  <button
                    key={tour.id}
                    type="button"
                    className={`ug-pick${isSelected ? " is-selected" : ""}`}
                    role="option"
                    aria-selected={isSelected}
                    aria-controls={spotlightId}
                    ref={(node) => {
                      tourBtnRefs.current[index] = node;
                    }}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => selectTour(tour)}
                    onKeyDown={(event) => onTourKeyDown(event, index)}
                  >
                    <span className="ug-pick__num">{pad2(index + 1)}</span>
                    <span className="ug-pick__name">{tour.title}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/* Wrapper Component                                                          */
/* -------------------------------------------------------------------------- */

export function UpcomingGroupsSection({
  tours = [],
  canShowPrice = false,
  canBookDeparture = false,
}: UpcomingGroupsSectionProps) {
  const emptyHeadingId = useId();

  if (!tours || tours.length === 0) {
    return <UpcomingGroupsEmpty headingId={emptyHeadingId} />;
  }

  return (
    <UpcomingGroupsPopulated
      tours={tours}
      canShowPrice={canShowPrice}
      canBookDeparture={canBookDeparture}
    />
  );
}

export default UpcomingGroupsSection;
