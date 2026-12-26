import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "../../../router/Router";
import { cn } from "../../../utils/cn";
import {
  destinationMediaCatalogue,
  type DestinationMediaAsset,
} from "../../../data/destinationMediaCatalogue";
import type { MapDestination } from "../../../data/mapDestinations";

const AUTOPLAY_INTERVAL_MS = 2000;
const CROSSFADE_CLEANUP_MS = 420;

const THEME_LABELS: Record<string, string> = {
  heritage: "Heritage",
  wildlife: "Wildlife",
  nature: "Nature",
  spirituality: "Spiritual",
};

const THEME_COLORS: Record<string, string> = {
  heritage: "#8c6840",
  wildlife: "#4a7252",
  nature: "#42ce88",
  spirituality: "#9a6b2f",
};

interface PopupMediaSlide {
  src: string;
  alt: string;
}

function buildPopupGallery(destination: MapDestination): {
  slides: PopupMediaSlide[];
  usesFallback: boolean;
} {
  const entry =
    destinationMediaCatalogue[destination.slug] ??
    destinationMediaCatalogue[destination.id];

  if (entry) {
    const candidates: DestinationMediaAsset[] = [
      entry.roles.hero,
      ...(entry.gallery
        ? [...entry.gallery].sort((a, b) => a.order - b.order).map((item) => item.asset)
        : []),
      ...Object.values(entry.roles.highlights),
      ...Object.values(entry.roles.themes),
      ...Object.values(entry.assets),
    ];

    const seen = new Set<string>();
    const slides: PopupMediaSlide[] = [];
    for (const asset of candidates) {
      if (!asset?.url || seen.has(asset.url)) continue;
      seen.add(asset.url);
      slides.push({ src: asset.url, alt: asset.alt || destination.name });
    }
    if (slides.length > 0) {
      return { slides, usesFallback: false };
    }
  }

  const seen = new Set<string>();
  const fallbackSlides: PopupMediaSlide[] = [];
  destination.images.forEach((src, index) => {
    if (!src || seen.has(src)) return;
    seen.add(src);
    fallbackSlides.push({
      src,
      alt: destination.imageAlts[index] ?? destination.name,
    });
  });
  return { slides: fallbackSlides, usesFallback: true };
}

