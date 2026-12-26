import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  resolveMemoryGalleryConfig,
  type GalleryThemeConfig,
  type MemoryGalleryOverrides,
} from "../galleryThemeConfig";
import type { GalleryOverrides } from "../config/galleryConfig";
import type { GalleryContent } from "../data/galleryContent";
import "./MemoryEnvelope.css";

type Props = {
  content: GalleryContent;
  themeConfig?: GalleryThemeConfig;
  themeLabel?: string;
  settings?: GalleryOverrides & { memory?: MemoryGalleryOverrides };
};

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const OPEN = 2.45;

export default function MemoryEnvelope(props: Props) {
  return props.content.photos.length ? <Collection key={props.content.id} {...props} /> : null;
}

function Collection({ content, themeConfig, themeLabel, settings }: Props) {
  const cfg = useMemo(
    () =>
      resolveMemoryGalleryConfig({
        themeConfig,
        themeLabel,
        destinationId: content.id,
        settings,
      }),
    [themeConfig, themeLabel, content.id, settings],
  );

  const { envelope, photoLayout, animations, section, colors } = cfg;
  const pageLimit = Math.max(1, photoLayout.photosPerPage);
  const { photos } = content;
  const name =
    content.heading.match(/^Discover (.+?), One Memory/i)?.[1] ??
    content.id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDialogElement>(null);
  const viewer = useRef<HTMLDialogElement>(null);
  const [load, setLoad] = useState(0);
  const [page, setPage] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const items = photos.slice(page * pageLimit, page * pageLimit + pageLimit);
  const current = index === null ? null : photos[index];
  const start = useRef(0);
  const step = (by: number) =>
    setIndex((i) => (i === null ? null : (i + by + photos.length) % photos.length));

  const style = useMemo(
    () =>
      ({
        "--em-bg": colors.galleryBg,
        "--em-ink": colors.galleryTextColor,
        "--em-gold": colors.galleryAccentColor,
        "--em-subtitle-color": colors.subtitleColor,
        "--em-face": colors.envelopeFrontColor,
        "--em-flap": colors.envelopeFlapColor,
        "--em-lining": colors.envelopeLiningColor,
        "--em-env-body": colors.envelopeBodyColor,
        "--em-env-back": colors.envelopeBackColor,
        "--em-env-left": colors.envelopeLeftColor,
        "--em-env-right": colors.envelopeRightColor,
        "--em-dark": colors.galleryFullscreenBg,
        "--em-viewer-bg": colors.viewerBg,
        "--em-glow": colors.galleryGlowOpacity,
        "--em-nav-bg": colors.navButtonBg,
        "--em-nav-border": colors.navButtonBorder,
        "--em-nav-color": colors.navButtonColor,

        "--em-aspect": String(envelope.aspectRatio),
        "--em-env-radius": `${envelope.borderRadiusPx}px`,
        "--em-env-shadow": envelope.shadowCss,
        "--em-seal-size": `${envelope.sealSizePct}%`,
        "--em-seal-left": `${envelope.sealLeftPct}%`,
        "--em-seal-top": `${envelope.sealTopPct}%`,
        "--em-seal-pad": envelope.sealRimPaddingCss,
        "--em-seal-rim": envelope.sealRimBackground,
        "--em-seal-shadow": envelope.sealShadowCss,
        "--em-seal-inner-bg": envelope.sealInnerBg,
        "--em-seal-inner-border-w": `${envelope.sealInnerBorderWidthPx}px`,
        "--em-seal-inner-border": envelope.sealInnerBorderColor,
        "--em-seal-logo-pad": `${envelope.sealLogoPaddingPct}%`,

        "--em-card-bg": photoLayout.cardBackgroundColor,
        "--em-card-border-w": photoLayout.borderWidthCss,
        "--em-card-radius": photoLayout.borderRadiusCss,
        "--em-card-shadow": photoLayout.shadowCss,
        "--em-card-zoom": String(photoLayout.hoverZoom),
        "--em-viewer-max-w": photoLayout.viewerMaxWidthCss,
        "--em-viewer-max-h": photoLayout.viewerMaxHeightCss,
        "--em-viewer-mobile-max-w": photoLayout.viewerMobileMaxWidthCss,
        "--em-viewer-mobile-max-h": photoLayout.viewerMobileMaxHeightCss,
        "--em-viewer-img-border": `${photoLayout.viewerBorderWidthPx}px`,
        "--em-viewer-img-color": photoLayout.viewerBorderColor,
        "--em-viewer-img-radius": `${photoLayout.viewerBorderRadiusPx}px`,
        "--em-viewer-focus-ms": `${animations.viewerTransitionDurationMs}ms`,
        "--em-easing": animations.easingCss,

        "--em-font-display": section.headingFont,
        "--em-font-ui": section.uiFont,
        "--em-heading-size": section.headingSizeDesktopCss,
        "--em-heading-tablet-size": section.headingSizeTabletCss,
        "--em-heading-mobile-size": section.headingSizeMobileCss,
        "--em-subtitle-size": section.subtitleSizeCss,
        "--em-ui-label-size": section.instructionTextSizeCss,
        "--em-ui-label-mobile-size": section.instructionMobileSizeCss,
        "--em-count-size": `${section.photoCountSizeCqw}cqw`,
        "--em-stage-height": section.sectionHeightCss,
        "--em-nav-clearance": `${section.stickyNavbarClearancePx}px`,
        "--em-stage-min-height": `${section.sectionMinHeightPx + section.stickyNavbarClearancePx}px`,
        "--em-title-top": section.titleTopDesktopCss,
        "--em-title-top-mobile": section.titleTopMobileCss,
        "--em-hint-bottom": section.hintBottomCss,
      }) as CSSProperties,
    [colors, envelope, photoLayout, animations, section],
  );

  useLayoutEffect(() => {
    const host = stage.current!,
      box = scene.current!,
      light = viewer.current!;
    const get = (s: string) => box.querySelector<HTMLElement>(".em-" + s)!;
    const env = get("env"),
      flap = get("flap"),
      seal = get("seal"),
      hit = get("hit"),
      title = get("title"),
      hint = get("hint"),
      pager = get("pager");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let goal = 0,
      phase = 0,
      frame = 0,
      modal = false,
      returnY = 0,
      oldOverflow = "";
    let w = 0,
      h = 0,
      width = 0,
      endScale = 1;
    let slots: { el: HTMLButtonElement; x: number; y: number; scale: number }[] = [];

    const openMs = Math.max(80, animations.openDurationMs);
    const closeMs = Math.max(80, animations.closeDurationMs);
    const hoverOpenMs = Math.max(50, animations.hoverPreviewDurationMs);
    const hoverCloseMs = Math.max(50, animations.hoverCloseDurationMs);
    const flapPhaseSpan = Math.max(0.12, Math.min(0.95, animations.flapOpenDurationMs / Math.max(1, hoverOpenMs)));
    const phaseSpreadWindow = OPEN - 1;
    const openSegmentMs = (openMs * phaseSpreadWindow) / OPEN;
    const rawSpreadTotalMs =
      Math.max(0, pageLimit - 1) * Math.max(0, animations.photoStaggerDelayMs) +
      Math.max(1, animations.photoSpreadDurationMs);
    const spreadNormalizerMs = Math.max(openSegmentMs, rawSpreadTotalMs);
    const spreadSpan = Math.max(0.15, (animations.photoSpreadDurationMs / Math.max(1, spreadNormalizerMs)) * phaseSpreadWindow);
    const staggerStep =
      pageLimit > 1
        ? Math.max(0, (animations.photoStaggerDelayMs / Math.max(1, spreadNormalizerMs)) * phaseSpreadWindow)
        : 0;

    const unlock = () => {
      if (!modal) return;
      modal = false;
      document.documentElement.style.overflow = oldOverflow;
      box.close();
    };

    function draw(t: number) {
      phase = t;
      const f = smooth((t - 0.06) / flapPhaseSpan),
        peek = smooth((t - 0.35) / 0.65),
        open = smooth((t - 1) / 0.76);
      const scale = mix(envelope.closedScale, endScale, open);
      const y =
        mix(envelope.verticalOffsetRatioClosed * h + returnY, envelope.verticalOffsetRatioExpanded * h, open) +
        peek * (1 - open) * envelope.peekVerticalShiftRatio * h;
      env.style.transform = `translate(-50%,-50%) translateY(${y}px) scale(${scale})`;
      seal.style.opacity = String(1 - smooth(t / 0.24));
      seal.style.transform = `scale(${1 - 0.45 * smooth(t / 0.24)})`;
      flap.style.transform = `rotateX(${f * 179.9}deg)`;
      flap.style.zIndex = f > 0.5 ? "1" : "20";
      title.style.opacity = String(1 - smooth((t - 1) / 0.39));
      title.style.transform = `translateY(${returnY * (1 - open) - 25 * open}px)`;
      hint.style.opacity = String(1 - smooth((t - 1) / 0.28));
      hint.style.transform = `translateY(${returnY * (1 - open)}px)`;
      pager.hidden = t < OPEN || photos.length <= pageLimit;
      const rotations = photoLayout.photoRotationsDeg;
      slots.forEach(({ el, x, y: cardY, scale: initial }, i) => {
        const k = clamp((t - 1 - i * staggerStep) / spreadSpan);
        const e = 1 - (1 - k) ** 3 * (1 + 3 * k);
        const side = slots.length === 1 ? 0 : slots.length === 2 ? i - 0.5 : i - 1;
        const x0 = i < photoLayout.hoverPreviewCount ? side * width * photoLayout.peekSpreadXRatio * peek : 0;
        const y0 =
          i < photoLayout.hoverPreviewCount
            ? mix(-0.045 * width, (-photoLayout.peekLiftYRatio + 0.078 * Math.abs(side)) * width, peek)
            : -0.05 * width;
        const dx = mix(x0, x / scale, e),
          dy = mix(y0, cardY / scale, e) - Math.sin(k * Math.PI) * width * animations.photoArcTravelRatio;
        const targetRot = rotations[i % rotations.length] ?? 0;
        const rotation = mix(i < photoLayout.hoverPreviewCount ? side * photoLayout.peekTiltDeg * peek : 0, targetRot, e);
        el.style.transform = `translate(-50%,-50%) translate3d(${dx}px,${dy}px,0) rotate(${rotation}deg) scale(${mix(initial, 1 / scale, e)})`;
        el.style.opacity = String(i < photoLayout.hoverPreviewCount ? smooth((t - 0.31) / 0.21) : smooth(k / 0.28));
        el.style.zIndex = String(k > 0.16 ? 32 + i : i === 1 ? 14 : 12 - i);
        el.disabled = t < OPEN;
      });
    }

    function measure() {
      w = box.clientWidth;
      h = box.clientHeight;
      if (!w || !h) return;

      const targetWidth =
        w <= 650
          ? envelope.mobileWidthPx
          : w <= 1024
            ? envelope.tabletWidthPx
            : envelope.desktopWidthPx;
      const maxSafeWidth = Math.min(
        envelope.maxViewportWidthRatio * w,
        envelope.maxViewportHeightRatio * h * envelope.aspectRatio,
      );
      width = Math.max(envelope.minWidthPx, Math.min(targetWidth, maxSafeWidth));
      env.style.width = `${width}px`;

      const portrait = w / h < 0.95,
        wide = w / h > 1.85;
      const cols = portrait ? 3 : wide ? 5 : 4,
        rows = 8 - cols;
      const cellW = w / cols,
        cellH = h / rows;

      endScale =
        Math.min(
          envelope.expandedMaxScale,
          ((cols - 2) * cellW * 0.93) / width,
          ((rows - 2) * cellH * 0.86) / width,
        ) * envelope.expandedScaleFactor;

      const grid: number[][] = [];
      for (let gx = 0; gx < cols; gx++) grid.push([gx, 0]);
      for (let gy = 1; gy < rows - 1; gy++) grid.push([cols - 1, gy]);
      for (let gx = cols - 1; gx >= 0; gx--) grid.push([gx, rows - 1]);
      for (let gy = rows - 2; gy > 0; gy--) grid.push([0, gy]);

      const buttons = Array.from(box.querySelectorAll<HTMLButtonElement>(".em-card"));
      slots = buttons.map((el, i) => {
        const [col, baseRow] = grid[Math.floor((i * pageLimit) / buttons.length)];
        const row =
          buttons.length === 11 && col === 0 && baseRow > 0 && baseRow < rows - 1
            ? ((baseRow - 1) * (rows - 1)) / (rows - 2)
            : baseRow;
        const image = el.querySelector("img");
        const ratio =
          image?.naturalWidth && image.naturalHeight
            ? image.naturalWidth / image.naturalHeight
            : photoLayout.aspectProportions[
                (el.dataset.shape as keyof typeof photoLayout.aspectProportions) ?? "landscape"
              ] ?? 1.25;
        const baseA = Math.min(
          cellW * photoLayout.cellWidthFill,
          cellH * photoLayout.cellHeightFill * ratio,
          width * photoLayout.maxWidthToEnvelopeRatio,
        );
        const a = baseA * photoLayout.expandedPhotoScale;
        el.style.width = `${a}px`;
        el.style.height = `${a / ratio}px`;
        const peekRatio = i === 1 ? photoLayout.peekCenterWidthRatio : photoLayout.peekSideWidthRatio;
        return {
          el,
          x: (col + 0.5) * cellW - w / 2,
          y: (row + 0.5) * cellH - h * photoLayout.spreadCenterYRatio,
          scale: (width * peekRatio) / a,
        };
      });
      draw(phase);
    }

    function go(to: number) {
      if (goal === to) return;
      if (to === OPEN && !modal) {
        const rect = host.getBoundingClientRect();
        oldOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = "hidden";
        box.removeAttribute("open");
        box.showModal();
        modal = true;
        returnY = rect.top + rect.height / 2 - box.clientHeight / 2;
        measure();
        setLoad(pageLimit);
      }
      goal = to;
      cancelAnimationFrame(frame);
      const from = phase,
        time = performance.now();
      const span = Math.abs(to - from);
      const durationMs =
        to > from
          ? from < 1 && to <= 1
            ? hoverOpenMs * span
            : (openMs / OPEN) * span
          : from <= 1 && to === 0
            ? hoverCloseMs * span
            : (closeMs / OPEN) * span;

      hit.setAttribute("aria-expanded", String(to === OPEN));
      hit.setAttribute("aria-label", `${to === OPEN ? "Close " : "Open "}${name} gallery`);
      hint.textContent =
        to === 1
          ? "Open the collection"
          : matchMedia("(hover:none)").matches
            ? "Tap to peek inside"
            : "Hover to peek · Click to open";

      function tick(now: number) {
        const progress = span === 0 ? 1 : Math.min(1, Math.max(0, now - time) / Math.max(1, durationMs));
        if ((animations.respectReducedMotion && reduced.matches) || progress >= 1) {
          if (to === 0 && modal) {
            unlock();
            returnY = 0;
            box.setAttribute("open", "");
            setPage(0);
            measure();
            hit.focus({ preventScroll: true });
          }
          draw(to);
          return;
        }
        draw(from + (to - from) * progress);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
    }

    const enter = (e: PointerEvent) => {
      setLoad((x) => Math.max(photoLayout.hoverPreviewCount, x));
      if (matchMedia("(hover:hover)").matches && e.pointerType === "mouse" && !modal && goal === 0) go(1);
    };
    const leave = (e: PointerEvent) => {
      if (matchMedia("(hover:hover)").matches && e.pointerType === "mouse" && !modal && goal === 1) go(0);
    };
    const click = (e: MouseEvent) => {
      const el = e.target as Element;
      if (el.closest(".em-card,.em-pager")) return;
      if (modal) {
        go(0);
        return;
      }
      if (el.closest(".em-hit")) {
        if (e.detail && matchMedia("(hover:none)").matches && goal === 0) {
          setLoad((x) => Math.max(x, photoLayout.hoverPreviewCount));
          go(1);
        } else {
          go(OPEN);
        }
      } else if (goal === 1) {
        go(0);
      }
    };
    const cancel = (e: Event) => {
      e.preventDefault();
      go(0);
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !light.open && goal === 1) go(0);
    };

    box.setAttribute("open", "");
    measure();
    if (matchMedia("(hover:none)").matches) hint.textContent = "Tap to peek inside";

    const observe = new ResizeObserver(measure);
    observe.observe(box);

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setLoad((x) => Math.max(photoLayout.hoverPreviewCount, x));
          io.disconnect();
        }
      },
      { rootMargin: "350px 0px" },
    );
    io.observe(host);

    hit.addEventListener("pointerenter", enter);
    hit.addEventListener("pointerleave", leave);
    box.addEventListener("click", click);
    box.addEventListener("cancel", cancel);
    box.addEventListener("keydown", key);
    box.addEventListener("load", measure, true);

    const changes = new MutationObserver(measure);
    changes.observe(env, { childList: true });

    return () => {
      cancelAnimationFrame(frame);
      observe.disconnect();
      io.disconnect();
      changes.disconnect();
      box.removeEventListener("load", measure, true);
      box.removeEventListener("keydown", key);
      hit.removeEventListener("pointerenter", enter);
      hit.removeEventListener("pointerleave", leave);
      box.removeEventListener("click", click);
      box.removeEventListener("cancel", cancel);
      light.close();
      unlock();
      box.close();
    };
  }, [name, photos.length, pageLimit, envelope, photoLayout, animations, section.stickyNavbarClearancePx]);

  return (
    <div
      className="em-stage"
      style={style}
      ref={stage}
      data-reduced-motion={animations.respectReducedMotion ? "true" : "false"}
    >
      <dialog className="em-scene" ref={scene} aria-label={`${name} gallery`}>
        <div className="em-title">
          <span>{content.eyebrow}</span>
          <h2>{content.heading}</h2>
          <i>{content.tagline}</i>
        </div>
        <div className="em-env">
          <div className="em-back em-layer" />
          <div className="em-flap em-layer">
            <div className="em-face" />
            <div className="em-face em-inside" />
          </div>
          <div className="em-pocket em-layer">
            <div className="em-left em-layer" />
            <div className="em-right em-layer" />
            <div className="em-bottom em-layer" />
            <div
              className="em-name"
              style={{ fontSize: `${Math.min(section.envelopeNameMaxCqw, 136 / name.length)}cqw` }}
            >
              {name}
            </div>
            <div className="em-count">
              {photos.length} {photos.length === 1 ? "Memory" : "Memories"}
            </div>
          </div>
          <div className="em-seal">
            {load > 0 && <img alt="Enchanting Madhya Pradesh" src="/images/branding/emp-logo.webp" />}
          </div>
          <button type="button" className="em-hit" aria-label={`Open ${name} gallery`} aria-expanded="false" />
          {items.map((p, i) => (
            <button
              type="button"
              key={`${page}-${p.id}`}
              className="em-card"
              data-shape={p.aspect}
              aria-label={p.alt || p.title}
              onClick={() => {
                setIndex(page * pageLimit + i);
                viewer.current?.showModal();
              }}
            >
              {i < load && <img src={p.image} alt={p.alt} style={{ objectPosition: p.focal }} decoding="async" />}
            </button>
          ))}
        </div>
        <div className="em-hint">Hover to peek · Click to open</div>
        <div className="em-pager" hidden>
          <button
            type="button"
            aria-label="Earlier photos"
            onClick={() =>
              setPage((page + Math.ceil(photos.length / pageLimit) - 1) % Math.ceil(photos.length / pageLimit))
            }
          >
            ‹
          </button>
          {page + 1} / {Math.ceil(photos.length / pageLimit)}
          <button type="button" aria-label="More photos" onClick={() => setPage((page + 1) % Math.ceil(photos.length / pageLimit))}>
            ›
          </button>
        </div>
      </dialog>
      <dialog
        className="em-view"
        ref={viewer}
        aria-label={`${name} photo`}
        onClose={() => setIndex(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
      >
        <button type="button" className="em-x" aria-label="Close photo" onClick={() => viewer.current?.close()}>
          ×
        </button>
        {current && (
          <figure>
            <img
              key={current.image}
              src={current.image}
              alt={current.alt}
              onTouchStart={(e) => (start.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                const dx = e.changedTouches[0].clientX - start.current;
                if (Math.abs(dx) > 40) step(-Math.sign(dx));
              }}
            />
            <figcaption>
              {current.title} · {(index ?? 0) + 1} / {photos.length}
            </figcaption>
          </figure>
        )}
        {photos.length > 1 && (
          <>
            <button type="button" className="em-prev" aria-label="Previous" onClick={() => step(-1)}>
              ‹
            </button>
            <button type="button" className="em-next" aria-label="Next" onClick={() => step(1)}>
              ›
            </button>
          </>
        )}
      </dialog>
    </div>
  );
}
