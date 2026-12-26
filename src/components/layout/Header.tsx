import { useEffect, useRef, useState } from "react";
import { usePathname } from "../../router/Router";
import { readNavScrollThresholds } from "../../data/navigation";
import { Logo } from "../logo/Logo";
import { MainNavigation, type MenuKey } from "../navigation/MainNavigation";
import { CreateQueryButton } from "../navigation/CreateQueryButton";
import { OffersButton } from "../navigation/OffersButton";
import { AgentAccessMenu } from "../navigation/AgentAccessMenu";
import { MobileNavigation } from "../navigation/MobileNavigation";
import { MenuIcon } from "../icons/Icons";

export function Header() {
  const thresholdsRef = useRef({ enterY: 80, exitY: 20 });
  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > readNavScrollThresholds().enterY,
  );
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    thresholdsRef.current = readNavScrollThresholds();
    let rafId: number | null = null;

    const updateScrollState = () => {
      rafId = null;
      const y = window.scrollY;
      const { enterY, exitY } = thresholdsRef.current;
      setScrolled((prev) => (prev ? y > exitY : y > enterY));
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    updateScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenMenu(null);
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("header")) setOpenMenu(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [openMenu]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-[80] focus:rounded-md focus:bg-paper focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>
      {/* Constant in-flow spacer synced via --nav-height prevents scroll feedback loops */}
      <div aria-hidden="true" className="nav-header-spacer shrink-0" />
      <header className="nav-header fixed inset-x-0 top-0" data-scrolled={scrolled ? "true" : "false"}>
        <div className="nav-main-surface">
          <div className="nav-header-inner">
            <Logo compact={scrolled} className="shrink-0" />

            <MainNavigation openMenu={openMenu} setOpenMenu={setOpenMenu} />

            {/* Desktop single-row action group: Deals -> Create Query -> Agent Login */}
            <div className="nav-actions">
              <OffersButton />
              <CreateQueryButton variant="nav" />
              <AgentAccessMenu />
            </div>

            {/* Compact mobile & tablet header controls */}
            <div className="nav-mobile-actions">
              <OffersButton compact className="hidden min-[380px]:inline-flex" />
              <AgentAccessMenu iconOnly />
              <button
                type="button"
                className="nav-burger-button nav-hover-bg"
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <MenuIcon size={20} className="nav-burger-icon" />
              </button>
            </div>
          </div>
        </div>
      </header>
      <MobileNavigation open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
