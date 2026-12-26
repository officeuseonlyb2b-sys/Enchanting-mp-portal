import { cn } from "../../utils/cn";
import { Link } from "../../router/Router";
import { PlusIcon } from "../icons/Icons";

type CreateQueryButtonProps = {
  variant?: "utility" | "nav" | "mobile";
  className?: string;
  onClick?: () => void;
  tabIndex?: number;
};

export function CreateQueryButton({
  variant = "nav",
  className,
  onClick,
  tabIndex,
}: CreateQueryButtonProps) {
  return (
    <Link
      to="/create-query"
      onClick={onClick}
      tabIndex={tabIndex}
      className={cn(
        "nav-query-button",
        variant === "mobile" && "nav-query-button--mobile",
        className,
      )}
    >
      <PlusIcon size={18} className="nav-query-icon" />
      <span className="whitespace-nowrap">Create Query</span>
    </Link>
  );
}
