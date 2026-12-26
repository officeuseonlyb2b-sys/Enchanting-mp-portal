import { cn } from "../../utils/cn";
import { Link } from "../../router/Router";
import { TagIcon } from "../icons/Icons";

type OffersButtonProps = {
  className?: string;
  compact?: boolean;
  onClick?: () => void;
};

export function OffersButton({ className, compact = false, onClick }: OffersButtonProps) {
  return (
    <Link
      to="/offers"
      onClick={onClick}
      className={cn(
        "nav-offer-button",
        compact && "nav-offer-button--compact",
        className,
      )}
    >
      <TagIcon size={compact ? 15 : 17} className="nav-offer-icon" />
      <span className="whitespace-nowrap">Deals</span>
    </Link>
  );
}
