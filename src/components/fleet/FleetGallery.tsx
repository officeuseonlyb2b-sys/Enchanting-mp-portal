import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "../../router/Router";
import {
  FLEET_HERO_URL,
  FLEET_INITIAL_VISIBLE_COUNT,
  carouselCategories,
  getCarouselCategoryForVehicleType,
  matchesSeatingRange,
  seatingRanges,
  types,
  vehicles,
  type FleetPhoto,
  type FleetVehicle,
} from "./catalog";
import {
  FleetExportError,
  exportBrandedFleetPhotos,
  type ExportFailure,
  type ExportProgress,
} from "./export";
import {
  ensureVehicleDiscovery,
  getFleetMediaSnapshot,
  markFleetUrlBroken,
  pauseFleetMediaDiscovery,
  prioritizeVehicleMedia,
  revalidateStaleFleetMedia,
  startFleetCoverDiscovery,
  startFleetGalleryDiscovery,
  stopFleetMediaDiscovery,
  subscribeFleetMedia,
} from "./fleetMedia";
import "./fleet.css";

type DialogScope =
  | { kind: "vehicle"; vehicleId: string }
  | { kind: "carousel" };

type CarouselSlide =
  | { isPlaceholder: false; photo: FleetPhoto }
  | { isPlaceholder: true; key: string; vehicle: FleetVehicle };

type DownloadNotice =
  | {
      tone: "error";
      title: string;
      message: string;
      failedItems: ExportFailure[];
    }
  | {
      tone: "warning";
      title: string;
      message: string;
      failedItems: ExportFailure[];
    }
  | {
      tone: "success";
      title: string;
      message: string;
      failedItems: [];
    };

function Car({ type }: { type: number }) {
  const coach = type >= 5;
  const urbania = type === 4;
  const traveller = type === 3;
  const sedan = type === 1;

  return (
    <svg viewBox="0 0 74 34" width="66" height="34" fill="currentColor" aria-hidden="true">
      <path
        d={
          coach
            ? "M4 26V7Q4 3 9 3H60Q65 3 66 9L71 20V26Z"
            : urbania
              ? "M4 26V11Q4 6 10 6H51Q56 6 61 13L70 19Q71 22 71 26Z"
              : traveller
                ? "M3 26V14L9 5H49L59 15L71 18V26Z"
                : sedan
                  ? "M3 26V18L16 15L26 8H45L56 15L71 19V26Z"
                  : "M4 26V16L10 9H46L56 15L70 18V26Z"
        }
      />
      <path
        fill="#fff5dd"
        d={
          coach
            ? "M8 7H49V15H8ZM53 7H62L65 15H53Z"
            : urbania
              ? "M9 9H48V15H9ZM51 9H56L62 15H51Z"
              : traveller
                ? "M9 9H46V15H9ZM49 9H56L61 15H49Z"
                : "M19 15L27 10H36V15ZM39 10H45L53 15H39Z"
        }
      />
      {coach && <path stroke="currentColor" strokeWidth="2" d="M18 6V16M29 6V16M40 6V16" />}
      {urbania && <path stroke="currentColor" strokeWidth="1.8" d="M22 8.5V15.5M35 8.5V15.5" />}
      {[16, 57].map((x) => (
        <circle key={x} cx={x} cy="26" r="6" stroke="#fff5dd" strokeWidth="1.6" />
      ))}
    </svg>
  );
}

function PhotoPlaceholder({
  label,
  type = 0,
  variant = "card",
}: {
  label: string;
  type?: number;
  variant?: "card" | "carousel" | "dialog";
}) {
  return (
    <figure
      className={`ef-photo-placeholder ef-photo-placeholder--${variant}`}
      role="img"
      aria-label={`${label} — Photo Coming Soon`}
    >
      <div className="ef-photo-placeholder__inner">
        <span className="ef-photo-placeholder__icon" aria-hidden="true">
          <Car type={type} />
        </span>
        <span className="ef-photo-placeholder__badge">Photo Coming Soon</span>
      </div>
    </figure>
  );
}

