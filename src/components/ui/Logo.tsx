import { Link } from "react-router-dom";
import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

interface LogoProps {
  to?: string;
  variant?: "light" | "dark";
  size?: "sm" | "md";
  className?: string;
}

export function Logo({ to = "/", variant = "dark", size = "md", className }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "relative grid place-items-center rounded-xl bg-mel-400 text-brasa-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_6px_16px_-8px_rgba(43,11,22,0.45)] ring-1 ring-inset ring-brasa-900/10",
          size === "md" ? "h-10 w-10" : "h-8 w-8",
        )}
      >
        <Flame className={size === "md" ? "h-5 w-5" : "h-4 w-4"} strokeWidth={2.4} aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-display font-extrabold tracking-tight",
            size === "md" ? "text-[19px]" : "text-base",
            variant === "light" ? "text-creme" : "text-carvao-950",
          )}
        >
          Brasa{" "}
          <span className={variant === "light" ? "text-mel-400" : "text-brasa-700"}>&</span>{" "}
          Corte
        </span>
        <span
          className={cn(
            "mt-1 text-[10px] font-semibold uppercase tracking-[0.22em]",
            variant === "light" ? "text-creme/55" : "text-carvao-500",
          )}
        >
          Espetinhos na brasa
        </span>
      </span>
    </span>
  );

  if (!to) return content;
  return (
    <Link to={to} className="rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brasa-500/60">
      {content}
    </Link>
  );
}
