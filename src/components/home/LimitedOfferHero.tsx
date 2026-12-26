import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { Link } from "../../router/Router";
import {
  HERO_AUTOPLAY_MS,
  HERO_TRANSITION_MS,
  getHeroDiscoverySnapshot,
  heroFallbackOffer,
  markHeroPosterBroken,
  startHeroPosterDiscovery,
  subscribeHeroDiscovery,
  type HeroOffer,
} from "../../data/heroOffers";

import {
  ArrowRightIcon,
  ChevronRightIcon,
  PlayIcon,
} from "../icons/Icons";

import { cn } from "../../utils/cn";

/* =========================================================
   HERO — LAYOUT & STYLING CONTROL
   ========================================================= */

const HERO_LAYOUT = {
  heroHeight: "calc(100dvh - var(--nav-height, 81px))",
  minHeight: 680,
  buttonsBottomGap: 30,
  contentBottomPadding: 35,
  mobileHeroHeight: "calc(100dvh - var(--nav-mobile-height, var(--nav-height, 81px)))",
  mobileMinHeight: 776,
};

const HERO_BRAND_BACKGROUND =
  "radial-gradient(85% 95% at 22% 20%, rgba(193, 122, 56, 0.22) 0%, transparent 55%), " +
  "radial-gradient(75% 85% at 78% 75%, rgba(42, 92, 68, 0.55) 0%, transparent 60%), " +
  "linear-gradient(135deg, #13251d 0%, #1c3228 52%, #0e1d16 100%)";

/* =========================================================
   MAIN HERO
   ========================================================= */

export function LimitedOfferHero() {
  const [snapshot, setSnapshot] = useState(getHeroDiscoverySnapshot);

  useEffect(() => {
    const unsubscribe = subscribeHeroDiscovery(() => {
      setSnapshot(getHeroDiscoverySnapshot());
    });
    startHeroPosterDiscovery();
    return unsubscribe;
  }, []);

  return (
    <OfferDeckHero
      offers={snapshot.offers}
      showFallbackImage={
        snapshot.offers.length === 0 &&
        snapshot.discoveryDone &&
        snapshot.fallbackStatus === "ready"
      }
    />
  );
}

