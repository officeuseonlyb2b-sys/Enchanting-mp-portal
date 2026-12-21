import { useEffect, useRef, useState } from "react";
import { cn } from "../../utils/cn";
import { usePathname } from "../../router/Router";
import { Logo } from "../logo/Logo";
import { UtilityBar } from "./UtilityBar";
import { MainNavigation, type MenuKey } from "../navigation/MainNavigation";
import { CreateQueryButton } from "../navigation/CreateQueryButton";
import { OffersButton } from "../navigation/OffersButton";
import { MobileNavigation } from "../navigation/MobileNavigation";
import { MenuIcon } from "../icons/Icons";

const ENTER_COMPACT_SCROLL_Y = 80;
const EXIT_COMPACT_SCROLL_Y = 20;

export function Header() {
  const [scrolled, setScrolled] = useState(
    () => typeof window !== "undefined" && window.scrollY > ENTER_COMPACT_SCROLL_Y,
  );
  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const utilityWrapRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    let rafId: number | null = null;

    const updateScrollState = () => {
      rafId = null;
      const y = window.scrollY;
      setScrolled((prev) => (prev ? y > EXIT_COMPACT_SCROLL_Y : y > ENTER_COMPACT_SCROLL_Y));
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
    const el = utilityWrapRef.current as (HTMLDivElement & { inert: boolean }) | null;
    if (el) {
      el.inert = scrolled;
    }
  }, [scrolled]);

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
      {/* Constant in-flow spacer matching expanded header height (36px utility + 76px bar + 1px border) prevents scroll feedback loops */}
      <div aria-hidden="true" className="h-[113px] shrink-0" />
      <header className="fixed inset-x-0 top-0 z-50">
        <div
          className={cn(
            "transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform motion-reduce:transition-none",
            scrolled ? "-translate-y-9" : "translate-y-0",
          )}
        >
          <div
            ref={utilityWrapRef}
            className={cn(
              "transition-opacity duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              scrolled ? "pointer-events-none opacity-0" : "pointer-events-auto opacity-100",
            )}
            aria-hidden={scrolled}
          >
            <UtilityBar />
          </div>
          <div className="nav-main-surface border-b">
            <div
              className={cn(
                "mx-auto flex max-w-[1440px] items-center justify-between px-4 transition-[height] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:px-6 lg:px-5 xl:px-8 motion-reduce:transition-none",
                scrolled ? "h-16" : "h-[76px]",
              )}
            >
              <Logo compact={scrolled} />
              <MainNavigation openMenu={openMenu} setOpenMenu={setOpenMenu} />
              <div className="flex shrink-0 items-center gap-2">
                <div
                  className={cn(
                    "hidden lg:flex lg:items-center transition-[opacity,transform] duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    scrolled
                      ? "pointer-events-auto translate-y-0 opacity-100"
                      : "pointer-events-none -translate-y-1.5 opacity-0",
                  )}
                  aria-hidden={!scrolled}
                >
                  <CreateQueryButton variant="nav" tabIndex={scrolled ? undefined : -1} />
                </div>
                <div className="hidden md:block">
                  <OffersButton />
                </div>
                <button
                  type="button"
                  className="nav-text flex h-10 w-10 items-center justify-center rounded-full nav-hover-bg lg:hidden"
                  aria-label="Open menu"
                  aria-expanded={mobileOpen}
                  onClick={() => setMobileOpen(true)}
                >
                  <MenuIcon size={20} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
      <MobileNavigation open={mobileOpen} onClose={() => setMobileOpen(false)} />
    </>
  );
}
