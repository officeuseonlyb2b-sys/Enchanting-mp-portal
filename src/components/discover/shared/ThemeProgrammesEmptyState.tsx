import { Link } from "../../../router/Router";
import "./ThemeProgrammesEmptyState.css";

export type ThemeEmptyVariant = "nature" | "heritage" | "wildlife" | "spirituality" | "default";

export interface ThemeProgrammesEmptyStateProps {
  themeName: string;
  themeSlug: string;
  variant?: ThemeEmptyVariant;
  className?: string;
}

/**
 * Shared editorial empty state for Discover Theme programme sections when
 * curated theme packages are not yet published.
 */
export function ThemeProgrammesEmptyState({
  themeName,
  themeSlug,
  variant = "default",
  className = "",
}: ThemeProgrammesEmptyStateProps) {
  return (
    <div
      className={`emp-theme-coming-soon emp-theme-coming-soon--${variant} ${className}`.trim()}
      data-theme-empty={variant}
    >
      <span className="emp-theme-coming-soon__badge">Coming Soon</span>
      <h3 className="emp-theme-coming-soon__title">Curated {themeName} Journeys</h3>
      <p className="emp-theme-coming-soon__desc">
        Our curated {themeName} journeys are being prepared.
      </p>
      <Link
        to={`/create-query?theme=${encodeURIComponent(themeSlug)}`}
        className="emp-theme-coming-soon__cta"
      >
        Create Custom Query <span aria-hidden="true">→</span>
      </Link>
    </div>
  );
}
