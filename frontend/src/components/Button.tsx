import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  variant?: "primary" | "secondary";
}

const base =
  "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-6 py-2.5 font-semibold transition focus:outline-none focus:ring-2 focus:ring-brand focus:ring-offset-2 focus:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-60";
const variants = {
  primary: "bg-brand text-black hover:bg-brand-hover hover:shadow-glow",
  secondary: "border border-line text-ink hover:border-brand",
};

export const Button = ({ loading, variant = "primary", className = "", children, disabled, ...rest }: Props) => (
  <button className={`${base} ${variants[variant]} ${className}`} disabled={disabled || loading} {...rest}>
    {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
    {children}
  </button>
);