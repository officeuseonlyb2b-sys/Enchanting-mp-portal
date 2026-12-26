import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { cn } from "../../utils/cn";
import { Link, NavLink, usePathname } from "../../router/Router";
import { ChevronDownIcon } from "../icons/Icons";
import { DiscoverMegaMenu } from "./DiscoverMegaMenu";
import { OfferingsMenu } from "./OfferingsMenu";
import { AboutMenu } from "./AboutMenu";
import { MarketingSupportMenu } from "./MarketingSupportMenu";
import { MENU_CLOSE_DELAY_MS } from "../../data/navigation";

export type MenuKey = "discover" | "offerings" | "about" | "marketing";

type MainNavigationProps = {
  openMenu: MenuKey | null;
  setOpenMenu: (menu: MenuKey | null) => void;
};

const items: { key: MenuKey; label: string; href?: string; match: (path: string) => boolean }[] = [
  { key: "discover", label: "Discover", match: (p) => p.startsWith("/discover") || p.startsWith("/destinations") },
  { key: "offerings", label: "Our Offerings", match: (p) => p.startsWith("/packages") },
  { key: "about", label: "About Us", href: "/about/who-we-are", match: (p) => p.startsWith("/about") },
  { key: "marketing", label: "Marketing Support", match: (p) => p.startsWith("/marketing-support") },
];

export function MainNavigation({ openMenu, setOpenMenu }: MainNavigationProps) {
  const pathname = usePathname();
  const closeTimer = useRef<number | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) {
      window.clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  };

  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), MENU_CLOSE_DELAY_MS);
  };

  useEffect(() => () => cancelClose(), []);

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname, setOpenMenu]);

  return (
    <nav aria-label="Primary" className="nav-primary">
      <ul className="nav-menu-list">
        <li className="nav-item nav-item--home">
          <NavLink
            to="/"
            exact
            className="nav-item-link nav-underline"
            data-active={pathname === "/" ? "true" : "false"}
          >
            Home
          </NavLink>
        </li>
        {items.map((item) => (
          <DropdownItem
            key={item.key}
            itemKey={item.key}
            label={item.label}
            href={item.href}
            active={item.match(pathname)}
            open={openMenu === item.key}
            onOpen={() => {
              cancelClose();
              setOpenMenu(item.key);
            }}
            onScheduleClose={scheduleClose}
            onClose={() => setOpenMenu(null)}
          >
            {item.key === "discover" && (
              <DiscoverMegaMenu id="discover-megamenu" open={openMenu === "discover"} onNavigate={() => setOpenMenu(null)} />
            )}
            {item.key === "offerings" && (
              <OfferingsMenu id="offerings-megamenu" open={openMenu === "offerings"} onNavigate={() => setOpenMenu(null)} />
            )}
            {item.key === "about" && <AboutMenu id="about-megamenu" onNavigate={() => setOpenMenu(null)} />}
            {item.key === "marketing" && (
              <MarketingSupportMenu id="marketing-megamenu" onNavigate={() => setOpenMenu(null)} />
            )}
          </DropdownItem>
        ))}
      </ul>
    </nav>
  );
}

function DropdownItem({
  itemKey,
  label,
  href,
  active,
  open,
  onOpen,
  onScheduleClose,
  onClose,
  children,
}: {
  itemKey: MenuKey;
  label: string;
  href?: string;
  active: boolean;
  open: boolean;
  onOpen: () => void;
  onScheduleClose: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  const buttonId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const suppressNextFocusOpenRef = useRef(false);
  const pointerDownRef = useRef(false);
  const menuId = `${itemKey}-megamenu`;

  const closeAndReturnFocus = () => {
    onClose();
    const trigger = triggerRef.current;
    if (trigger && document.activeElement !== trigger) {
      suppressNextFocusOpenRef.current = true;
      trigger.focus();
    }
  };

  const handleTriggerKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      closeAndReturnFocus();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      onOpen();
      requestAnimationFrame(() => {
        const firstLink = document.querySelector<HTMLElement>(`#${menuId} a, #${menuId} button`);
        firstLink?.focus();
      });
    }
  };

  const handleItemKeyDown = (event: KeyboardEvent<HTMLLIElement>) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      closeAndReturnFocus();
    }
  };

  const handleTriggerFocus = () => {
    if (suppressNextFocusOpenRef.current) {
      suppressNextFocusOpenRef.current = false;
      return;
    }
    if (pointerDownRef.current) {
      pointerDownRef.current = false;
      return;
    }
    onOpen();
  };

  return (
    <li
      className={cn("nav-item relative", `nav-item--${itemKey}`)}
      onMouseEnter={onOpen}
      onMouseLeave={onScheduleClose}
      onKeyDown={handleItemKeyDown}
    >
      {href ? (
        <span
          className="nav-item-link nav-underline nav-item-split"
          data-active={open || active ? "true" : "false"}
        >
          <Link
            to={href}
            onPointerDown={() => {
              pointerDownRef.current = true;
            }}
            onClick={onClose}
            onFocus={handleTriggerFocus}
            onKeyDown={handleTriggerKeyDown}
            className="nav-split-link"
          >
            {label}
          </Link>
          <button
            ref={triggerRef}
            id={buttonId}
            type="button"
            aria-label={`Toggle ${label} menu`}
            aria-expanded={open}
            aria-haspopup="true"
            aria-controls={menuId}
            onPointerDown={() => {
              pointerDownRef.current = true;
            }}
            onClick={() => {
              pointerDownRef.current = false;
              if (open) onClose();
              else onOpen();
            }}
            onFocus={handleTriggerFocus}
            onKeyDown={handleTriggerKeyDown}
            className="nav-split-toggle"
          >
            <ChevronDownIcon size={13} className="nav-chevron" />
          </button>
        </span>
      ) : (
        <button
          ref={triggerRef}
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-haspopup="true"
          aria-controls={menuId}
          onPointerDown={() => {
            pointerDownRef.current = true;
          }}
          onClick={() => {
            pointerDownRef.current = false;
            if (open) onClose();
            else onOpen();
          }}
          onFocus={handleTriggerFocus}
          onKeyDown={handleTriggerKeyDown}
          className="nav-item-link nav-underline"
          data-active={open || active ? "true" : "false"}
        >
          {label}
          <ChevronDownIcon size={13} className="nav-chevron" />
        </button>
      )}
      <div
        className={cn(
          "nav-dropdown-slot",
          itemKey === "discover"
            ? "nav-dropdown-slot--discover"
            : itemKey === "offerings"
              ? "nav-dropdown-slot--offerings"
              : "nav-dropdown-slot--aligned",
          open ? "visible opacity-100" : "invisible pointer-events-none opacity-0",
        )}
        aria-hidden={!open}
      >
        {children}
      </div>
    </li>
  );
}
