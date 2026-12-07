import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import './PremiumJourneyTimeline.css';

/**
 * Only navigation labels are needed here. DO NOT put complete itinerary text
 * or photo data in this component; the existing page already renders those.
 */
export interface PremiumJourneyDay {
  id?: string | number;
  title: string;
  /** Optional shorter label. Defaults to title; ellipsis is CSS-only. */
  shortLabel?: string;
}

export interface PremiumJourneyTimelineProps {
  days: readonly PremiumJourneyDay[];
  /** Zero-based index controlled by the EXISTING package-detail page. */
  selectedDayIndex: number;
  /** Delegate selection to the EXISTING selected-day state handler. */
  onSelectDay: (index: number) => void;
  className?: string;
  /** Hide the small "Journey progress" heading if your layout has one already. */
  showCaption?: boolean;
}

type Positions = { first: number; last: number; active: number };

export default function PremiumJourneyTimeline({
  days,
  selectedDayIndex,
  onSelectDay,
  className = '',
  showCaption = true,
}: PremiumJourneyTimelineProps) {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const rowRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [positions, setPositions] = useState<Positions | null>(null);
  const [isPulsing, setIsPulsing] = useState(false);

  const activeIndex = days.length
    ? Math.max(0, Math.min(selectedDayIndex, days.length - 1))
    : 0;

  const measure = useCallback(() => {
    if (!timelineRef.current || !days.length) {
      setPositions(null);
      return;
    }
    const nodes = rowRefs.current.slice(0, days.length);
    if (nodes.some((node) => !node)) return;

    // offsetTop is relative to .pjt-timeline because it is positioned.
    const centerOf = (node: HTMLDivElement | null): number =>
      node ? node.offsetTop + node.offsetHeight / 2 : 0;
    const next: Positions = {
      first: centerOf(nodes[0]),
      last: centerOf(nodes[nodes.length - 1]),
      active: centerOf(nodes[activeIndex]),
    };
    setPositions((prev) =>
      prev && prev.first === next.first && prev.last === next.last && prev.active === next.active
        ? prev
        : next,
    );
  }, [activeIndex, days.length]);

  useLayoutEffect(() => {
    // This allows the marker to stay centered even when labels wrap differently,
    // custom fonts load or viewport width changes.
    measure();
    const timeline = timelineRef.current;
    if (!timeline) return;

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measure);
      observer.observe(timeline);
      rowRefs.current.slice(0, days.length).forEach((node) => {
        if (node) observer?.observe(node);
      });
    }
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, days.length]);

  useEffect(() => {
    setIsPulsing(false);
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    // Match the approved HTML: travel first, blink only on arrival.
    const handle = window.setTimeout(() => setIsPulsing(true), reduceMotion ? 0 : 900);
    return () => window.clearTimeout(handle);
  }, [activeIndex]);

  // The real layout already has an itinerary header and right-side content.
  if (!days.length) return null;

  const style = positions
    ? ({
        '--pjt-track-top': `${positions.first}px`,
        '--pjt-track-height': `${Math.max(0, positions.last - positions.first)}px`,
        '--pjt-progress-height': `${Math.max(0, positions.active - positions.first)}px`,
        '--pjt-dot-top': `${positions.active}px`,
      } as CSSProperties)
    : undefined;

  return (
    <nav
      aria-label="Itinerary days"
      className={`pjt-sidebar ${className}`.trim()}
    >
      {showCaption && (
        <p className="pjt-caption">Journey Progress · {days.length} Days</p>
      )}
      <div className="pjt-timeline" ref={timelineRef} style={style}>
        <div className="pjt-track" aria-hidden="true" />
        <div className="pjt-progress" aria-hidden="true" />
        {days.map((day, index) => {
          const selected = index === activeIndex;
          const visited = index < activeIndex;
          return (
            <div
              key={day.id ?? index}
              className={`pjt-row${selected ? ' pjt-row--selected' : ''}${visited ? ' pjt-row--visited' : ''}`}
              ref={(el) => { rowRefs.current[index] = el; }}
            >
              <span className="pjt-node-slot" aria-hidden="true">
                <span className="pjt-node" />
              </span>
              <button
                type="button"
                className={`pjt-day${selected ? ' pjt-day--selected' : ''}`}
                aria-pressed={selected}
                aria-label={`Day ${index + 1}: ${day.title}`}
                onClick={() => onSelectDay(index)}
              >
                <span className="pjt-day-number">Day {String(index + 1).padStart(2, '0')}</span>
                <span className="pjt-day-label" title={day.title}>
                  {day.shortLabel || day.title}
                </span>
              </button>
            </div>
          );
        })}
        <span
          className={`pjt-dot${isPulsing ? ' pjt-dot--pulsing' : ''}`}
          aria-hidden="true"
        />
      </div>
    </nav>
  );
}
