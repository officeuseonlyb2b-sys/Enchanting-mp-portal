import { useEffect, useRef } from "react";
import { hotelMedia } from "../../data/hotelMediaV2";

type Candidate = { ratio: number; run: (active: boolean) => void };
const visible = new Set<Candidate>();
const failed = new Set<string>(); // reset on reload
function choose() {
  let best: Candidate | undefined;
  for (const item of visible) {
    if (item.ratio >= 0.25 && (!best || best.ratio < item.ratio)) best = item;
  }
  for (const item of visible) item.run(item === best);
}

// Mount once after the active image, inside the existing positioned frame.
export function HotelLoop({ id, className }: { id: string; className: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const url = hotelMedia(id).videoUrl;
  useEffect(() => {
    const v = ref.current;
    if (!v || failed.has(url) || !window.IntersectionObserver) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const net = (navigator as Navigator & {connection?: EventTarget & {saveData?: boolean}}).connection;
    let ratio = 0, active = false, disposed = false, generation = 0;
    let timer: number | undefined;
    function stop() {
      active = false;
      generation++;
      window.clearTimeout(timer);
      v!.onplaying = v!.onerror = v!.onwaiting = null;
      v!.style.opacity = "0";
      if (v!.hasAttribute("src")) {
        v!.pause();
        v!.removeAttribute("src");
        v!.load();
      }
    }
    const item: Candidate = {ratio: 0, run(next) {
      if (next === active) return;
      if (!next) return stop();
      active = true;
      const token = ++generation;
      timer = window.setTimeout(() => {
        if (token !== generation || disposed) return;
        function fallback() {
          if (token !== generation || disposed) return;
          failed.add(url);
          item.ratio = 0;
          choose();
        }
        v.onerror = fallback;
        v.onplaying = () => { if (token === generation) v.style.opacity = "1"; };
        v.onwaiting = () => { v.style.opacity = "0"; };
        v.muted = true;
        v.src = url;
        v.play().catch(fallback);
      }, 350);
    }};
    function update() {
      if (disposed) return;
      item.ratio = document.hidden || motion.matches || net?.saveData || failed.has(url) ? 0 : ratio;
      choose();
    }
    visible.add(item);
    const observer = new IntersectionObserver(entries => {
      ratio = entries[entries.length - 1].intersectionRatio;
      update();
    }, { threshold: [0, .25, .5, .75, 1] });
    observer.observe(v);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener?.("change", update);
    net?.addEventListener?.("change", update);
    return () => {
      disposed = true;
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener?.("change", update);
      net?.removeEventListener?.("change", update);
      visible.delete(item);
      stop();
      choose();
    };
  }, [url]);
  return <video key={id} ref={ref} className={className} muted playsInline loop
    preload="none" aria-hidden="true" tabIndex={-1} disablePictureInPicture
    style={{opacity: 0, pointerEvents: "none"}} />;
}
