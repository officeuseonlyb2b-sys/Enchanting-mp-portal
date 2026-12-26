import { useEffect, useRef } from "react";
import pilgrim from "./sadhu.webp";

type Props = { river: string; outline: string; paused: boolean };
const LAP = 48; // seconds, including both one-second turns
const CHANT_INTERVAL = 2.8;
const SVG = "http://www.w3.org/2000/svg";

// Measure the original SVG geometry once. The western tail extends past MP's clip.
// Attach temporary paths to the live owner SVG so Chromium's isPointInFill() evaluates rendered geometry.
function measure(river: string, outline: string, hostSvg: SVGSVGElement | null) {
  const line = document.createElementNS(SVG, "path");
  const land = document.createElementNS(SVG, "path");
  line.setAttribute("d", river);
  land.setAttribute("d", outline);
  land.setAttribute("fill", "#000");
  land.setAttribute("fill-opacity", "0");
  land.setAttribute("stroke", "none");
  land.setAttribute("pointer-events", "none");
  line.setAttribute("fill", "none");
  line.setAttribute("stroke", "none");
  line.setAttribute("pointer-events", "none");
  hostSvg?.append(line, land);
  try {
    const length = line.getTotalLength();
    if (!(length > 0)) return;
    const at = (s: number) => line.getPointAtLength(s);
    const inside = (s: number) => land.isPointInFill(at(s));
    let end = length;
    while (end > 0 && !inside(end)) end -= 0.5;
    if (end < 1) return;
    const samples = Array.from({ length: 513 }, (_, i) => at(end * i / 512));
    function point(f: number) {
      const k = Math.max(0, Math.min(1, f)) * 512;
      const i = Math.min(511, Math.floor(k));
      const a = samples[i], b = samples[i + 1];
      return { x: a.x + (b.x - a.x) * (k - i), y: a.y + (b.y - a.y) * (k - i) };
    }
    return (seconds: number, size: number) => {
      const t = ((seconds % LAP) + LAP) % LAP;
      const back = t >= LAP / 2;
      const local = t % (LAP / 2);
      const direction = back ? -1 : 1;
      const run = LAP / 2 - 1;
      const progress = Math.min(1, local / run);
      const f = back ? 1 - progress : progress;
      const p = point(f);
      const angle = Math.max(0, local - run) * Math.PI;
      const y = (point(f - .012).y + 2 * p.y + point(f + .012).y) / 4;
      return {
        x: p.x - direction * size * .42 * Math.sin(angle),
        y: y + size * (.48 + direction * .75 * Math.cos(angle)),
        face: angle < Math.PI / 2 ? direction : -direction,
      };
    };
  } finally {
    line.remove();
    land.remove();
  }
}

