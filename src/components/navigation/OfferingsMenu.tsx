import { useEffect, useMemo, useRef, useState } from "react";
import { offeringsNavigation } from "../../data/navigation";
import { offeringsById, type OfferingId } from "../../data/whatWeOffer";
import { Link } from "../../router/Router";
import { cn } from "../../utils/cn";
import { ArrowRightIcon, ChevronRightIcon } from "../icons/Icons";

type OfferingsMenuProps = {
  id: string;
  open: boolean;
  onNavigate: () => void;
};

type PreviewLayer = {
  src: string;
  alt: string;
  objectPosition: string;
};

type ResolvedOfferingItem = {
  id: string;
  label: string;
  href: string;
  description: string;
  eyebrow: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
};

const OFFERING_MEDIA_MAP: Record<string, OfferingId> = {
  inbound: "inbound",
  fit: "customized-fit",
  "special-interest": "special-interest",
  group: "fixed-group",
  school: "school-college",
  college: "school-college",
};

const DEFAULT_OFFERING_ID = "inbound";
const FALLBACK_PROMOTE_MS = 270;

export function OfferingsMenu({ id, open, onNavigate }: OfferingsMenuProps) {
  const resolvedItems = useMemo<ResolvedOfferingItem[]>(() => {
    return offeringsNavigation.flatMap((group) =>
      group.items.map((item) => {
        const mappedId = OFFERING_MEDIA_MAP[item.id] ?? "inbound";
        const mediaSource = offeringsById[mappedId];
        return {
          id: item.id,
          label: item.label,
          href: item.href,
          description: item.description ?? mediaSource.description,
          eyebrow: group.label,
          image: mediaSource.image,
          imageAlt: mediaSource.imageAlt,
          imagePosition: mediaSource.imagePosition ?? "center center",
        };
      }),
    );
  }, []);

  const itemsById = useMemo(
    () =>
      resolvedItems.reduce<Record<string, ResolvedOfferingItem>>((acc, item) => {
        acc[item.id] = item;
        return acc;
      }, {}),
    [resolvedItems],
  );

  const defaultItem = itemsById[DEFAULT_OFFERING_ID] ?? resolvedItems[0];
  const [activeOfferingId, setActiveOfferingId] = useState<string>(defaultItem.id);
  const activeItem = itemsById[activeOfferingId] ?? defaultItem;

  const [hasOpened, setHasOpened] = useState(open);
  const [baseLayer, setBaseLayer] = useState<PreviewLayer>({
    src: defaultItem.image,
    alt: defaultItem.imageAlt,
    objectPosition: defaultItem.imagePosition,
  });
  const [incomingLayer, setIncomingLayer] = useState<(PreviewLayer & { visible: boolean }) | null>(null);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const loadedImagesRef = useRef<Set<string>>(new Set());
  const baseLayerRef = useRef(baseLayer);
  baseLayerRef.current = baseLayer;

  // Reset preview to default ("Inbound Market Specialist Tours") whenever the menu opens
  useEffect(() => {
    if (!open) return;
    setHasOpened(true);

    setActiveOfferingId(defaultItem.id);

    // Pre-warm unique offering images once the user opens the menu for instant hover crossfades
    const uniqueSrcs = new Set(resolvedItems.map((entry) => entry.image));
    uniqueSrcs.forEach((src) => {
      if (loadedImagesRef.current.has(src)) return;
      const preloader = new Image();
      preloader.onload = () => {
        loadedImagesRef.current.add(src);
      };
      preloader.src = src;
    });
  }, [open, defaultItem.id, resolvedItems]);

  // Smooth single-image crossfade whenever active offering photo changes
  useEffect(() => {
    const nextLayer: PreviewLayer = {
      src: activeItem.image,
      alt: activeItem.imageAlt,
      objectPosition: activeItem.imagePosition,
    };

    if (baseLayerRef.current.src === nextLayer.src) {
      setBaseLayer(nextLayer);
      setIncomingLayer(null);
      return;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reducedMotion) {
      setBaseLayer(nextLayer);
      setIncomingLayer(null);
      return;
    }

    let cancelled = false;
    let rafId: number | null = null;
    let promoteTimer: number | null = null;

    const getTransitionDurationMs = () => {
      if (typeof window === "undefined" || !containerRef.current) return FALLBACK_PROMOTE_MS;
      const raw = window
        .getComputedStyle(containerRef.current)
        .getPropertyValue("--nav-offerings-image-duration")
        .trim();
      const parsed = Number.parseFloat(raw);
      if (!Number.isFinite(parsed) || parsed < 0) return FALLBACK_PROMOTE_MS;
      const ms = raw.endsWith("ms") || !raw.endsWith("s") ? parsed : parsed * 1000;
      return Math.max(ms + 25, 50);
    };

    const startCrossfade = () => {
      if (cancelled) return;
      setIncomingLayer({ ...nextLayer, visible: false });
      rafId = window.requestAnimationFrame(() => {
        rafId = window.requestAnimationFrame(() => {
          if (cancelled) return;
          setIncomingLayer((current) =>
            current && current.src === nextLayer.src ? { ...current, visible: true } : current,
          );
          promoteTimer = window.setTimeout(() => {
            if (cancelled) return;
            setBaseLayer(nextLayer);
            setIncomingLayer(null);
          }, getTransitionDurationMs());
        });
      });
    };

    if (loadedImagesRef.current.has(nextLayer.src)) {
      startCrossfade();
    } else {
      const loader = new Image();
      loader.onload = () => {
        loadedImagesRef.current.add(nextLayer.src);
        startCrossfade();
      };
      loader.onerror = () => {
        if (cancelled) return;
        setBaseLayer(nextLayer);
        setIncomingLayer(null);
      };
      loader.src = nextLayer.src;
    }

    return () => {
      cancelled = true;
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (promoteTimer !== null) window.clearTimeout(promoteTimer);
    };
  }, [activeItem.image, activeItem.imageAlt, activeItem.imagePosition]);

  const handleActivateOffering = (offeringId: string) => {
    if (offeringId === activeOfferingId) return;
    setActiveOfferingId(offeringId);
  };

  return (
    <div
      ref={containerRef}
      id={id}
      role="region"
      aria-label="Our offerings"
      className="nav-menu-surface nav-offerings-menu overflow-hidden"
    >
      <div className="nav-offerings-grid">
        {offeringsNavigation.map((group, index) => (
          <div
            key={group.id}
            className={cn(
              "nav-offerings-col",
              index === 0
                ? "nav-offerings-col--first border-b border-line md:border-r lg:border-b-0"
                : "nav-offerings-col--second border-b border-line lg:border-b-0 lg:border-r",
            )}
          >
            <p className="nav-dropdown-heading mb-3 px-2 font-semibold tracking-[0.16em] text-ink-soft uppercase">
              {group.label}
            </p>
            <ul className="nav-offerings-list">
              {group.items.map((item) => {
                const isActive = item.id === activeItem.id;
                return (
                  <li key={item.id}>
                    <Link
                      to={item.href}
                      onClick={onNavigate}
                      onMouseEnter={() => handleActivateOffering(item.id)}
                      onFocus={() => handleActivateOffering(item.id)}
                      aria-current={isActive ? "true" : undefined}
                      className={cn(
                        "nav-offerings-link group flex items-start justify-between gap-3 rounded-lg transition-colors duration-150",
                        isActive && "is-active",
                      )}
                    >
                      <span>
                        <span className="nav-offerings-item-title block font-semibold text-ink">
                          {item.label}
                        </span>
                        {item.description && (
                          <span className="nav-offerings-item-desc mt-0.5 block leading-snug text-ink-soft">
                            {item.description}
                          </span>
                        )}
                      </span>
                      <ChevronRightIcon
                        size={14}
                        className={cn(
                          "nav-dropdown-icon mt-1 shrink-0 transition-[color,opacity,transform] duration-150",
                          isActive
                            ? "translate-x-0 text-forest opacity-100"
                            : "text-ink-soft opacity-0 group-hover:translate-x-0.5 group-hover:opacity-100",
                        )}
                      />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* View All Packages bar directly beneath Columns 1 and 2 */}
        <div className="nav-offerings-footer border-t border-line lg:border-r">
          <Link
            to="/packages"
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-forest hover:text-forest-deep"
          >
            View All Packages
            <ArrowRightIcon size={14} className="nav-dropdown-icon" />
          </Link>
        </div>

        {/* Column 3: Dynamic Single-Image Preview (no thumbnails, no carousel, no counters) */}
        <div className="nav-offerings-preview-col bg-ivory/50" aria-label={`${activeItem.label} preview`}>
          <Link
            to={activeItem.href}
            onClick={onNavigate}
            className="nav-offerings-preview-card group relative block overflow-hidden bg-[#1e2722] focus-visible:outline-2 focus-visible:outline-forest"
            aria-label={`Explore ${activeItem.label}`}
          >
            {hasOpened && (
              <img
                src={baseLayer.src}
                alt={incomingLayer ? "" : activeItem.imageAlt}
                aria-hidden={Boolean(incomingLayer)}
                decoding="async"
                className="nav-offerings-preview-img"
                style={{ objectPosition: baseLayer.objectPosition }}
              />
            )}
            {hasOpened && incomingLayer && (
              <img
                src={incomingLayer.src}
                alt={incomingLayer.alt}
                decoding="async"
                className={cn(
                  "nav-offerings-preview-img nav-offerings-preview-img--incoming",
                  incomingLayer.visible && "is-visible",
                )}
                style={{ objectPosition: incomingLayer.objectPosition }}
              />
            )}

            {/* Subtle bottom gradient for clear typography readability */}
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent"
              aria-hidden="true"
            />

            {/* Text Overlay: Category Eyebrow, Offering Title, Short Description */}
            <div className="nav-offerings-preview-copy pointer-events-none absolute inset-x-0 bottom-0 p-4 text-paper sm:p-5">
              <span className="nav-offerings-preview-eyebrow block font-bold tracking-[0.18em] text-saffron uppercase">
                {activeItem.eyebrow}
              </span>
              <h3 className="nav-offerings-preview-title mt-0.5 font-display font-semibold leading-tight text-white transition-transform duration-200 group-hover:translate-x-0.5">
                {activeItem.label}
              </h3>
              <p className="nav-offerings-preview-desc mt-1 line-clamp-2 max-w-[46ch] leading-relaxed text-paper/85">
                {activeItem.description}
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
