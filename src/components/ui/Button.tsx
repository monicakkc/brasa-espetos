import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "dark" | "danger";
type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-mel-400 text-brasa-900 shadow-[0_10px_24px_-12px_rgba(127,37,64,0.22)] hover:bg-mel-300 focus-visible:ring-brasa-600",
  secondary:
    "bg-mel-100 text-brasa-900 hover:bg-mel-200 focus-visible:ring-mel-500",
  outline:
    "border border-carvao-200 bg-white text-carvao-900 hover:border-carvao-300 hover:bg-carvao-50 focus-visible:ring-carvao-300",
  ghost:
    "text-carvao-700 hover:bg-carvao-100 hover:text-carvao-950 focus-visible:ring-carvao-300",
  dark: "bg-carvao-950 text-creme hover:bg-brasa-950 focus-visible:ring-carvao-500",
  danger:
    "bg-mel-100 text-vinho-900 hover:bg-mel-200 focus-visible:ring-vinho-500",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5 rounded-lg",
  md: "h-11 px-5 text-sm gap-2 rounded-xl",
  lg: "h-12 px-6 text-base gap-2 rounded-xl",
  icon: "h-10 w-10 rounded-lg",
};

interface ButtonClassOptions {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: ButtonClassOptions = {}) {
  return cn(
    "inline-flex select-none items-center justify-center font-semibold transition-all duration-150",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-white",
    "disabled:cursor-not-allowed disabled:opacity-50 active:scale-[0.985]",
    variants[variant],
    sizes[size],
    className,
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      type = "button",
      ...props
    },
    ref,
  ) => (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
      {children}
    </button>
  ),
);

Button.displayName = "Button";
