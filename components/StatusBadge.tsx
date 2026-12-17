import { Badge } from "@/components/ui/Badge";

type Variant = "success" | "warning" | "neutral" | "destructive";

const map: Record<string, [Variant, string]> = {
  paid: ["success", "Paid"],
  unpaid: ["destructive", "Unpaid"],
  approved: ["success", "Approved"],
  submitted: ["warning", "Submitted"],
  draft: ["neutral", "Draft"],
  scheduled: ["neutral", "Scheduled"],
  // Derived, not stored: a 'scheduled' lesson whose end time has passed.
  completed: ["success", "Completed"],
  cancelled: ["destructive", "Cancelled"],
  active: ["success", "Active"],
};

export function StatusBadge({ status }: { status: string }) {
  const [variant, label] = map[status] ?? (["neutral", status] as [Variant, string]);
  return <Badge variant={variant}>{label}</Badge>;
}
