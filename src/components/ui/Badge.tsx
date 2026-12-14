import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type BadgeVariant = "default" | "ember" | "success" | "warning" | "dark" | "outline";

const variants: Record<BadgeVariant, string> = {
  default: "bg-carvao-100 text-carvao-700",
  ember: "bg-brasa-100 text-brasa-800",
  success: "bg-success-100 text-success-800",
  warning: "bg-mel-100 text-mel-900",
  dark: "bg-carvao-950 text-creme",
  outline: "border border-carvao-200 bg-white text-carvao-600",
};

export function Badge({
  children,
  variant = "default",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
