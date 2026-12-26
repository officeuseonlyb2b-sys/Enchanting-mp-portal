import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./LuxuryExperienceSection.css";
import "./royal/collection.css";
import "./royal/ivory/ivory.css";
import "./royal/sketch/sketch.css";
import ExperientialStays from "./ExperientialStays";
import PremiumPackages from "./PremiumPackages";

const LUXURY_ART_VARS = {
  "--emp-paper": "url('/images/luxury-art/paper.webp')",
  "--emp-loom": "url('/images/luxury-art/loom.webp')",
  "--emp-jharokha": "url('/images/luxury-art/jharokha.webp')",
  "--emp-lantern": "url('/images/luxury-art/lantern.webp')",
  "--emp-wilds": "url('/images/luxury-art/wilds.webp')",
  "--emp-journey": "url('/images/luxury-art/journey.webp')",
  "--emp-corner": "url('/images/luxury-art/corner.webp')",
} as CSSProperties;

export function LuxuryExperienceSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const [artReady, setArtReady] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (artReady) return;
    const node = sectionRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      setArtReady(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setArtReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: "900px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [artReady]);

  return (
    <section
      id="luxury"
      ref={sectionRef}
      className={artReady ? "lx-root lx-art-ready" : "lx-root"}
      style={artReady ? LUXURY_ART_VARS : undefined}
      aria-label="Curated luxury experiences"
    >
      <div className="lx-texture" aria-hidden="true" />
      <div className="lx-vignette" aria-hidden="true" />

      <div className="lx-content">
        <div className="lx-container">
          <div className="lx-intro">
            <span className="lx-eyebrow">Curated Luxury</span>
            <p className="lx-intro-statement">
              Exceptional stays and private journeys through Madhya Pradesh,
              shaped around heritage, wilderness, sacred landscapes and slow
              travel.
            </p>
          </div>
        </div>

        <ExperientialStays />

        <div className="lx-bridge">
          <div className="emp-river" aria-hidden="true"><i /><i /><i /></div>
          <span className="lx-bridge-line" aria-hidden="true" />
          <span className="lx-bridge-text">From Exceptional Stays to Private Journeys</span>
          <p className="lx-bridge-sub">The journey continues, beyond where you stay.</p>
        </div>

        <PremiumPackages />
      </div>
    </section>
  );
}

export default LuxuryExperienceSection;
