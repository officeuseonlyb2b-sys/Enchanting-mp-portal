import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { madhyaPradeshHighlights } from "../../data/highlights";
import { cn } from "../../utils/cn";
import MadhyaPradeshHighlightSlide from "./MadhyaPradeshHighlightSlide";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Sets track scrollLeft instantaneously without CSS smooth-scroll or
 * scroll-snap interference so seamless loop rebasing is invisible.
 */
function jumpScrollLeft(el: HTMLElement, left: number): void {
  const prevSnap = el.style.scrollSnapType;
  const prevBehavior = el.style.scrollBehavior;
  el.style.scrollSnapType = "none";
  el.style.scrollBehavior = "auto";
  el.scrollLeft = left;
  void el.scrollLeft;
  el.style.scrollSnapType = prevSnap;
  el.style.scrollBehavior = prevBehavior;
}

// ---------------------------------------------------------------------------
// Arrow icon
// ---------------------------------------------------------------------------

function ArrowIcon({ direction }: { direction: "prev" | "next" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[18px] w-[18px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {direction === "prev" ? (
        <path d="M15 5.5 8.5 12 15 18.5" />
      ) : (
        <path d="M9 5.5 15.5 12 9 18.5" />
      )}
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const AUTOPLAY_INTERVAL = 4000; // ms — advance one slide every 4 seconds
const SLIDE_COUNT = madhyaPradeshHighlights.length;
const LOOP_COPIES = [0, 1, 2] as const; // [Prev buffer | Main set | Next buffer]
const CENTER_COPY = 1;
const SETTLE_DEBOUNCE_MS = 140;

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function MadhyaPradeshHighlightsCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [inView, setInView] = useState(false);

  // Cached slide offsets relative to track scrollLeft = 0
  const slideOffsetsRef = useRef<number[]>([]);
  const activeLogicalIndexRef = useRef(0);
  const targetSlideIndexRef = useRef(SLIDE_COUNT);
  const isAnimatingRef = useRef(false);
  const initializedRef = useRef(false);

  const isInViewport = useRef(false);
  const isPageVisible = useRef(
    typeof document === "undefined" ? true : document.visibilityState === "visible",
  );
  const isTouching = useRef(false);

  const measureSlides = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const slides = el.querySelectorAll<HTMLElement>("[data-slide]");
    if (!slides.length) {
      slideOffsetsRef.current = [];
      return;
    }
    const baseLeft = slides[0].offsetLeft;
    slideOffsetsRef.current = Array.from(slides, (slide) => slide.offsetLeft - baseLeft);
  }, []);

  const findNearestSlideIndex = useCallback((scrollLeft: number): number => {
    const offsets = slideOffsetsRef.current;
    if (!offsets.length) return SLIDE_COUNT;
    let nearest = SLIDE_COUNT;
    let minDist = Infinity;
    for (let i = 0; i < offsets.length; i += 1) {
      const dist = Math.abs(offsets[i] - scrollLeft);
      if (dist < minDist) {
        minDist = dist;
        nearest = i;
      }
    }
    return nearest;
  }, []);

  const recenterToCenterCopy = useCallback(() => {
    const el = trackRef.current;
    const offsets = slideOffsetsRef.current;
    if (!el || offsets.length < SLIDE_COUNT * 3) return;

    const currentIdx = findNearestSlideIndex(el.scrollLeft);
    const logicalIdx = ((currentIdx % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;
    activeLogicalIndexRef.current = logicalIdx;

    const centerIdx = CENTER_COPY * SLIDE_COUNT + logicalIdx;
    targetSlideIndexRef.current = centerIdx;

    if (currentIdx !== centerIdx) {
      const deltaPx = offsets[centerIdx] - offsets[currentIdx];
      jumpScrollLeft(el, el.scrollLeft + deltaPx);
    }
  }, [findNearestSlideIndex]);

  // Position track on the canonical center copy before first paint
  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el || SLIDE_COUNT === 0) return;
    measureSlides();
    const offsets = slideOffsetsRef.current;
    if (!initializedRef.current && offsets.length >= SLIDE_COUNT * 2) {
      const initialIdx = CENTER_COPY * SLIDE_COUNT;
      jumpScrollLeft(el, offsets[initialIdx]);
      targetSlideIndexRef.current = initialIdx;
      activeLogicalIndexRef.current = 0;
      initializedRef.current = true;
    }
  }, [measureSlides]);

  // ---------------------------------------------------------------------------
  // Seamless infinite navigation
  // ---------------------------------------------------------------------------

  const stepSlide = useCallback(
    (delta: 1 | -1) => {
      const el = trackRef.current;
      if (!el || SLIDE_COUNT === 0) return;
      if (slideOffsetsRef.current.length === 0) measureSlides();
      const offsets = slideOffsetsRef.current;
      if (offsets.length < SLIDE_COUNT * 3) return;

      let baseIdx = isAnimatingRef.current
        ? targetSlideIndexRef.current
        : findNearestSlideIndex(el.scrollLeft);
      let nextIdx = baseIdx + delta;

      // If rapid repeated clicks reach the outer buffer edge, rebase seamlessly first
      if (nextIdx >= offsets.length || nextIdx < 0) {
        const copyShift = nextIdx >= offsets.length ? -SLIDE_COUNT : SLIDE_COUNT;
        const shiftedIdx = Math.max(0, Math.min(offsets.length - 1, baseIdx + copyShift));
        const deltaPx = offsets[shiftedIdx] - offsets[baseIdx];
        jumpScrollLeft(el, el.scrollLeft + deltaPx);
        baseIdx = shiftedIdx;
        nextIdx = baseIdx + delta;
      }

      targetSlideIndexRef.current = nextIdx;
      activeLogicalIndexRef.current = ((nextIdx % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT;

      if (prefersReducedMotion()) {
        isAnimatingRef.current = false;
        const logicalIdx = activeLogicalIndexRef.current;
        const centerIdx = CENTER_COPY * SLIDE_COUNT + logicalIdx;
        jumpScrollLeft(el, offsets[centerIdx]);
        targetSlideIndexRef.current = centerIdx;
        return;
      }

      isAnimatingRef.current = true;
      el.scrollTo({
        left: offsets[nextIdx],
        behavior: "smooth",
      });
    },
    [findNearestSlideIndex, measureSlides],
  );

  const goNextSlide = useCallback(() => stepSlide(1), [stepSlide]);
  const goPrevSlide = useCallback(() => stepSlide(-1), [stepSlide]);

  // ---------------------------------------------------------------------------
  // Scroll settlement & geometry resize observers
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;

    const handleSettled = () => {
      if (settleTimerRef.current) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      if (isTouching.current) return;
      isAnimatingRef.current = false;
      recenterToCenterCopy();
    };

    const handleScroll = () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      settleTimerRef.current = setTimeout(handleSettled, SETTLE_DEBOUNCE_MS);
    };

    const onGeometryChange = () => {
      measureSlides();
      const offsets = slideOffsetsRef.current;
      if (offsets.length < SLIDE_COUNT * 3 || isTouching.current || isAnimatingRef.current) {
        return;
      }
      const centerIdx = CENTER_COPY * SLIDE_COUNT + activeLogicalIndexRef.current;
      targetSlideIndexRef.current = centerIdx;
      jumpScrollLeft(el, offsets[centerIdx]);
    };

    el.addEventListener("scroll", handleScroll, { passive: true });
    el.addEventListener("scrollend", handleSettled);
    window.addEventListener("resize", onGeometryChange);
    const resizeObs = new ResizeObserver(onGeometryChange);
    resizeObs.observe(el);

    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
      el.removeEventListener("scroll", handleScroll);
      el.removeEventListener("scrollend", handleSettled);
      window.removeEventListener("resize", onGeometryChange);
      resizeObs.disconnect();
    };
  }, [measureSlides, recenterToCenterCopy]);

  // ---------------------------------------------------------------------------
  // Stable autoplay engine
  // ---------------------------------------------------------------------------

  const goNextRef = useRef(goNextSlide);
  useEffect(() => {
    goNextRef.current = goNextSlide;
  }, [goNextSlide]);

  const stopInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const startInterval = useCallback(() => {
    if (prefersReducedMotion()) return;
    if (!isInViewport.current || !isPageVisible.current) return;
    if (intervalRef.current !== null) return;
    intervalRef.current = setInterval(() => {
      if (!isInViewport.current || !isPageVisible.current || isTouching.current) {
        return;
      }
      goNextRef.current();
    }, AUTOPLAY_INTERVAL);
  }, []);

  const syncAutoplay = useCallback(() => {
    if (isInViewport.current && isPageVisible.current && !prefersReducedMotion()) {
      startInterval();
    } else {
      stopInterval();
    }
  }, [startInterval, stopInterval]);

  const resetInterval = useCallback(() => {
    if (prefersReducedMotion()) return;
    stopInterval();
    startInterval();
  }, [stopInterval, startInterval]);

  // ---------------------------------------------------------------------------
  // IntersectionObserver — reveal + pause when offscreen
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
        }
        isInViewport.current = entry.isIntersecting;
        syncAutoplay();
      },
      { threshold: 0.2 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      stopInterval();
    };
  }, [syncAutoplay, stopInterval]);

  // ---------------------------------------------------------------------------
  // Page / tab visibility — pause interval when tab is hidden
  // ---------------------------------------------------------------------------

  useEffect(() => {
    const handleVisibility = () => {
      isPageVisible.current = document.visibilityState === "visible";
      syncAutoplay();
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [syncAutoplay]);

  // ---------------------------------------------------------------------------
  // Touch — pause during active gesture, recenter & resume timer after momentum
  // ---------------------------------------------------------------------------

  const handleTouchStart = useCallback(() => {
    isTouching.current = true;
    isAnimatingRef.current = false;
  }, []);

  const handleTouchEnd = useCallback(() => {
    isTouching.current = false;
    resetInterval();
    if (settleTimerRef.current) clearTimeout(settleTimerRef.current);
    settleTimerRef.current = setTimeout(() => {
      if (!isTouching.current) recenterToCenterCopy();
    }, SETTLE_DEBOUNCE_MS);
  }, [recenterToCenterCopy, resetInterval]);

  // ---------------------------------------------------------------------------
  // Keyboard navigation
  // ---------------------------------------------------------------------------

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrevSlide();
      resetInterval();
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goNextSlide();
      resetInterval();
    }
  };

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------

  return (
    <section
      ref={sectionRef}
      aria-labelledby="mp-highlights-heading"
      className="mp-highlights-section relative overflow-x-clip"
    >
      {/* Header row: section label + navigation arrows */}
      <div
        className={cn(
          "mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12",
          inView && "mp-hl-enter",
        )}
      >
        <div className="mb-10 flex items-end justify-between gap-6 md:mb-14">
          <div className="max-w-xl">
            <h2
              id="mp-highlights-heading"
              className="font-sans text-[length:var(--section-eyebrow-size)] font-medium uppercase tracking-[0.34em] text-saffron"
            >
              The Many Moods of MP
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              aria-label="Previous highlight"
              onClick={() => {
                goPrevSlide();
                resetInterval();
              }}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border border-ink/10 bg-cream text-ink shadow-[0_6px_18px_rgba(23,20,17,0.07)] transition-[color,background-color,border-color,box-shadow,opacity] duration-300",
                "hover:border-ink/20 hover:bg-white hover:shadow-[0_8px_22px_rgba(23,20,17,0.1)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory",
                "md:h-12 md:w-12",
              )}
            >
              <ArrowIcon direction="prev" />
            </button>
            <button
              type="button"
              aria-label="Next highlight"
              onClick={() => {
                goNextSlide();
                resetInterval();
              }}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-full border border-ink/10 bg-cream text-ink shadow-[0_6px_18px_rgba(23,20,17,0.07)] transition-[color,background-color,border-color,box-shadow,opacity] duration-300",
                "hover:border-ink/20 hover:bg-white hover:shadow-[0_8px_22px_rgba(23,20,17,0.1)]",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron/60 focus-visible:ring-offset-2 focus-visible:ring-offset-ivory",
                "md:h-12 md:w-12",
              )}
            >
              <ArrowIcon direction="next" />
            </button>
          </div>
        </div>
      </div>

      {/* Carousel track */}
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Stories of Madhya Pradesh"
        className={cn(
          "mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12",
          inView && "mp-hl-enter",
        )}
        style={{ animationDelay: inView ? "80ms" : undefined }}
        tabIndex={0}
        onKeyDown={onKeyDown}
      >
        <div
          ref={trackRef}
          className="mp-hl-track no-scrollbar flex snap-x snap-mandatory gap-8 overflow-x-auto scroll-px-1 pb-2 pt-1 touch-pan-x md:gap-8 lg:gap-10 xl:gap-10"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {LOOP_COPIES.map((copy) =>
            madhyaPradeshHighlights.map((item, idx) => (
              <MadhyaPradeshHighlightSlide
                key={`${copy}-${item.id}`}
                item={item}
                index={idx}
                isClone={copy !== CENTER_COPY}
                eagerLoad={inView}
              />
            )),
          )}
        </div>
      </div>
    </section>
  );
}
