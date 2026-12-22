import { useState } from "react";
import type { PremiumPackage } from "../../../types/homePackages";
import { EditorialSectionHeading } from "../EditorialSectionHeading";
import { BrandedEmptyPlaceholder } from "../BrandedEmptyPlaceholder";
import { PremiumTilt } from "../../ui/PremiumTilt";
import { Link } from "../../../router/Router";

export type { PremiumPackage } from "../../../types/homePackages";

export interface PremiumPackagesProps {
  packages?: PremiumPackage[];
}

const EMPTY_SUPPORT_SLOTS = [0, 1] as const;
const EMPTY_TAB_SLOTS = [0, 1, 2, 3] as const;

function PremiumPackagesEmpty() {
  return (
    <section className="lp-section" aria-label="Our Premium Packages">
      <div className="lx-container">
        <EditorialSectionHeading
          eyebrow="TAILORED PRIVATE ITINERARIES"
          scriptWord="Our Premium"
          title="Packages"
          intro="Private journeys shaped around exceptional stays, personal pacing and meaningful access."
        />

        {/* Featured empty luxury placeholder */}
        <div
          className="lp-featured lp-featured--empty"
          style={{ marginTop: "clamp(1.8rem, 3.2vw, 2.5rem)" }}
          aria-hidden="true"
        >
          <div className="lp-featured-media lp-featured-media--empty">
            <BrandedEmptyPlaceholder
              tone="luxury"
              size="lg"
              className="lp-featured-empty-frame"
            />
          </div>
        </div>

        {/* Supporting empty luxury placeholder cards (no fake text or card CTAs) */}
        <div className="lp-support-grid lp-support-grid--empty" aria-hidden="true">
          {EMPTY_SUPPORT_SLOTS.map((slot) => (
            <div key={slot} className="lp-support-card lp-support-card--empty">
              <div className="lp-support-media lp-support-media--empty">
                <BrandedEmptyPlaceholder tone="luxury" size="md" />
              </div>
              <div className="lp-support-body lp-support-body--empty">
                <span className="lp-empty-line lp-empty-line--eyebrow" />
                <span className="lp-empty-line lp-empty-line--title" />
                <span className="lp-empty-line lp-empty-line--meta" />
              </div>
            </div>
          ))}
        </div>

        {/* Non-interactive placeholder selector strip */}
        <div className="lp-selector lp-selector--empty" aria-hidden="true">
          {EMPTY_TAB_SLOTS.map((slot) => (
            <span key={slot} className="lp-selector-empty-pill" />
          ))}
        </div>

        {/* Existing tertiary link preserved below placeholders */}
        <p className="lp-tertiary">
          <span>Not sure where to begin?</span>
          <Link to="/create-query">
            Speak to a Travel Designer <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}

function PremiumPackagesPopulated({ packages }: { packages: PremiumPackage[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const safeActiveIndex = activeIndex < packages.length ? activeIndex : 0;
  const active = packages[safeActiveIndex];

  if (!active) {
    return <PremiumPackagesEmpty />;
  }

  const total = packages.length;
  const hasMultiple = total > 1;

  const supportingIndexes: number[] = [];
  for (let offset = 1; offset < total && supportingIndexes.length < 2; offset += 1) {
    supportingIndexes.push((safeActiveIndex + offset) % total);
  }

  const designJourneyHref =
    active.journeyDesignUrl && active.journeyDesignUrl !== "#"
      ? active.journeyDesignUrl
      : `/create-query?package=${encodeURIComponent(active.title)}`;

  const proposalHref =
    active.proposalUrl && active.proposalUrl !== "#"
      ? active.proposalUrl
      : `/create-query?package=${encodeURIComponent(active.title)}&type=proposal`;

  const hasValidActivePoster =
    Boolean(active.image) && !failedImages[active.id];

  return (
    <section className="lp-section" aria-label="Our Premium Packages">
      <div className="lx-container">
        <EditorialSectionHeading
          eyebrow="TAILORED PRIVATE ITINERARIES"
          scriptWord="Our Premium"
          title="Packages"
          intro="Private journeys shaped around exceptional stays, personal pacing and meaningful access."
        />

        <PremiumTilt
          strength="featured"
          className="lp-featured-tilt"
          style={{ marginTop: "clamp(1.8rem, 3.2vw, 2.5rem)" }}
        >
          <article
            className={`lp-featured${!hasValidActivePoster ? " lp-featured--no-poster" : ""}`}
            aria-label={`${active.title}, featured private journey`}
            key={active.id}
          >
            <div className="lp-featured-media">
              {hasValidActivePoster ? (
                <img
                  src={active.image as string}
                  alt={active.imageAlt || active.title}
                  className="lp-img lp-img--static is-active"
                  loading="lazy"
                  decoding="async"
                  onError={() =>
                    setFailedImages((prev) => ({ ...prev, [active.id]: true }))
                  }
                />
              ) : (
                <BrandedEmptyPlaceholder
                  tone="luxury"
                  size="lg"
                  className="lp-featured-empty-frame lp-featured-empty-frame--dark"
                />
              )}
              <div className="lp-featured-scrim" />
              <div className="lp-featured-body">
                <p className="lp-category">{active.category}</p>
                <h3 className="lp-title">{active.title}</h3>
                <p className="lp-meta-row">
                  <span>{active.duration}</span>
                  <span className="lp-dot" aria-hidden="true">·</span>
                  <span>{active.route.join(" → ")}</span>
                </p>
                <p className="lp-desc">{active.shortDescription}</p>
                <div className="lp-cues" aria-label="Signature cues">
                  {active.signatureCues.map((cue) => (
                    <span className="lp-cue" key={cue}>
                      {cue}
                    </span>
                  ))}
                </div>
                <div className="lp-cta-row">
                  <Link className="lp-cta-primary" to={designJourneyHref}>
                    <span>Design My Journey</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                  <Link className="lp-cta-secondary" to={proposalHref}>
                    <span>Request a Private Proposal</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            </div>
          </article>
        </PremiumTilt>

        {hasMultiple && supportingIndexes.length > 0 && (
          <div className="lp-support-grid">
            {supportingIndexes.map((index) => {
              const pkg = packages[index];
              if (!pkg) return null;
              const hasSupportPoster =
                Boolean(pkg.image) && !failedImages[pkg.id];

              return (
                <PremiumTilt
                  key={pkg.id}
                  strength="normal"
                  className="lp-support-tilt"
                >
                  <button
                    type="button"
                    className="lp-support-card"
                    aria-selected={false}
                    onClick={() => setActiveIndex(index)}
                    aria-label={`Switch featured journey to ${pkg.title}`}
                  >
                    <span className="lp-support-media">
                      {hasSupportPoster ? (
                        <img
                          src={pkg.image as string}
                          alt={pkg.imageAlt || pkg.title}
                          loading="lazy"
                          decoding="async"
                          onError={() =>
                            setFailedImages((prev) => ({
                              ...prev,
                              [pkg.id]: true,
                            }))
                          }
                        />
                      ) : (
                        <BrandedEmptyPlaceholder tone="luxury" size="md" />
                      )}
                    </span>
                    <span className="lp-support-body">
                      <span className="lp-support-category">{pkg.category}</span>
                      <span className="lp-support-title">{pkg.title}</span>
                      <span className="lp-support-duration">{pkg.duration}</span>
                      <span className="lp-support-route">
                        {pkg.route.join(" → ")}
                      </span>
                    </span>
                  </button>
                </PremiumTilt>
              );
            })}
          </div>
        )}

        {hasMultiple && (
          <div className="lp-selector" role="tablist" aria-label="Choose a journey">
            {packages.map((pkg, index) => (
              <button
                key={pkg.id}
                type="button"
                role="tab"
                aria-selected={index === safeActiveIndex}
                tabIndex={index === safeActiveIndex ? 0 : -1}
                className="lp-selector-item"
                onClick={() => setActiveIndex(index)}
              >
                {pkg.title}
              </button>
            ))}
          </div>
        )}

        <p className="lp-tertiary">
          <span>Not sure where to begin?</span>
          <Link to="/create-query">
            Speak to a Travel Designer <span aria-hidden="true">→</span>
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function PremiumPackages({
  packages = [],
}: PremiumPackagesProps) {
  if (!packages || packages.length === 0) {
    return <PremiumPackagesEmpty />;
  }

  return <PremiumPackagesPopulated packages={packages} />;
}
