import { forwardRef, useId, type TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string | null;
  hint?: string;
  containerClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, error, hint, className, containerClassName, id, ...props }, ref) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const hintId = hint ? `${textareaId}-hint` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;
    const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

    return (
      <div className={cn("w-full", containerClassName)}>
        {label ? (
          <label
            htmlFor={textareaId}
            className="mb-1.5 block text-[13px] font-semibold text-carvao-800"
          >
            {label}
          </label>
        ) : null}
        <textarea
          ref={ref}
          id={textareaId}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            "min-h-[96px] w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm text-carvao-950 shadow-sm outline-none transition",
            "placeholder:text-carvao-400 focus:border-brasa-500 focus:ring-4 focus:ring-brasa-500/10",
            error
              ? "border-vinho-400 focus:border-vinho-500 focus:ring-vinho-500/10"
              : "border-carvao-200 hover:border-carvao-300",
            className,
          )}
          {...props}
        />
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

Textarea.displayName = "Textarea";