function formatCounter(current: number, total: number): string {
  return `${String(current).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
}

interface CardPlacement {
  visible: boolean;
  x: number;
  w: number;
  h: number;
  rotY: number;
  opacity: number;
  zIndex: number;
}

const DEFAULT_ASPECT_RATIO = 1.5;

function fitPhotoFrame(aspectRatio: number, maxW: number, maxH: number): { w: number; h: number } {
  const safeAr = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : DEFAULT_ASPECT_RATIO;
  let h = maxH;
  let w = h * safeAr;
  if (w > maxW) {
    w = maxW;
    h = w / safeAr;
  }
  return { w: Math.max(40, Math.round(w)), h: Math.max(40, Math.round(h)) };
}

function computeCoverflowLayout(
  trackWidth: number,
  slideCount: number,
  activeIndex: number,
  getAspectRatio: (index: number) => number,
): { stageHeight: number; placements: Map<number, CardPlacement> } {
  const placements = new Map<number, CardPlacement>();
  if (slideCount === 0 || trackWidth <= 0) {
    return { stageHeight: 280, placements };
  }

  const isMobile = trackWidth < 640;
  const isTablet = trackWidth >= 640 && trackWidth < 1024;
  const sidePad = isMobile ? 16 : isTablet ? 20 : 28;
  const gap = isMobile ? 0 : isTablet ? 14 : 18;
  const availW = Math.max(220, trackWidth - sidePad * 2);

  const stageHeight = isMobile
    ? Math.round(Math.min(340, Math.max(220, availW * 0.72)))
    : isTablet
      ? Math.round(Math.min(340, Math.max(240, trackWidth * 0.36)))
      : Math.round(Math.min(390, Math.max(260, trackWidth * 0.27)));

  const desiredMaxSide = isMobile ? 0 : isTablet ? 1 : 2;
  let maxSide = Math.min(desiredMaxSide, Math.floor((slideCount - 1) / 2));

  // Build active slot offsets in range [-maxSide, +maxSide] without duplicates
  const buildSlots = (sideCount: number) => {
    const slots: { offset: number; index: number }[] = [{ offset: 0, index: activeIndex }];
    for (let s = 1; s <= sideCount; s += 1) {
      const rightIdx = (activeIndex + s) % slideCount;
      const leftIdx = (activeIndex - s + slideCount) % slideCount;
      if (rightIdx !== activeIndex && !slots.some((x) => x.index === rightIdx)) {
        slots.push({ offset: s, index: rightIdx });
      }
      if (leftIdx !== activeIndex && !slots.some((x) => x.index === leftIdx)) {
        slots.push({ offset: -s, index: leftIdx });
      }
    }
    return slots;
  };

  // Special case: 2 slides show center + 1 right neighbor on tablet/desktop
  const getSlotsWithEven = (sideCount: number) => {
    if (sideCount > 0 && slideCount === 2) {
      return [
        { offset: 0, index: activeIndex },
        { offset: 1, index: (activeIndex + 1) % 2 },
      ];
    }
    return buildSlots(sideCount);
  };

  const sizeForOffset = (offset: number, scale = 1) => {
    const abs = Math.abs(offset);
    const heightRatio = abs === 0 ? 1 : abs === 1 ? 0.78 : 0.6;
    const widthRatio = isMobile
      ? 1
      : isTablet
        ? abs === 0
          ? 0.5
          : 0.28
        : abs === 0
          ? 0.36
          : abs === 1
            ? 0.23
            : 0.16;
    return {
      maxH: stageHeight * heightRatio * scale,
      maxW: Math.max(80, availW * widthRatio * scale),
    };
  };

  let slots = getSlotsWithEven(maxSide);
  const measureRow = (currentSlots: { offset: number; index: number }[], scale: number) => {
    const dims = new Map<number, { w: number; h: number }>();
    for (const s of currentSlots) {
      const box = sizeForOffset(s.offset, scale);
      dims.set(s.offset, fitPhotoFrame(getAspectRatio(s.index), box.maxW, box.maxH));
    }

    const xs = new Map<number, number>();
    xs.set(0, 0);
    for (let s = 1; s <= 2; s += 1) {
      if (dims.has(s) && dims.has(s - 1)) {
        xs.set(s, (xs.get(s - 1) ?? 0) + (dims.get(s - 1)!.w / 2) + gap + (dims.get(s)!.w / 2));
      }
      if (dims.has(-s) && dims.has(-(s - 1))) {
        xs.set(
          -s,
          (xs.get(-(s - 1)) ?? 0) - ((dims.get(-(s - 1))!.w / 2) + gap + (dims.get(-s)!.w / 2)),
        );
      }
    }

    let minLeft = Infinity;
    let maxRight = -Infinity;
    for (const s of currentSlots) {
      const cx = xs.get(s.offset) ?? 0;
      const hw = dims.get(s.offset)!.w / 2;
      minLeft = Math.min(minLeft, cx - hw);
      maxRight = Math.max(maxRight, cx + hw);
    }
    return { dims, xs, totalSpan: maxRight - minLeft, centerShift: (minLeft + maxRight) / 2 };
  };

  let layout = measureRow(slots, 1);

  // If 5 photos cannot comfortably fit at >= 72% scale, drop outer cards instead of clipping
  if (maxSide === 2 && layout.totalSpan > availW) {
    const neededScale = (availW - gap * 4) / Math.max(1, layout.totalSpan - gap * 4);
    if (neededScale < 0.72) {
      maxSide = 1;
      slots = getSlotsWithEven(maxSide);
      layout = measureRow(slots, 1);
    }
  }

  // Uniformly scale down if still slightly wider than available track width
  if (layout.totalSpan > availW && layout.totalSpan > 0) {
    const gapsTotal = gap * Math.max(0, slots.length - 1);
    const cardWidthsSum = Math.max(1, layout.totalSpan - gapsTotal);
    const fitScale = Math.max(0.55, Math.min(1, (availW - gapsTotal) / cardWidthsSum));
    layout = measureRow(slots, fitScale);
  }

  for (const s of slots) {
    const abs = Math.abs(s.offset);
    const d = layout.dims.get(s.offset)!;
    const rawX = layout.xs.get(s.offset) ?? 0;
    // Keep row visually centered even when asymmetric (e.g., 2 slides)
    const x = Math.round(rawX - layout.centerShift);
    const rotY = isMobile ? 0 : s.offset === 0 ? 0 : s.offset > 0 ? (abs === 1 ? -16 : -22) : abs === 1 ? 16 : 22;
    const opacity = abs === 0 ? 1 : abs === 1 ? 0.94 : 0.8;
    const zIndex = abs === 0 ? 5 : abs === 1 ? 4 : 3;
    placements.set(s.index, { visible: true, x, w: d.w, h: d.h, rotY, opacity, zIndex });
  }

  return { stageHeight, placements };
}

export function FleetGallery() {
  const [media, setMedia] = useState(getFleetMediaSnapshot);
  const [kind, setKind] = useState(0);
  const [range, setRange] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [cat, setCat] = useState(0);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [dialogIndex, setDialogIndex] = useState(0);
  const [mode, setMode] = useState<"view" | "download" | null>(null);
  const [dialogScope, setDialogScope] = useState<DialogScope | null>(null);
  const [paused, pause] = useState(() =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [visible, setVisible] = useState(false);
  const [isNativeFs, setIsNativeFs] = useState(false);
  const [chosenKeys, setChosenKeys] = useState<string[]>([]);
  const [compact, setCompact] = useState(false);
  const [busy, setBusy] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [discoveringVehiclePhotos, setDiscoveringVehiclePhotos] = useState(false);
  const [downloadNotice, setDownloadNotice] = useState<DownloadNotice | null>(null);
  const [ratiosByUrl, setRatiosByUrl] = useState<Record<string, number>>({});
  const [trackWidth, setTrackWidth] = useState<number>(() =>
    typeof window !== "undefined" ? Math.min(1540, window.innerWidth) : 1280,
  );

  const section = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const showAllBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);
  const scrollPosRef = useRef<number>(0);
  const start = useRef<number | null>(null);
  const swipe = useRef(false);
  const discoveryRequestRef = useRef<Promise<FleetPhoto[]> | null>(null);

  const cars = useMemo(
    () =>
      vehicles.filter(
        (v) => (!kind || kind === v.type) && matchesSeatingRange(v, range),
      ),
    [kind, range],
  );

  const canExpandGrid = cars.length > FLEET_INITIAL_VISIBLE_COUNT;
  const visibleCars = useMemo(
    () => (showAll ? cars : cars.slice(0, FLEET_INITIAL_VISIBLE_COUNT)),
    [cars, showAll],
  );
  const visibleCarIdsKey = useMemo(
    () => visibleCars.map((v) => v.id).join("|"),
    [visibleCars],
  );

  useEffect(() => {
    const unsubscribe = subscribeFleetMedia(() => {
      setMedia(getFleetMediaSnapshot());
    });

    const onVisibility = () => {
      if (document.hidden) {
        pauseFleetMediaDiscovery();
      } else {
        revalidateStaleFleetMedia();
      }
    };
    const onFocus = () => revalidateStaleFleetMedia();
    const onOnline = () => revalidateStaleFleetMedia();
    const onFsChange = () => setIsNativeFs(Boolean(document.fullscreenElement));

    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFsChange);
    window.addEventListener("focus", onFocus);
    window.addEventListener("online", onOnline);

    return () => {
      unsubscribe();
      stopFleetMediaDiscovery();
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFsChange);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  // Demand-driven cover discovery only for currently visible cards
  useEffect(() => {
    const ids = visibleCarIdsKey ? visibleCarIdsKey.split("|") : [];
    startFleetCoverDiscovery(ids);
  }, [visibleCarIdsKey]);

  const photosByVehicle = useMemo(() => {
    const grouped = new Map<string, FleetPhoto[]>();
    for (const photo of media.availablePhotos) {
      const existing = grouped.get(photo.vehicleId) ?? [];
      existing.push(photo);
      grouped.set(photo.vehicleId, existing);
    }
    return grouped;
  }, [media.availablePhotos]);

  const realCarouselPhotos = useMemo(
    () =>
      media.availablePhotos.filter(
        (p) => !cat || getCarouselCategoryForVehicleType(p.type) === cat,
      ),
    [media.availablePhotos, cat],
  );

  const carouselSlides = useMemo<CarouselSlide[]>(() => {
    if (realCarouselPhotos.length > 0) {
      return realCarouselPhotos.map((photo) => ({ isPlaceholder: false, photo }));
    }
    const matchingVehicles = vehicles.filter(
      (v) => !cat || getCarouselCategoryForVehicleType(v.type) === cat,
    );
    return matchingVehicles.map((vehicle) => ({
      isPlaceholder: true,
      key: `placeholder-${vehicle.id}`,
      vehicle,
    }));
  }, [realCarouselPhotos, cat]);

  const carouselCount = carouselSlides.length;
  const safeCarouselIndex = carouselCount > 0 ? carouselIndex % carouselCount : 0;
  const activeSlide = carouselSlides[safeCarouselIndex];

  useEffect(() => {
    const el = trackRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const w = Math.floor(el.getBoundingClientRect().width);
      if (w > 0) setTrackWidth((prev) => (prev === w ? prev : w));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const recordNaturalRatio = (url: string, img: HTMLImageElement) => {
    if (!img.naturalWidth || !img.naturalHeight) return;
    const ar = img.naturalWidth / img.naturalHeight;
    setRatiosByUrl((prev) => {
      if (prev[url] && Math.abs(prev[url] - ar) < 0.01) return prev;
      return { ...prev, [url]: ar };
    });
  };

  const coverflowLayout = useMemo(
    () =>
      computeCoverflowLayout(trackWidth, carouselCount, safeCarouselIndex, (idx) => {
        const slide = carouselSlides[idx];
        if (!slide || slide.isPlaceholder) return 1.5;
        return ratiosByUrl[slide.photo.url] ?? 1.5;
      }),
    [trackWidth, carouselCount, safeCarouselIndex, carouselSlides, ratiosByUrl],
  );

  const scopedVehicle = useMemo(
    () =>
      dialogScope?.kind === "vehicle"
        ? vehicles.find((v) => v.id === dialogScope.vehicleId) ?? null
        : null,
    [dialogScope],
  );

  const dialogPhotos = useMemo(() => {
    if (dialogScope?.kind === "vehicle") {
      return photosByVehicle.get(dialogScope.vehicleId) ?? [];
    }
    return realCarouselPhotos;
  }, [dialogScope, photosByVehicle, realCarouselPhotos]);

  const dialogCount = dialogPhotos.length;
  const safeDialogIndex = dialogCount > 0 ? dialogIndex % dialogCount : 0;
  const activeDialogPhoto = dialogPhotos[safeDialogIndex];

  useEffect(() => {
    if (carouselIndex >= carouselCount && carouselCount > 0) {
      setCarouselIndex(0);
    }
  }, [carouselIndex, carouselCount]);

  useEffect(() => {
    if (dialogIndex >= dialogCount && dialogCount > 0) {
      setDialogIndex(0);
    }
  }, [dialogIndex, dialogCount]);

  const moveCarousel = (delta: number) => {
    if (carouselCount < 2) return;
    setCarouselIndex((i) => (i + delta + carouselCount) % carouselCount);
  };

  const moveDialog = (delta: number) => {
    if (dialogCount < 2) return;
    setDialogIndex((i) => (i + delta + dialogCount) % dialogCount);
  };

  useEffect(() => {
    let near = false;
    const update = () => setVisible(near && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      update();
    });
    const prefetchObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          startFleetGalleryDiscovery();
          prefetchObserver.disconnect();
        }
      },
      { rootMargin: "300px 0px" },
    );
    if (section.current) {
      observer.observe(section.current);
      prefetchObserver.observe(section.current);
    }
    document.addEventListener("visibilitychange", update);
    return () => {
      observer.disconnect();
      prefetchObserver.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  // Infinite seamless autoplay every 3s; pauses on hover, drag, offscreen, hidden tab, or open modal
  useEffect(() => {
    if (!visible || mode || paused || isHovered || isDragging || carouselCount < 2) {
      return;
    }
    const timer = window.setTimeout(() => moveCarousel(1), 3000);
    return () => window.clearTimeout(timer);
  }, [visible, mode, paused, isHovered, isDragging, safeCarouselIndex, carouselCount, cat]);

  // Body scroll locking + dialog open/close synchronization
  useEffect(() => {
    if (!mode) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (dialog.current && !dialog.current.open) {
      dialog.current.showModal();
    }
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mode]);

  // Keyboard navigation inside fullscreen viewer
  useEffect(() => {
    if (mode !== "view") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        moveDialog(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        moveDialog(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, dialogCount]);

  function captureTrigger() {
    if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    scrollPosRef.current = window.scrollY;
  }

  function openVehicleGallery(vehicleId: string) {
    captureTrigger();
    prioritizeVehicleMedia(vehicleId);
    setDialogScope({ kind: "vehicle", vehicleId });
    setDialogIndex(0);
    setDownloadNotice(null);
    setDiscoveringVehiclePhotos(true);
    setMode("view");
    const req = ensureVehicleDiscovery(vehicleId).finally(() => {
      setDiscoveringVehiclePhotos(false);
    });
    discoveryRequestRef.current = req;
  }

  function openCarouselLightbox() {
    if (!activeSlide) return;
    if (activeSlide.isPlaceholder) {
      openVehicleGallery(activeSlide.vehicle.id);
      return;
    }
    captureTrigger();
    startFleetGalleryDiscovery();
    const idx = realCarouselPhotos.findIndex((p) => p.key === activeSlide.photo.key);
    setDialogScope({ kind: "carousel" });
    setDialogIndex(idx >= 0 ? idx : 0);
    setDownloadNotice(null);
    setMode("view");
  }

  function openDownloadPicker(
    scope: DialogScope,
    initialKeys?: string[],
    autoSelectDiscovered = false,
  ) {
    const scopeList =
      scope.kind === "vehicle"
        ? photosByVehicle.get(scope.vehicleId) ?? []
        : realCarouselPhotos;
    if (scopeList.length === 0) return;

    if (!mode) captureTrigger();

    const keys =
      initialKeys && initialKeys.length > 0
        ? initialKeys.filter((k) => scopeList.some((p) => p.key === k))
        : [scopeList[0].key];

    setDialogScope(scope);
    setChosenKeys(keys.length > 0 ? keys : [scopeList[0].key]);
    setDownloadNotice(null);
    setExportProgress(null);
    setMode("download");

    if (scope.kind === "vehicle") {
      setDiscoveringVehiclePhotos(true);
      const req = ensureVehicleDiscovery(scope.vehicleId)
        .then((discovered) => {
          if (autoSelectDiscovered && discovered.length > 0) {
            setChosenKeys(discovered.map((p) => p.key));
          }
          return discovered;
        })
        .finally(() => {
          setDiscoveringVehiclePhotos(false);
        });
      discoveryRequestRef.current = req;
    }
  }

  async function toggleNativeFullscreen() {
    const el = dialog.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (typeof el.requestFullscreen === "function") {
        await el.requestFullscreen();
      }
    } catch {
      // Fallback gracefully to accessible modal fullscreen
    }
  }

  async function runDownload(overrideItems?: FleetPhoto[]) {
    if (busy) return;
    setBusy(true);
    setDownloadNotice(null);
    setExportProgress(null);
    try {
      let selectedItems =
        overrideItems ?? dialogPhotos.filter((p) => chosenKeys.includes(p.key));
      if (!overrideItems && scopedVehicle && discoveryRequestRef.current) {
        const discovered = await discoveryRequestRef.current;
        const freshMatch = discovered.filter((p) => chosenKeys.includes(p.key));
        if (freshMatch.length > 0) {
          selectedItems = freshMatch;
        }
      }
      if (selectedItems.length === 0) return;

      const cleanPrefix = scopedVehicle ? scopedVehicle.prefix.replace(/-+$/, "") : "";
      const zipName = cleanPrefix ? `EMP-${cleanPrefix}-gallery.zip` : "EMP-Fleet.zip";
      const result = await exportBrandedFleetPhotos(
        selectedItems,
        compact,
        zipName,
        (prog) => setExportProgress(prog),
      );

      if (result.failedItems.length > 0) {
        setDownloadNotice({
          tone: "warning",
          title: `${result.exportedCount} photo${result.exportedCount === 1 ? "" : "s"} downloaded, ${result.failedItems.length} unavailable`,
          message: `Downloaded ${result.filename}. The photographs listed below could not be prepared.`,
          failedItems: result.failedItems,
        });
      } else {
        setDownloadNotice({
          tone: "success",
          title: "Download ready",
          message: result.isZip
            ? `Saved ${result.exportedCount} branded photographs to ${result.filename}.`
            : `Saved branded photograph as ${result.filename}.`,
          failedItems: [],
        });
      }
    } catch (err) {
      if (err instanceof FleetExportError) {
        setDownloadNotice({
          tone: "error",
          title:
            err.reason === "cors"
              ? "Download blocked by CDN permissions"
              : "Could not prepare download",
          message: err.message,
          failedItems: err.failedItems,
        });
      } else {
        setDownloadNotice({
          tone: "error",
          title: "Could not prepare download",
          message: "An unexpected error occurred while preparing your photographs. Please retry.",
          failedItems: [],
        });
      }
    } finally {
      setBusy(false);
      setExportProgress(null);
    }
  }

  function handleCloseDialog() {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
    prioritizeVehicleMedia(null);
    discoveryRequestRef.current = null;
    setDiscoveringVehiclePhotos(false);
    setBusy(false);
    setExportProgress(null);
    setMode(null);
    setDialogScope(null);
    setDownloadNotice(null);

    const savedY = scrollPosRef.current;
    const trigger = lastTriggerRef.current;
    requestAnimationFrame(() => {
      if (trigger && document.contains(trigger)) {
        trigger.focus({ preventScroll: true });
      }
      window.scrollTo({ top: savedY, behavior: "auto" });
    });
  }

  function handleToggleShowAll() {
    const next = !showAll;
    const prevBtnTop = showAllBtnRef.current?.getBoundingClientRect().top ?? null;
    setShowAll(next);
    if (!next && prevBtnTop !== null) {
      requestAnimationFrame(() => {
        const newTop = showAllBtnRef.current?.getBoundingClientRect().top ?? null;
        if (newTop !== null) {
          window.scrollBy({ top: newTop - prevBtnTop, behavior: "auto" });
        }
      });
    }
  }

  function togglePhotoSelection(key: string) {
    setChosenKeys((curr) =>
      curr.includes(key) ? curr.filter((k) => k !== key) : [...curr, key],
    );
  }

  const carouselControls = (
    <div className="emp-controls">
      <button
        type="button"
        aria-label="Previous photo"
        disabled={carouselCount < 2}
        onClick={() => moveCarousel(-1)}
      >
        ←
      </button>
      <span>{formatCounter(safeCarouselIndex + 1, Math.max(1, carouselCount))}</span>
      <button
        type="button"
        aria-label="Next photo"
        disabled={carouselCount < 2}
        onClick={() => moveCarousel(1)}
      >
        →
      </button>
      <button
        type="button"
        aria-label={paused ? "Play slideshow" : "Pause slideshow"}
        title={paused ? "Resume autoplay" : "Pause autoplay"}
        onClick={() => pause(!paused)}
      >
        {paused ? "▶" : "Ⅱ"}
      </button>
    </div>
  );

  const carouselGestures = {
    onPointerDown: (e: React.PointerEvent) => {
      start.current = e.clientX;
      swipe.current = false;
      setIsDragging(true);
    },
    onPointerCancel: () => {
      start.current = null;
      setIsDragging(false);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (start.current !== null && Math.abs(e.clientX - start.current) > 36) {
        swipe.current = true;
        moveCarousel(e.clientX < start.current ? 1 : -1);
      }
      start.current = null;
      setIsDragging(false);
    },
    onPointerLeave: () => {
      if (isDragging) {
        start.current = null;
        setIsDragging(false);
      }
    },
  };

  const dialogGestures = {
    onPointerDown: (e: React.PointerEvent) => {
      start.current = e.clientX;
      swipe.current = false;
    },
    onPointerCancel: () => {
      start.current = null;
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (start.current !== null && Math.abs(e.clientX - start.current) > 36) {
        swipe.current = true;
        moveDialog(e.clientX < start.current ? 1 : -1);
      }
      start.current = null;
    },
  };

  const carouselHasDownloadablePhotos = realCarouselPhotos.length > 0;
  const activeCarouselPhoto =
    activeSlide && !activeSlide.isPlaceholder ? activeSlide.photo : null;
  const activeCarouselLabel = activeSlide
    ? activeSlide.isPlaceholder
      ? activeSlide.vehicle.name
      : activeSlide.photo.label
    : "";
  const activeCarouselSlotLabel =
    activeSlide && !activeSlide.isPlaceholder
      ? `Photo ${String(activeSlide.photo.slot).padStart(2, "0")}`
      : null;

  const canUseNativeFs =
    typeof document !== "undefined" && Boolean(document.fullscreenEnabled);

  return (
    <div className="emp-fleet">
      {media.heroAvailable ? (
        <h1 className="ef-hero-banner">
          <img
            src={FLEET_HERO_URL}
            alt="Our Fleet — Every Journey, Comfortably Yours."
            decoding="async"
            onError={() => markFleetUrlBroken(FLEET_HERO_URL)}
          />
        </h1>
      ) : (
        <header className="ef-hero-placeholder">
          <div className="ef-hero-placeholder__inner">
            <div className="emp-mark" aria-hidden="true">
              ──── ❀ ────
            </div>
            <h1>Our Fleet</h1>
            <p className="ef-hero-placeholder__sub">Every Journey, Comfortably Yours.</p>
            <span className="ef-photo-placeholder__badge">Photo Coming Soon</span>
          </div>
        </header>
      )}

      <div className="ef-filters">
        {types.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={kind === i}
            onClick={() => {
              setKind(i);
              setShowAll(false);
            }}
          >
            <Car type={i} />
            <span>{name}</span>
          </button>
        ))}
        <label>
          Seating Range
          <select
            value={range}
            onChange={(e) => {
              setRange(+e.target.value);
              setShowAll(false);
            }}
          >
            {seatingRanges.map((r, i) => (
              <option key={r} value={i}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="ef-note">Representative vehicles · Official fleet configurations</p>

      <div className="ef-grid">
        {visibleCars.map((v, idx) => {
          const vehiclePhotos = photosByVehicle.get(v.id) ?? [];
          const cover = vehiclePhotos.find((p) => p.slot === 1);
          const hasDownloadable = vehiclePhotos.length > 0;
          const isRevealed = idx >= FLEET_INITIAL_VISIBLE_COUNT;

          return (
            <article key={v.id} className={isRevealed ? "ef-card--revealed" : undefined}>
              {cover ? (
                <img
                  src={cover.url}
                  alt={v.name}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  onError={() => markFleetUrlBroken(cover.url)}
                />
              ) : (
                <PhotoPlaceholder label={v.name} type={v.type} variant="card" />
              )}
              <h3>{v.name}</h3>
              {v.seatingConfiguration && (
                <p className="ef-card-spec">{v.seatingConfiguration}</p>
              )}
              <div className="ef-card-actions">
                <button type="button" onClick={() => openVehicleGallery(v.id)}>
                  View Gallery
                </button>
                <button
                  type="button"
                  disabled={!hasDownloadable}
                  aria-disabled={!hasDownloadable}
                  className={!hasDownloadable ? "ef-download-disabled" : undefined}
                  title={
                    hasDownloadable
                      ? `Download ${v.name} photos`
                      : "Photo downloads available once originals are uploaded"
                  }
                  onClick={() =>
                    openDownloadPicker(
                      { kind: "vehicle", vehicleId: v.id },
                      vehiclePhotos.map((p) => p.key),
                      true,
                    )
                  }
                >
                  Download
                </button>
                <Link to="/create-query">Create Query</Link>
              </div>
            </article>
          );
        })}
      </div>

      {canExpandGrid && (
        <div className="ef-show-all-wrap">
          <button
            ref={showAllBtnRef}
            type="button"
            className="emp-save ef-show-all-btn"
            aria-expanded={showAll}
            onClick={handleToggleShowAll}
          >
            <span>{showAll ? "Show Less" : "Show All Vehicles"}</span>
            <svg
              className={`ef-show-all-chevron${showAll ? " ef-show-all-chevron--up" : ""}`}
              viewBox="0 0 16 16"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M4 6l4 4 4-4" />
            </svg>
          </button>
        </div>
      )}

      {!cars.length && (
        <button
          type="button"
          className="emp-save"
          onClick={() => {
            setKind(0);
            setRange(0);
            setShowAll(false);
          }}
        >
          No matches · Reset filters
        </button>
      )}

      {/* MODULE 2 — PREMIUM 3D COVERFLOW GALLERY (Option A) */}
      <div
        ref={section}
        className="ef-show"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onKeyDown={(e) => {
          if (mode) return;
          if (e.key === "ArrowLeft") moveCarousel(-1);
          if (e.key === "ArrowRight") moveCarousel(1);
        }}
      >
        <div className="emp-mark" aria-hidden="true">
          ──── ❀ ────
        </div>
        <p className="emp-eyebrow">OUR FLEET</p>
        <h2>Explore Our Fleet</h2>
        <p className="ef-show__sub">
          <i>Explore our vehicles, inside and out.</i>
        </p>

        <div className="emp-tabs" role="tablist" aria-label="Fleet categories">
          {carouselCategories.map((name, i) => (
            <button
              type="button"
              key={name}
              role="tab"
              aria-selected={cat === i}
              aria-pressed={cat === i}
              onClick={() => {
                setCat(i);
                setCarouselIndex(0);
              }}
            >
              {name}
            </button>
          ))}
        </div>

        <div
          ref={trackRef}
          className="emp-track"
          style={{ height: `${coverflowLayout.stageHeight}px` }}
          {...carouselGestures}
        >
          {carouselSlides.map((slide, i) => {
            const placement = coverflowLayout.placements.get(i);
            const isVisibleSlot = Boolean(placement?.visible);
            const isActive = i === safeCarouselIndex;
            const label = slide.isPlaceholder ? slide.vehicle.name : slide.photo.label;
            const imgSrc = slide.isPlaceholder ? "" : slide.photo.url;

            const cardStyle: React.CSSProperties = placement
              ? {
                  width: `${placement.w}px`,
                  height: `${placement.h}px`,
                  zIndex: placement.zIndex,
                  opacity: placement.opacity,
                  transform: `translate3d(calc(-50% + ${placement.x}px), -50%, 0) perspective(1100px) rotateY(${placement.rotY}deg)`,
                  visibility: "visible",
                  pointerEvents: "auto",
                }
              : {
                  width: "160px",
                  height: "110px",
                  zIndex: 0,
                  opacity: 0,
                  transform: "translate3d(-50%, -50%, 0) scale(0.7)",
                  visibility: "hidden",
                  pointerEvents: "none",
                };

            return (
              <div
                key={slide.isPlaceholder ? slide.key : slide.photo.url}
                className={`emp-card${isActive ? " emp-card--active" : ""}`}
                data-pos={isVisibleSlot ? (isActive ? "0" : placement && placement.x > 0 ? "side-r" : "side-l") : "hidden"}
                style={cardStyle}
                aria-hidden={!isVisibleSlot ? "true" : undefined}
              >
                <button
                  type="button"
                  className="emp-card__surface"
                  tabIndex={isVisibleSlot ? 0 : -1}
                  aria-label={isActive ? `Open ${label} fullscreen` : `View ${label}`}
                  onClick={() => {
                    if (swipe.current) return;
                    if (!isActive) setCarouselIndex(i);
                    else openCarouselLightbox();
                  }}
                >
                  {slide.isPlaceholder ? (
                    <PhotoPlaceholder
                      label={slide.vehicle.name}
                      type={slide.vehicle.type}
                      variant="carousel"
                    />
                  ) : (
                    <div className="emp-card__media">
                      <img
                        src={imgSrc}
                        alt={`${slide.photo.label} — Photo ${slide.photo.slot}`}
                        draggable={false}
                        loading={isVisibleSlot ? "eager" : "lazy"}
                        decoding="async"
                        onLoad={(e) => recordNaturalRatio(slide.photo.url, e.currentTarget)}
                        onError={() => markFleetUrlBroken(slide.photo.url)}
                      />
                    </div>
                  )}
                </button>

                {isActive && !slide.isPlaceholder && (
                  <button
                    type="button"
                    className="ef-card-fs-btn"
                    aria-label="Open fullscreen photo viewer"
                    title="View fullscreen"
                    onClick={(e) => {
                      e.stopPropagation();
                      openCarouselLightbox();
                    }}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                      <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                      <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
                      <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                    </svg>
                  </button>
                )}

                {!slide.isPlaceholder && isVisibleSlot && (
                  <div className="emp-card__reflection" aria-hidden="true">
                    <img src={imgSrc} alt="" draggable={false} loading="lazy" decoding="async" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Vehicle name displayed cleanly below the coverflow stage */}
        <div className="ef-coverflow-caption" aria-live="polite">
          <span className="ef-coverflow-caption__name">{activeCarouselLabel}</span>
          {activeCarouselSlotLabel && (
            <span className="ef-coverflow-caption__meta">{activeCarouselSlotLabel}</span>
          )}
        </div>

        {carouselControls}

        <button
          type="button"
          disabled={!carouselHasDownloadablePhotos}
          aria-disabled={!carouselHasDownloadablePhotos}
          className={`emp-save ef-coverflow-download${!carouselHasDownloadablePhotos ? " ef-download-disabled" : ""}`}
          title={
            carouselHasDownloadablePhotos
              ? "Download photo"
              : "Photo downloads available once originals are uploaded"
          }
          onClick={() => {
            if (!carouselHasDownloadablePhotos) return;
            openDownloadPicker(
              { kind: "carousel" },
              activeCarouselPhoto ? [activeCarouselPhoto.key] : undefined,
            );
          }}
        >
          <svg
            className="ef-gold-dl-icon"
            viewBox="0 0 24 24"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3v12" />
            <path d="M7 10l5 5 5-5" />
            <path d="M4 20h16" />
          </svg>
          <span>Download Photo</span>
        </button>

        {/* MODULE 3 (Fullscreen) & MODULE 4 (Download Modal) */}
        <dialog
          ref={dialog}
          className={mode === "download" ? "ef-dl-dialog" : "ef-lb-dialog"}
          aria-label={mode === "download" ? "Download Photos" : "Fullscreen Photo Viewer"}
          onClose={handleCloseDialog}
          onClick={(e) => {
            if (e.target === dialog.current) {
              dialog.current?.close();
            }
          }}
        >
          {mode === "view" && (
            <div className="ef-lb">
              <div className="ef-lb__topbar">
                <div className="ef-lb__meta">
                  <span className="ef-lb__title">
                    {activeDialogPhoto
                      ? activeDialogPhoto.label
                      : scopedVehicle?.name ?? "Our Fleet"}
                  </span>
                  <span className="ef-lb__counter">
                    {dialogCount > 0
                      ? `${formatCounter(safeDialogIndex + 1, dialogCount)}${activeDialogPhoto ? ` · Photo ${String(activeDialogPhoto.slot).padStart(2, "0")}` : ""}`
                      : "Photo Coming Soon"}
                  </span>
                </div>

                <div className="ef-lb__actions">
                  {activeDialogPhoto && (
                    <button
                      type="button"
                      className="ef-lb__tool"
                      onClick={() =>
                        openDownloadPicker(
                          dialogScope ?? { kind: "carousel" },
                          [activeDialogPhoto.key],
                        )
                      }
                      aria-label="Download current photo"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        width="17"
                        height="17"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M12 3v12" />
                        <path d="M7 10l5 5 5-5" />
                        <path d="M4 20h16" />
                      </svg>
                      <span>Download</span>
                    </button>
                  )}

                  {canUseNativeFs && (
                    <button
                      type="button"
                      className="ef-lb__icon-btn"
                      onClick={() => void toggleNativeFullscreen()}
                      aria-label={isNativeFs ? "Exit browser fullscreen" : "Enter browser fullscreen"}
                      title={isNativeFs ? "Exit fullscreen" : "Browser fullscreen"}
                    >
                      {isNativeFs ? (
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M9 3v4a2 2 0 0 1-2 2H3" />
                          <path d="M15 3v4a2 2 0 0 0 2 2h4" />
                          <path d="M9 21v-4a2 2 0 0 0-2-2H3" />
                          <path d="M15 21v-4a2 2 0 0 1 2-2h4" />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                          <path d="M8 3H5a2 2 0 0 0-2 2v3" />
                          <path d="M16 3h3a2 2 0 0 1 2 2v3" />
                          <path d="M8 21H5a2 2 0 0 1-2-2v-3" />
                          <path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                        </svg>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    className="ef-lb__icon-btn ef-lb__close"
                    aria-label="Close fullscreen viewer"
                    onClick={() => dialog.current?.close()}
                  >
                    ×
                  </button>
                </div>
              </div>

              <div
                className="ef-lb__stage"
                {...dialogGestures}
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    dialog.current?.close();
                  }
                }}
              >
                {activeDialogPhoto && dialogCount > 1 && (
                  <button
                    type="button"
                    className="ef-lb__nav ef-lb__nav--prev"
                    aria-label="Previous photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveDialog(-1);
                    }}
                  >
                    ←
                  </button>
                )}

                {activeDialogPhoto ? (
                  <img
                    className="ef-lb__img"
                    src={activeDialogPhoto.url}
                    alt={`${activeDialogPhoto.label} — Photo ${activeDialogPhoto.slot}`}
                    draggable={false}
                    onError={() => markFleetUrlBroken(activeDialogPhoto.url)}
                  />
                ) : (
                  <PhotoPlaceholder
                    label={scopedVehicle?.name ?? "Our Fleet"}
                    type={scopedVehicle?.type ?? 0}
                    variant="dialog"
                  />
                )}

                {activeDialogPhoto && dialogCount > 1 && (
                  <button
                    type="button"
                    className="ef-lb__nav ef-lb__nav--next"
                    aria-label="Next photo"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveDialog(1);
                    }}
                  >
                    →
                  </button>
                )}
              </div>

              <div className="ef-lb__footer">
                {scopedVehicle && (dialogPhotos.length > 1 || discoveringVehiclePhotos) && (
                  <button
                    type="button"
                    className="emp-save ef-lb__gallery-btn"
                    onClick={() =>
                      openDownloadPicker(
                        { kind: "vehicle", vehicleId: scopedVehicle.id },
                        dialogPhotos.map((p) => p.key),
                        true,
                      )
                    }
                  >
                    {discoveringVehiclePhotos
                      ? `Checking Vehicle Gallery (${dialogPhotos.length})…`
                      : `Download Vehicle Gallery (${dialogPhotos.length})`}
                  </button>
                )}
              </div>
            </div>
          )}

          {mode === "download" && dialogPhotos.length > 0 && (
            <div className="ef-dl" role="document">
              <div className="ef-dl__header">
                <div className="ef-dl__title-wrap">
                  <h2>Download Photos</h2>
                  <p className="ef-dl__subtitle">
                    {scopedVehicle
                      ? `${scopedVehicle.name} · Select one or more photographs`
                      : "Select one or more photographs. Multiple selections download as a ZIP."}
                    {discoveringVehiclePhotos ? " Scanning gallery…" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  className="ef-dl__close"
                  aria-label="Close download modal"
                  onClick={() => dialog.current?.close()}
                >
                  ×
                </button>
              </div>

              <div className="ef-dl__toolbar">
                <span className="ef-dl__count">
                  <strong>{chosenKeys.length}</strong> of {dialogPhotos.length} selected
                </span>
                <div className="ef-dl__bulk">
                  <button
                    type="button"
                    onClick={() => setChosenKeys(dialogPhotos.map((p) => p.key))}
                  >
                    Select All
                  </button>
                  <button type="button" onClick={() => setChosenKeys([])}>
                    Clear Selection
                  </button>
                </div>
              </div>

              <div className="ef-dl__scroll">
                <div className="ef-dl__grid">
                  {dialogPhotos.map((p) => {
                    const selected = chosenKeys.includes(p.key);
                    const hasFailed = downloadNotice?.failedItems.some((f) => f.key === p.key);

                    return (
                      <button
                        type="button"
                        key={p.key}
                        className={`ef-dl-card${selected ? " ef-dl-card--selected" : ""}${hasFailed ? " ef-dl-card--failed" : ""}`}
                        aria-pressed={selected}
                        onClick={() => togglePhotoSelection(p.key)}
                      >
                        <div className="ef-dl-card__thumb">
                          <img
                            src={p.url}
                            alt={`${p.label} — Photo ${p.slot}`}
                            loading="lazy"
                            decoding="async"
                            draggable={false}
                            onError={() => markFleetUrlBroken(p.url)}
                          />
                          <span
                            className={`ef-dl-card__check${selected ? " ef-dl-card__check--on" : ""}`}
                            aria-hidden="true"
                          >
                            {selected && (
                              <svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 8.5l3.2 3.2L13 4.8" />
                              </svg>
                            )}
                          </span>
                        </div>
                        <div className="ef-dl-card__info">
                          <span className="ef-dl-card__name">{p.label}</span>
                          <span className="ef-dl-card__slot">
                            Photo {String(p.slot).padStart(2, "0")}
                            {hasFailed ? " · Unavailable" : ""}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ef-dl__footer">
                {downloadNotice && (
                  <div
                    className={`ef-dl-notice ef-dl-notice--${downloadNotice.tone}`}
                    role={downloadNotice.tone === "success" ? "status" : "alert"}
                  >
                    <div className="ef-dl-notice__body">
                      <strong>{downloadNotice.title}</strong>
                      <p>{downloadNotice.message}</p>
                      {downloadNotice.failedItems.length > 0 && (
                        <ul className="ef-dl-notice__list">
                          {downloadNotice.failedItems.map((f) => (
                            <li key={f.key}>
                              {f.label} · Photo {String(f.slot).padStart(2, "0")}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    {downloadNotice.tone !== "success" && (
                      <button
                        type="button"
                        className="ef-dl-notice__retry"
                        disabled={busy || !chosenKeys.length}
                        onClick={() => void runDownload()}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}

                <div className="ef-dl__bottom-row">
                  <fieldset className="ef-dl__quality">
                    <legend className="ef-sr-only">Download quality</legend>
                    <label className={`ef-dl-radio${!compact ? " ef-dl-radio--active" : ""}`}>
                      <input
                        type="radio"
                        name="emp-dl-quality"
                        checked={!compact}
                        onChange={() => setCompact(false)}
                      />
                      <span className="ef-dl-radio__dot" aria-hidden="true" />
                      <span className="ef-dl-radio__text">
                        <strong>HD Original</strong>
                        <small>Full resolution</small>
                      </span>
                    </label>
                    <label className={`ef-dl-radio${compact ? " ef-dl-radio--active" : ""}`}>
                      <input
                        type="radio"
                        name="emp-dl-quality"
                        checked={compact}
                        onChange={() => setCompact(true)}
                      />
                      <span className="ef-dl-radio__dot" aria-hidden="true" />
                      <span className="ef-dl-radio__text">
                        <strong>WhatsApp Compact</strong>
                        <small>1280px optimized</small>
                      </span>
                    </label>
                  </fieldset>

                  <div className="ef-dl__submit-wrap">
                    <button
                      type="button"
                      disabled={!chosenKeys.length || busy}
                      className="emp-save ef-dl__submit"
                      onClick={() => void runDownload()}
                    >
                      {busy
                        ? exportProgress
                          ? `Preparing ${exportProgress.current} / ${exportProgress.total}…`
                          : "Preparing…"
                        : `Download (${chosenKeys.length})`}
                    </button>
                  </div>
                </div>

                <p className="ef-dl__branding-note">
                  Exports include Enchanting Madhya Pradesh watermark, logo and branded footer strip.
                </p>
              </div>
            </div>
          )}
        </dialog>
      </div>

      <div className="ef-end">
        <div className="emp-mark ef-end__ornament" aria-hidden="true">
          ──── ❀ ────
        </div>
        <Link to="/create-query">Create Query</Link>
        <p>
          Share your travel requirements with us.
          <br />
          Our team will get in touch promptly.
        </p>
      </div>
    </div>
  );
}
