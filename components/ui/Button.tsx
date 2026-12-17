import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "gold" | "destructive";

const variants: Record<Variant, string> = {
  primary: "bg-navy text-white hover:bg-navy/90",
  secondary: "bg-white text-navy border border-cloud hover:bg-cloud/40",
  gold: "bg-gold text-navy hover:bg-gold/90",
  destructive: "bg-destructive text-white hover:bg-destructive/90",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-card px-4 py-2 text-sm font-medium transition-colors",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold",
        "disabled:opacity-50 disabled:pointer-events-none",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
