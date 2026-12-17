import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

type Variant = "success" | "warning" | "neutral" | "destructive";

const variants: Record<Variant, string> = {
  success: "bg-success/10 text-success",      // Paid, Approved
  warning: "bg-gold/15 text-navy",            // Pending, Submitted
  neutral: "bg-cloud text-muted",             // Draft, default
  destructive: "bg-destructive/10 text-destructive", // Unpaid, Cancelled
};

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: Variant;
};

export function Badge({ variant = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
