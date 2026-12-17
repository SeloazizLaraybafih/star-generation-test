import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "success" | "warning" | "neutral" | "destructive";

const variants: Record<Variant, string> = {
  success: "bg-success/10 text-success ring-success/20",        // Paid, Approved
  warning: "bg-gold/15 text-navy ring-gold/40",                 // Pending, Submitted
  neutral: "bg-cloud/70 text-muted ring-cloud",                 // Draft, default
  destructive: "bg-destructive/10 text-destructive ring-destructive/20", // Unpaid, Cancelled
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: Variant;
  /** Show the small leading status dot (default true). */
  dot?: boolean;
};

export function Badge({ variant = "neutral", dot = true, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        variants[variant],
        className,
      )}
      {...props}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}
