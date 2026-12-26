import { useEffect, useRef, type ReactNode } from "react";

type UpcomingToLuxuryTransitionProps = {
  upcoming?: ReactNode;
  luxury: ReactNode;
};

export function UpcomingToLuxuryTransition({
  upcoming,
  luxury,
}: UpcomingToLuxuryTransitionProps) {
  const transitionRef = useRef<HTMLDivElement>(null);
  const hasUpcoming = Boolean(upcoming);

  useEffect(() => {
    const transition = transitionRef.current;
    if (!transition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const upcomingSection = transition.querySelector<HTMLElement>(".ug-section");
    const luxurySection = transition.querySelector<HTMLElement>(".lx-root");
    if (!luxurySection) {
      return;
    }

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    let initialized = false;

    const initGsapTransition = () => {
      if (initialized || cancelled) return;
      initialized = true;

      void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
        .then(([gsapMod, stMod]) => {
          if (cancelled) return;
          const gsap = gsapMod.default;
          const ScrollTrigger = stMod.ScrollTrigger;
          gsap.registerPlugin(ScrollTrigger);

          ctx = gsap.context(() => {
            const timeline = gsap.timeline({
              scrollTrigger: {
                trigger: luxurySection,
                start: "top 90%",
                end: "top 35%",
                scrub: 0.4,
                invalidateOnRefresh: true,
              },
            });

            if (upcomingSection) {
              timeline.fromTo(upcomingSection, { yPercent: 0 }, { yPercent: -8, ease: "none" }, 0);
            }

            timeline.fromTo(
              luxurySection,
              { y: 30, opacity: 0.92 },
              { y: 0, opacity: 1, ease: "none" },
              0,
            );
          }, transition);
        })
        .catch(() => {
          // Keep static presentation cleanly if dynamic animation load fails.
        });
    };

    if (typeof IntersectionObserver === "undefined") {
      initGsapTransition();
      return () => {
        cancelled = true;
        ctx?.revert();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          initGsapTransition();
        }
      },
      { rootMargin: "900px 0px" },
    );

    observer.observe(transition);

    return () => {
      cancelled = true;
      observer.disconnect();
      ctx?.revert();
    };
  }, [hasUpcoming]);

  return (
    <div ref={transitionRef}>
      {upcoming}
      {luxury}
    </div>
  );
}
