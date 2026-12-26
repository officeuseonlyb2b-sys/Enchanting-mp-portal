import { cn } from "../../utils/cn";
import { Link } from "../../router/Router";

const logoImage = "/images/branding/emp-logo.webp";

type LogoProps = {
  compact?: boolean;
  inverted?: boolean;
  className?: string;
};

export function Logo({ compact = false, inverted = false, className }: LogoProps) {
  return (
    <Link
      to="/"
      className={cn("nav-logo group flex items-center gap-2 no-underline xl:gap-2.5", className)}
      aria-label="Enchanting Madhya Pradesh home"
    >
      <span className="nav-logo-emblem flex h-12 w-14 shrink-0 items-center justify-center xl:w-16">
        <img
          src={logoImage}
          alt="logo text"
          width={256}
          height={279}
          loading="eager"
          aria-hidden="true"
          className={cn(
            "nav-logo-img h-14 w-14 shrink-0 origin-center object-contain transition-transform duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none xl:h-16 xl:w-16",
            compact ? "scale-75" : "scale-100",
          )}
        />
      </span>
      <span className="nav-logo-text flex min-w-0 flex-col justify-center leading-none">
        <span
          className={cn(
            "nav-logo-primary font-display text-[22px] font-semibold tracking-[0.01em] transition-[font-size,color] duration-200 motion-reduce:transition-none xl:text-[25px]",
            inverted && "text-ivory",
          )}
        >
          Enchanting
        </span>
        <span
          className={cn(
            "nav-logo-secondary mt-1 font-sans text-[10px] font-medium uppercase tracking-[0.15em] transition-[font-size,letter-spacing,color] duration-200 motion-reduce:transition-none xl:text-[11px] xl:tracking-[0.2em]",
            inverted && "text-ivory/70",
          )}
        >
          MADHYA PRADESH
        </span>
      </span>
    </Link>
  );
}
