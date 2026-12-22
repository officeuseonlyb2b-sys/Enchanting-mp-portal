import "./BrandedEmptyPlaceholder.css";

export type BrandedEmptyTheme = "sandstone" | "luxury";
export type BrandedEmptySize = "lg" | "md" | "sm" | "xs";

export interface BrandedEmptyPlaceholderProps {
  /** Color harmony matching the host section */
  tone?: BrandedEmptyTheme;
  /** Controls watermark sizing; xs/sm use a minimal geometric mark */
  size?: BrandedEmptySize;
  /** Renders the translucent Enchanting MP emblem watermark when true */
  showWatermark?: boolean;
  /** Additional class names scoped by the calling section */
  className?: string;
}

const BRAND_WATERMARK_SRC = "/images/branding/emp-logo.webp";

/**
 * Reusable non-interactive editorial placeholder frame for sections awaiting
 * published packages. Strictly decorative (aria-hidden, non-focusable, static).
 */
export function BrandedEmptyPlaceholder({
  tone = "sandstone",
  size = "lg",
  showWatermark = true,
  className = "",
}: BrandedEmptyPlaceholderProps) {
  const useEmblemWatermark = showWatermark && (size === "lg" || size === "md");
  const useMinimalMark = showWatermark && (size === "sm" || size === "xs");

  return (
    <div
      className={`emp-empty-frame emp-empty-frame--${tone} emp-empty-frame--${size} ${className}`.trim()}
      aria-hidden="true"
    >
      {useEmblemWatermark && (
        <img
          src={BRAND_WATERMARK_SRC}
          alt=""
          width={256}
          height={279}
          loading="eager"
          decoding="async"
          draggable={false}
          className="emp-empty-frame__watermark"
        />
      )}

      {useMinimalMark && (
        <span className="emp-empty-frame__symbol" />
      )}
    </div>
  );
}
