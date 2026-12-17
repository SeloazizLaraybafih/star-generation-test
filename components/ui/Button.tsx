import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "gold" | "destructive";

const variants: Record<Variant, string> = {
  primary: "bg-navy text-white shadow-sm hover:bg-navy/90 hover:shadow-md",
  secondary: "bg-white text-navy border border-cloud hover:bg-cloud/40 hover:border-muted/40",
  gold: "bg-gold text-navy shadow-sm hover:bg-gold/90 hover:shadow-md",
  destructive: "bg-destructive text-white shadow-sm hover:bg-destructive/90 hover:shadow-md",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

export function Button({ variant = "primary", className, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-card px-4 py-2 text-sm font-medium",
        "transition-all duration-150 active:scale-[0.97]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-1",
        "disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