/* =========================================================
   OFFER DECK
   ========================================================= */

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduced(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

function OfferDeckHero({
  offers,
  showFallbackImage,
}: {
  offers: HeroOffer[];
  showFallbackImage: boolean;
}) {
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [cycleKey, setCycleKey] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [isDocHidden, setIsDocHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );

  const reducedMotion = usePrefersReducedMotion();

  const sectionRef = useRef<HTMLElement | null>(null);
  const mobileRailRef = useRef<HTMLDivElement | null>(null);
  const desktopRailRef = useRef<HTMLDivElement | null>(null);

  const elapsedMsRef = useRef(0);
  const timerStartRef = useRef<number | null>(null);
  const timerIdRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resolvedIndex = selectedOfferId
    ? offers.findIndex((item) => item.id === selectedOfferId)
    : -1;
  const activeIndex = resolvedIndex >= 0 ? resolvedIndex : 0;
  const activeOffer = offers[activeIndex] ?? heroFallbackOffer;
  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;
  const offersRef = useRef(offers);
  offersRef.current = offers;

  useEffect(() => {
    if (offers.length === 0) {
      if (selectedOfferId !== null) {
        setSelectedOfferId(null);
      }
      return;
    }
    if (!selectedOfferId || !offers.some((item) => item.id === selectedOfferId)) {
      setSelectedOfferId(offers[0].id);
    }
  }, [offers, selectedOfferId]);

  const isVisualMotionActive = isInViewport && !isDocHidden && !reducedMotion;
  const hasMultipleOffers = offers.length > 1;
  const isAutoplayRunning =
    hasMultipleOffers && !isPaused && !isInteracting && isVisualMotionActive;

  /* =====================================================
     SELECT OFFER
     ===================================================== */

  const selectOfferByIndex = useCallback(
    (index: number) => {
      if (offers.length === 0) return;
      const safeIndex = ((index % offers.length) + offers.length) % offers.length;
      const target = offers[safeIndex];
      if (!target) return;

      elapsedMsRef.current = 0;
      timerStartRef.current = null;
      setSelectedOfferId(target.id);
      setCycleKey((k) => k + 1);
    },
    [offers],
  );

  /* =====================================================
     KEEP ACTIVE DESK TAB VISIBLE IN HORIZONTAL RAILS
     ===================================================== */

  useEffect(() => {
    if (!hasMultipleOffers) return;

    const scrollActiveButtonIntoRail = (rail: HTMLDivElement | null) => {
      if (!rail || rail.scrollWidth <= rail.clientWidth + 1) return;
      const activeButton = rail.children[activeIndex] as HTMLElement | undefined;
      if (!activeButton) return;
      const targetLeft =
        activeButton.offsetLeft -
        rail.clientWidth / 2 +
        activeButton.offsetWidth / 2;
      rail.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: reducedMotion ? "auto" : "smooth",
      });
    };

    scrollActiveButtonIntoRail(mobileRailRef.current);
    scrollActiveButtonIntoRail(desktopRailRef.current);
  }, [activeIndex, hasMultipleOffers, offers.length, reducedMotion]);

  /* =====================================================
     VIEWPORT VISIBILITY (IntersectionObserver)
     ===================================================== */

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInViewport(entry.isIntersecting);
      },
      { threshold: 0 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  /* =====================================================
     TAB VISIBILITY (Page Visibility API)
     ===================================================== */

  useEffect(() => {
    if (typeof document === "undefined") {
      return;
    }

    const onVisibilityChange = () => {
      setIsDocHidden(document.hidden);
    };

    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  /* =====================================================
     AUTOPLAY (COMPOSITOR PROGRESS + SINGLE TRANSITION TIMER)
     ===================================================== */

  useEffect(() => {
    if (!isAutoplayRunning) {
      if (timerIdRef.current !== null) {
        clearTimeout(timerIdRef.current);
        timerIdRef.current = null;
      }
      if (timerStartRef.current !== null) {
        elapsedMsRef.current = Math.min(
          HERO_AUTOPLAY_MS,
          elapsedMsRef.current +
            Math.max(0, performance.now() - timerStartRef.current),
        );
        timerStartRef.current = null;
      }
      return;
    }

    const remainingMs = Math.max(16, HERO_AUTOPLAY_MS - elapsedMsRef.current);
    timerStartRef.current = performance.now();

    timerIdRef.current = setTimeout(() => {
      elapsedMsRef.current = 0;
      timerStartRef.current = null;
      timerIdRef.current = null;

      const latestOffers = offersRef.current;
      if (latestOffers.length > 1) {
        const nextIndex = (activeIndexRef.current + 1) % latestOffers.length;
        const nextOffer = latestOffers[nextIndex];
        if (nextOffer) {
          setSelectedOfferId(nextOffer.id);
        }
      }
      setCycleKey((k) => k + 1);
    }, remainingMs);

    return () => {
      if (timerIdRef.current !== null) {
        clearTimeout(timerIdRef.current);
        timerIdRef.current = null;
      }
      if (timerStartRef.current !== null) {
        elapsedMsRef.current = Math.min(
          HERO_AUTOPLAY_MS,
          elapsedMsRef.current +
            Math.max(0, performance.now() - timerStartRef.current),
        );
        timerStartRef.current = null;
      }
    };
  }, [cycleKey, isAutoplayRunning]);

  /* =====================================================
     KEYBOARD NAVIGATION
     ===================================================== */

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!hasMultipleOffers) {
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      selectOfferByIndex(activeIndex + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      selectOfferByIndex(activeIndex - 1);
    }
  };

  /* =====================================================
     RENDER
     ===================================================== */

  return (
    <>
      <style>
        {`
          #hero-offers {
            height: ${HERO_LAYOUT.heroHeight};
            min-height: ${HERO_LAYOUT.minHeight}px;
          }

          @media (max-width: 1159px) {
            #hero-offers {
              height: ${HERO_LAYOUT.mobileHeroHeight};
            }
          }

          @media (max-width: 767px) {
            #hero-offers {
              min-height: ${HERO_LAYOUT.mobileMinHeight}px;
            }
          }

          @keyframes emp-hero-progress {
            from {
              transform: scaleX(0);
            }
            to {
              transform: scaleX(1);
            }
          }
        `}
      </style>

      <section
        ref={sectionRef}
        id="hero-offers"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        aria-label="Featured travel offers"
        aria-roledescription="carousel"
        className="relative flex w-full flex-col justify-between overflow-hidden bg-forest-deep text-ivory outline-none focus-visible:ring-2 focus-visible:ring-saffron"
        style={{ background: HERO_BRAND_BACKGROUND }}
      >
        {/* =================================================
            POSTERS (OPACITY CROSSFADE ONLY)
           ================================================= */}

        {offers.map((item, index) => {
          const isActive = index === activeIndex;

          return (
            <div
              key={item.id}
              className="absolute inset-0 overflow-hidden"
              style={{
                opacity: isActive ? 1 : 0,
                transition: reducedMotion
                  ? "none"
                  : `opacity ${HERO_TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
                zIndex: isActive ? 1 : 0,
                pointerEvents: "none",
              }}
              aria-hidden={!isActive}
            >
              <img
                src={item.poster}
                alt={isActive ? item.alt : ""}
                loading="eager"
                decoding="async"
                fetchPriority={index === 0 ? "high" : "auto"}
                onError={() => markHeroPosterBroken(item.id)}
                className="h-full w-full object-cover"
                style={{
                  objectPosition: item.objectPosition ?? "center",
                }}
              />
            </div>
          );
        })}

        {offers.length === 0 && showFallbackImage && (
          <div
            key={heroFallbackOffer.id}
            className="absolute inset-0 overflow-hidden"
            style={{ zIndex: 1, pointerEvents: "none" }}
          >
            <img
              src={heroFallbackOffer.poster}
              alt={heroFallbackOffer.alt}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              onError={() => markHeroPosterBroken(heroFallbackOffer.id)}
              className="h-full w-full object-cover"
              style={{
                objectPosition: heroFallbackOffer.objectPosition ?? "center",
              }}
            />
          </div>
        )}

        {/* =================================================
            BOTTOM READABILITY GRADIENT
           ================================================= */}

        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-[38%]"
          style={{
            background:
              "linear-gradient(to top, rgba(0,0,0,0.48), rgba(0,0,0,0.16) 48%, rgba(0,0,0,0))",
          }}
        />

        {/* =================================================
            CONTENT
           ================================================= */}

        <div
          className="relative z-[3] flex flex-1 flex-col justify-end px-4 pt-8 sm:px-6 sm:pt-10 lg:px-8 lg:pt-12"
          style={{
            paddingBottom: `${HERO_LAYOUT.contentBottomPadding}px`,
          }}
        >
          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end">
            {/* =============================================
                ACTION BUTTONS
               ============================================= */}

            <div
              className="flex flex-wrap items-center gap-3 self-start rounded-lg bg-black/15 p-2 backdrop-blur-xs"
              style={{
                marginBottom: `${hasMultipleOffers ? HERO_LAYOUT.buttonsBottomGap : 0}px`,
              }}
              onMouseEnter={() => setIsInteracting(true)}
              onMouseLeave={() => setIsInteracting(false)}
              onFocus={() => setIsInteracting(true)}
              onBlur={() => setIsInteracting(false)}
            >
              <Link
                to={activeOffer.exploreUrl}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-md bg-saffron px-6 text-[13px] font-semibold tracking-[0.14em] uppercase text-white shadow-sm transition hover:bg-saffron-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                <span>Explore Offer</span>
                <ArrowRightIcon size={14} />
              </Link>

              <Link
                to={activeOffer.queryUrl}
                className="inline-flex h-12 items-center justify-center rounded-md border border-ivory/35 bg-ink/30 px-6 text-[13px] font-semibold tracking-[0.14em] uppercase text-ivory backdrop-blur-xs transition hover:border-ivory/70 hover:bg-ivory/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                Create Query
              </Link>
            </div>

            {/* =============================================
                FEATURED OFFER DESK (HIDDEN WHEN <= 1 POSTER)
               ============================================= */}

            {hasMultipleOffers && (
              <div
                className="w-full"
                onMouseEnter={() => setIsInteracting(true)}
                onMouseLeave={() => setIsInteracting(false)}
                onFocus={() => setIsInteracting(true)}
                onBlur={() => setIsInteracting(false)}
              >
                {/* Desk title + controls */}

                <div className="flex items-center justify-between border-b border-ivory/15 pb-2.5">
                  <span className="text-[10px] font-semibold tracking-[0.26em] text-ivory/70 uppercase">
                    Featured Offer Desk
                  </span>

                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => selectOfferByIndex(activeIndex - 1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-ivory/70 transition hover:bg-white/10 hover:text-saffron focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-saffron"
                        aria-label="Previous offer"
                      >
                        <ChevronRightIcon size={13} className="rotate-180" />
                      </button>
                      <button
                        type="button"
                        onClick={() => selectOfferByIndex(activeIndex + 1)}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-ivory/70 transition hover:bg-white/10 hover:text-saffron focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-saffron"
                        aria-label="Next offer"
                      >
                        <ChevronRightIcon size={13} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsPaused((paused) => !paused)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium tracking-[0.18em] text-ivory/70 uppercase transition hover:text-saffron focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-saffron"
                      aria-label={
                        isPaused
                          ? "Resume offer rotation"
                          : "Pause offer rotation"
                      }
                    >
                      {isPaused ? (
                        <>
                          <PlayIcon size={13} />
                          <span>Play</span>
                        </>
                      ) : (
                        <>
                          <PauseIcon size={13} />
                          <span>Pause</span>
                        </>
                      )}
                    </button>

                    <span className="text-[11px] tabular-nums tracking-[0.16em] text-ivory/70">
                      {String(activeIndex + 1).padStart(2, "0")}
                      {" / "}
                      {String(offers.length).padStart(2, "0")}
                    </span>
                  </div>
                </div>

                {/* =============================================
                    MOBILE DESK
                   ============================================= */}

                <div
                  ref={mobileRailRef}
                  className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1 sm:hidden"
                >
                  {offers.map((item, index) => (
                    <DeskItem
                      key={item.id}
                      offer={item}
                      index={index}
                      active={index === activeIndex}
                      cycleKey={cycleKey}
                      autoplayRunning={isAutoplayRunning}
                      reducedMotion={reducedMotion}
                      onSelect={() => selectOfferByIndex(index)}
                      compact
                    />
                  ))}
                </div>

                {/* =============================================
                    DESKTOP DESK
                    2–4 items keep balanced grid; 5–15 items use
                    a single-row horizontal rail to avoid vertical overflow.
                   ============================================= */}

                <div
                  ref={desktopRailRef}
                  className={cn(
                    "no-scrollbar mt-2 hidden sm:gap-2.5",
                    offers.length <= 4
                      ? "sm:grid"
                      : "sm:flex sm:overflow-x-auto sm:pb-1",
                    offers.length === 2 && "sm:grid-cols-2",
                    offers.length === 3 && "sm:grid-cols-3",
                    offers.length === 4 && "sm:grid-cols-2 lg:grid-cols-4",
                  )}
                >
                  {offers.map((item, index) => (
                    <DeskItem
                      key={item.id}
                      offer={item}
                      index={index}
                      active={index === activeIndex}
                      cycleKey={cycleKey}
                      autoplayRunning={isAutoplayRunning}
                      reducedMotion={reducedMotion}
                      onSelect={() => selectOfferByIndex(index)}
                      rail={offers.length > 4}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* =================================================
            GLOBAL AUTOPLAY PROGRESS
           ================================================= */}

        {hasMultipleOffers && (
          <div
            key={`global-bar-${cycleKey}`}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[4] h-0.5 origin-left bg-saffron"
            style={
              reducedMotion
                ? { transform: "scaleX(0)" }
                : {
                    animation: `emp-hero-progress ${HERO_AUTOPLAY_MS}ms linear forwards`,
                    animationPlayState: isAutoplayRunning ? "running" : "paused",
                  }
            }
          />
        )}
      </section>
    </>
  );
}

/* =========================================================
   FEATURED OFFER DESK ITEM
   ========================================================= */

function DeskItem({
  offer,
  index,
  active,
  cycleKey,
  autoplayRunning,
  reducedMotion,
  onSelect,
  compact = false,
  rail = false,
}: {
  offer: HeroOffer;
  index: number;
  active: boolean;
  cycleKey: number;
  autoplayRunning: boolean;
  reducedMotion: boolean;
  onSelect: () => void;
  compact?: boolean;
  rail?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "group relative min-w-0 rounded-md p-3.5 text-left transition",
        compact && "min-w-[170px] flex-1 shrink-0 px-3 py-2.5",
        rail && "min-w-[190px] flex-1 shrink-0 lg:min-w-[210px]",
        active
          ? "bg-white/10 text-ivory ring-1 ring-white/15"
          : "bg-white/[0.03] text-ivory/70 hover:bg-white/[0.08] hover:text-ivory",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span
          className={cn(
            "font-display text-lg font-medium leading-none",
            active
              ? "text-saffron"
              : "text-ivory/60 group-hover:text-ivory/85",
          )}
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <span className="truncate text-[10px] font-semibold tracking-[0.18em] text-ivory/60 uppercase">
          {offer.deskLabel}
        </span>
      </div>

      <span
        key={active ? `active-bar-${cycleKey}` : "idle-bar"}
        className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left rounded-b bg-saffron"
        style={
          active
            ? reducedMotion
              ? { transform: "scaleX(0)" }
              : {
                  animation: `emp-hero-progress ${HERO_AUTOPLAY_MS}ms linear forwards`,
                  animationPlayState: autoplayRunning ? "running" : "paused",
                }
            : {
                transform: "scaleX(0)",
                transition: "transform 0.3s ease",
              }
        }
      />
    </button>
  );
}

/* =========================================================
   PAUSE ICON
   ========================================================= */

function PauseIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </svg>
  );
}