export default function NarmadaParikrama({ river, outline, paused }: Props) {
  const root = useRef<SVGGElement>(null);
  const walker = useRef<SVGGElement>(null);
  const sprite = useRef<SVGImageElement>(null);
  const bubble = useRef<SVGGElement>(null);
  const trail = useRef<SVGGElement>(null);
  const elapsed = useRef(0);

  useEffect(() => {
    const layer = root.current;
    const actor = walker.current;
    const sheet = sprite.current;
    const message = bubble.current;
    const prints = trail.current;
    if (!layer || !actor || !sheet || !message || !prints) return;

    const ownerSvg = layer.ownerSVGElement;
    const observeTarget: Element = ownerSvg ?? layer;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const small = window.matchMedia("(max-width: 768px)");
    let isSmallScreen = small.matches;
    let locate: ((seconds: number, size: number) => { x: number; y: number; face: number }) | undefined;
    let approached = typeof IntersectionObserver === "undefined";
    let visible = approached;
    let frame = 0;
    let last: number | undefined;
    let disposed = false;

    function ensureMeasured() {
      if (locate || disposed) return locate;
      try {
        locate = measure(river, outline, ownerSvg);
      } catch {
        // Unsupported SVG geometry must never prevent the map from rendering.
        return undefined;
      }
      return locate;
    }

    function paint(t: number) {
      if (!locate) return;
      const size = isSmallScreen ? 48 : 37;
      const p = locate(t, size);
      const index = Math.floor(t * 24) % 24;
      actor!.setAttribute("transform", `translate(${p.x} ${p.y}) scale(${p.face * size} ${size})`);
      sheet!.setAttribute("x", String(-(index % 6)));
      sheet!.setAttribute("y", String(-Math.floor(index / 6)));
      const phase = (t + .55) % CHANT_INTERVAL;
      const alpha = Math.max(0, Math.min(1, phase / .22, (1.86 - phase) / .56));
      message!.setAttribute("opacity", String(alpha));
      if (alpha > 0) {
        const rise = 44 + 16 * (1 - Math.exp(-phase * 4)) + phase * 8;
        const scale = size / 52 * (.86 + .14 * Math.min(1, phase / .23));
        message!.setAttribute("transform", `translate(${p.x - p.face * size / 4} ${p.y - rise * size / 52}) scale(${scale})`);
      }
      for (let i = 0; i < 4; i++) {
        const step = Math.floor(t * 2) - i;
        const foot = locate(step / 2 - .23, size);
        const mark = prints!.children[i];
        const side = step % 2 ? 1 : -1;
        mark.setAttribute("transform", `translate(${foot.x} ${foot.y + side * 1.4}) scale(${foot.face} 1) rotate(${side * 9})`);
        mark.setAttribute("opacity", String(.82 * (1 - (t * 2 - step) / 4)));
      }
      layer!.setAttribute("visibility", "visible");
    }

    function tick(now: number) {
      if (last !== undefined) elapsed.current = (elapsed.current + Math.min(100, now - last) / 1000) % LAP;
      last = now;
      paint(elapsed.current);
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      last = undefined;
      if (reduced.matches) {
        layer!.setAttribute("visibility", "hidden");
        return;
      }
      if (document.hidden || !visible) return;
      if (!ensureMeasured()) return;
      paint(elapsed.current);
      if (!paused) frame = requestAnimationFrame(tick);
    }
    const onSmallChange = () => {
      isSmallScreen = small.matches;
      sync();
    };
    const approachObserver = approached
      ? null
      : new IntersectionObserver(
          ([entry]) => {
            if (entry.isIntersecting) {
              approached = true;
              ensureMeasured();
              approachObserver?.disconnect();
            }
          },
          { rootMargin: "450px 0px" },
        );
    const observer = typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        });
    approachObserver?.observe(observeTarget);
    observer?.observe(observeTarget);
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    small.addEventListener("change", onSmallChange);
    sync();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      approachObserver?.disconnect();
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      small.removeEventListener("change", onSmallChange);
    };
  }, [river, outline, paused]);

  return (
    <g ref={root} aria-hidden="true" pointerEvents="none" visibility="hidden" data-emp-parikrama="">
      <g ref={trail} fill="#975929">
        {[0, 1, 2, 3].map(i => (
          <g key={i}><ellipse rx="2.35" ry="1.4" /><circle cx="3.6" r="1" /></g>
        ))}
      </g>
      <g ref={walker}>
        <ellipse cy="0" rx=".24" ry=".036" fill="#794710" opacity=".15" />
        <svg x="-.5" y="-.98" width="1" height="1" overflow="hidden" focusable="false">
          <image ref={sprite} width="6" height="4" href={pilgrim} />
        </svg>
      </g>
      <g ref={bubble}>
        <svg x="-63" y="-48" width="126" height="50" viewBox="0 0 504 200" overflow="visible">
          <rect x="20" y="22" width="464" height="150" rx="48" fill="#925413" />
          <path d="M249 151 L280 187 L311 151" fill="#925413" />
          <rect x="20" y="12" width="464" height="148" rx="48" fill="#fff1d2" stroke="#b17b2d" strokeWidth="4" />
          <rect x="32" y="24" width="440" height="124" rx="36" fill="none" stroke="#dbb67a" strokeWidth="2.5" />
          <path d="M252 144 L280 180 L308 144" fill="#fff1d2" stroke="#b17b2d" strokeWidth="4" />
          <text x="252" y="112" textAnchor="middle" fill="#78360d" fontSize="72" fontWeight="700"
            fontFamily="'Noto Sans Devanagari', 'Nirmala UI', Mangal, sans-serif">नर्मदे हर</text>
        </svg>
      </g>
    </g>
  );
}
