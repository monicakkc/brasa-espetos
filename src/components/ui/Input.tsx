import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  hint?: string;
  icon?: LucideIcon;
  rightSlot?: ReactNode;
  containerClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      icon: Icon,
      rightSlot,
      className,
      containerClassName,
      id,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = [ariaDescribedBy, hintId, errorId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={cn("w-full", containerClassName)}>
        {label ? (
          <label
            htmlFor={inputId}
            className="mb-1.5 block text-[13px] font-semibold text-carvao-800"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          {Icon ? (
            <Icon
              className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-carvao-400"
              strokeWidth={1.8}
              aria-hidden
            />
          ) : null}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              "h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-carvao-950 shadow-sm outline-none transition",
              "placeholder:text-carvao-400",
              "focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10",
              "disabled:cursor-not-allowed disabled:bg-carvao-50 disabled:text-carvao-500",
              Icon && "pl-10",
              rightSlot && "pr-11",
              error
                ? "border-vinho-400 focus:border-vinho-500 focus:ring-vinho-500/10"
                : "border-carvao-200 hover:border-carvao-300",
              className,
            )}
            {...props}
          />
          {rightSlot ? (
            <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center">
              {rightSlot}
            </div>
          ) : null}
        </div>
        {hint && !error ? (
          <p id={hintId} className="mt-1.5 text-xs text-carvao-500">
            {hint}
          </p>
        ) : null}
        {error ? (
          <p id={errorId} className="mt-1.5 text-xs font-medium text-vinho-600">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

Input.displayName = "Input";
