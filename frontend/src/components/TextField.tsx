import { forwardRef, useId, type InputHTMLAttributes } from "react";

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

/** Labelled input. The error is linked with aria-describedby and is NOT role="alert". */
export const TextField = forwardRef<HTMLInputElement, Props>(
  ({ label, error, ...rest }, ref) => {
    const id = useId();
    const errorId = `${id}-error`;

    return (
      <div>
        <label
          htmlFor={id}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          {label}
        </label>

        <input
          id={id}
          ref={ref}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`w-full min-w-0 rounded-xl border bg-surface-2 px-4 py-3 text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-brand ${
            error ? "border-danger" : "border-line"
          }`}
          {...rest}
        />

        {error && (
          <p id={errorId} className="mt-1.5 text-sm text-danger">
            {error}
          </p>
        )}
      </div>
    );
  }
);

TextField.displayName = "TextField";