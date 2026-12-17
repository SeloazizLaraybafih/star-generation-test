import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-card border border-cloud/80 bg-surface p-5",
        "shadow-[0_1px_2px_rgba(47,63,95,0.04),0_2px_8px_rgba(47,63,95,0.05)]",
        "transition-shadow duration-200 hover:shadow-[0_4px_16px_rgba(47,63,95,0.08)]",
        className,
      )}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-lg font-semibold tracking-tight text-navy", className)}
      {...props}
    />
  );
}