interface DestinationPopupProps {
  destination: MapDestination;
  /** Position relative to the SVG container (pixels from left/top of wrapper) */
  anchorX: number;
  anchorY: number;
  containerWidth: number;
  containerHeight: number;
  onClose: () => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export default function DestinationPopup({
  destination,
  anchorX,
  anchorY,
  containerWidth,
  containerHeight,
  onClose,
  onMouseEnter,
  onMouseLeave,
}: DestinationPopupProps) {
  const navigate = useNavigate();
  const popupRef = useRef<HTMLDivElement>(null);

  const { destinationKey, allSlides } = useMemo(
    () => ({
      destinationKey: `${destination.id}:${destination.slug}`,
      allSlides: buildPopupGallery(destination).slides,
    }),
    [destination],
  );

  const [imageIndex, setImageIndex] = useState(0);
  const [outgoingSrc, setOutgoingSrc] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(() => new Set());
  const [manualTick, setManualTick] = useState(0);

  const loadedUrlsRef = useRef<Set<string>>(new Set());
  const autoplayTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const pendingLoadersRef = useRef<Set<HTMLImageElement>>(new Set());
  const manualCancelRef = useRef<{ cancelled: boolean } | null>(null);

  const validSlides = useMemo(
    () => allSlides.filter((slide) => !failedUrls.has(slide.src)),
    [allSlides, failedUrls],
  );
  const safeIndex = validSlides.length > 0 ? imageIndex % validSlides.length : 0;
  const currentSlide = validSlides[safeIndex] ?? null;
  const currentSrc = currentSlide?.src ?? null;

  const clearScheduledWork = useCallback(() => {
    if (autoplayTimerRef.current !== null) {
      window.clearTimeout(autoplayTimerRef.current);
      autoplayTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (manualCancelRef.current) {
      manualCancelRef.current.cancelled = true;
      manualCancelRef.current = null;
    }
    pendingLoadersRef.current.forEach((img) => {
      img.onload = null;
      img.onerror = null;
    });
    pendingLoadersRef.current.clear();
  }, []);

  // Reset carousel cleanly whenever destination changes or component unmounts
  useEffect(() => {
    clearScheduledWork();
    setImageIndex(0);
    setOutgoingSrc(null);
    setEntering(false);
    setFailedUrls(new Set());
    return clearScheduledWork;
  }, [destinationKey, clearScheduledWork]);

  const markFailed = useCallback((url: string) => {
    setFailedUrls((prev) => {
      if (prev.has(url)) return prev;
      const next = new Set(prev);
      next.add(url);
      return next;
    });
  }, []);

  const preloadSingleImage = useCallback(
    (src: string, onReady: () => void, onBroken: () => void, cancelledRef: { cancelled: boolean }) => {
      if (loadedUrlsRef.current.has(src)) {
        onReady();
        return;
      }
      const probe = new Image();
      pendingLoadersRef.current.add(probe);
      probe.decoding = "async";
      probe.onload = () => {
        pendingLoadersRef.current.delete(probe);
        if (cancelledRef.cancelled) return;
        loadedUrlsRef.current.add(src);
        onReady();
      };
      probe.onerror = () => {
        pendingLoadersRef.current.delete(probe);
        if (cancelledRef.cancelled) return;
        onBroken();
      };
      probe.src = src;
      if (probe.complete && probe.naturalWidth > 0) {
        probe.onload = null;
        probe.onerror = null;
        pendingLoadersRef.current.delete(probe);
        loadedUrlsRef.current.add(src);
        onReady();
      }
    },
    [],
  );

  const transitionToIndex = useCallback(
    (targetIndex: number, fromSrc: string | null) => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }

      if (fromSrc) {
        setOutgoingSrc(fromSrc);
        setEntering(true);
        setImageIndex(targetIndex);
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = window.requestAnimationFrame(() => {
            rafRef.current = null;
            setEntering(false);
          });
        });
        fadeTimerRef.current = window.setTimeout(() => {
          fadeTimerRef.current = null;
          setOutgoingSrc(null);
        }, CROSSFADE_CLEANUP_MS);
      } else {
        setOutgoingSrc(null);
        setEntering(false);
        setImageIndex(targetIndex);
      }
    },
    [],
  );

  // Preload ONLY the next image and advance strictly at 2000ms once loaded
  useEffect(() => {
    if (validSlides.length <= 1 || !currentSrc) return;

    const cancelledRef = { cancelled: false };
    const nextIndex = (safeIndex + 1) % validSlides.length;
    const nextSlide = validSlides[nextIndex];
    let nextReady = loadedUrlsRef.current.has(nextSlide.src);
    let timerElapsed = false;

    const tryAdvance = () => {
      if (cancelledRef.cancelled || !timerElapsed || !nextReady) return;
      transitionToIndex(nextIndex, currentSrc);
    };

    if (!nextReady) {
      preloadSingleImage(
        nextSlide.src,
        () => {
          nextReady = true;
          tryAdvance();
        },
        () => {
          markFailed(nextSlide.src);
        },
        cancelledRef,
      );
    }

    autoplayTimerRef.current = window.setTimeout(() => {
      autoplayTimerRef.current = null;
      timerElapsed = true;
      tryAdvance();
    }, AUTOPLAY_INTERVAL_MS);

    return () => {
      cancelledRef.cancelled = true;
      if (autoplayTimerRef.current !== null) {
        window.clearTimeout(autoplayTimerRef.current);
        autoplayTimerRef.current = null;
      }
    };
  }, [
    validSlides,
    safeIndex,
    currentSrc,
    manualTick,
    preloadSingleImage,
    transitionToIndex,
    markFailed,
  ]);

  const handleManualSelect = (targetIdx: number) => {
    const targetSlide = validSlides[targetIdx];
    if (!targetSlide) return;

    // Restart the 2-second autoplay timer whenever the user selects a dot
    setManualTick((t) => t + 1);
    if (manualCancelRef.current) {
      manualCancelRef.current.cancelled = true;
    }
    if (targetIdx === safeIndex) return;

    const cancelledRef = { cancelled: false };
    manualCancelRef.current = cancelledRef;
    preloadSingleImage(
      targetSlide.src,
      () => {
        if (!cancelledRef.cancelled) {
          manualCancelRef.current = null;
          transitionToIndex(targetIdx, currentSrc);
        }
      },
      () => {
        if (!cancelledRef.cancelled) {
          manualCancelRef.current = null;
          markFailed(targetSlide.src);
        }
      },
      cancelledRef,
    );
  };

  const primaryTheme = destination.themes[0] ?? "heritage";
  const themeLabel = THEME_LABELS[primaryTheme] ?? "Destination";
  const themeColor = THEME_COLORS[primaryTheme] ?? "#8c6840";
  const hasMultiple = validSlides.length > 1;

  // Smart positioning: keep popup within map container
  const POPUP_W = 280;
  const POPUP_H = 280;
  const OFFSET_Y = 16;

  let left = anchorX - POPUP_W / 2;
  let top = anchorY - POPUP_H - OFFSET_Y;

  // Prefer opening toward the side with more room.
  if (anchorX > containerWidth * 0.72) {
    left = anchorX - POPUP_W - 18;
  } else if (anchorX < containerWidth * 0.28) {
    left = anchorX + 18;
  }

  // Clamp horizontal
  left = Math.max(8, Math.min(left, containerWidth - POPUP_W - 8));
  // Flip below if too close to top
  if (top < 8) top = anchorY + 24;
  // Clamp vertical
  top = Math.max(8, Math.min(top, containerHeight - POPUP_H - 8));

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  function handleNavigate() {
    if (destination.route) navigate(destination.route);
    onClose();
  }

  return (
    <div
      ref={popupRef}
      role="dialog"
      aria-label={`${destination.name} details`}
      className="map-popup"
      style={{ left, top, width: POPUP_W, cursor: destination.route ? "pointer" : "default" }}
      onClick={destination.route ? handleNavigate : undefined}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      {/* Image carousel */}
      <div className="map-popup-img-wrap">
        {currentSlide ? (
          <>
            {outgoingSrc && outgoingSrc !== currentSlide.src && (
              <img
                key={`out-${outgoingSrc}`}
                src={outgoingSrc}
                alt=""
                aria-hidden="true"
                className="map-popup-img map-popup-img--active"
                draggable={false}
              />
            )}
            <img
              key={`cur-${currentSlide.src}`}
              src={currentSlide.src}
              alt={currentSlide.alt}
              className={cn(
                "map-popup-img",
                entering ? "map-popup-img--hidden" : "map-popup-img--active",
              )}
              loading="eager"
              decoding="async"
              draggable={false}
              onLoad={() => {
                loadedUrlsRef.current.add(currentSlide.src);
              }}
              onError={() => {
                markFailed(currentSlide.src);
              }}
            />
            {hasMultiple && (
              <div className="map-popup-dots">
                {validSlides.map((slide, i) => (
                  <button
                    key={slide.src}
                    type="button"
                    aria-label={`Image ${i + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleManualSelect(i);
                    }}
                    className={cn(
                      "map-popup-dot",
                      i === safeIndex && "map-popup-dot--active",
                    )}
                  />
                ))}
              </div>
            )}
          </>
        ) : (
          <div className="map-popup-placeholder">
            <span>{destination.name[0]}</span>
          </div>
        )}

        {/* Category badge */}
        <span className="map-popup-badge" style={{ background: themeColor }}>
          {themeLabel}
        </span>

        {/* Close button */}
        <button
          type="button"
          aria-label="Close"
          onClick={(e) => {
            e.stopPropagation();
            onClose();
          }}
          className="map-popup-close"
        >
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="map-popup-body">
        <p className="map-popup-region">{destination.region}</p>
        <h3 className="map-popup-name">{destination.name}</h3>
        <p className="map-popup-summary">{destination.summary}</p>
        <span className="map-popup-cta">
          Explore →
        </span>
      </div>
    </div>
  );
}
