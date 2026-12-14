import { forwardRef, useId, type SelectHTMLAttributes } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string | null;
  hint?: string;
  containerClassName?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, error, hint, className, containerClassName, id, children, ...props }, ref) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const hintId = hint ? `${selectId}-hint` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={cn("w-full", containerClassName)}>
        {label ? (
          <label
            htmlFor={selectId}
            className="mb-1.5 block text-[13px] font-semibold text-carvao-800"
          >
            {label}
          </label>
        ) : null}
        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            aria-invalid={Boolean(error)}
            aria-describedby={describedBy}
            className={cn(
              "h-11 w-full appearance-none rounded-xl border bg-white px-3.5 pr-10 text-sm text-carvao-950 shadow-sm outline-none transition",
              "focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10",
              error
                ? "border-vinho-400 focus:border-vinho-500 focus:ring-vinho-500/10"
                : "border-carvao-200 hover:border-carvao-300",
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-carvao-400"
            strokeWidth={2}
            aria-hidden
          />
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

Select.displayName = "Select";
