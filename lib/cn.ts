/**
 * Tiny helper to join CSS class names, skipping falsy values.
 * Lets components do: cn("base", condition && "extra", className)
 */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
