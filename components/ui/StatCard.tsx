import { Card } from "@/components/ui/Card";

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <Card className="group relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(47,63,95,0.10)]">
      {/* Gold accent bar that reveals on hover */}
      <span className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-gold to-gold/30 transition-transform duration-300 group-hover:scale-x-100" />
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="mt-1.5 text-3xl font-bold tracking-tight text-navy tabular-nums">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
    </Card>
  );
}
