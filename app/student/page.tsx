import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatHours, formatIDR } from "@/lib/format";

type Balance = { class_id: string; hours_remaining: number };
type Invoice = { status: string; amount: number };

export default async function StudentOverview() {
  const supabase = await createClient();
  const [balancesRes, invoicesRes] = await Promise.all([
    supabase.from("enrollment_balances").select("class_id,hours_remaining"),
    supabase.from("invoices").select("status,amount"),
  ]);

  const balances = (balancesRes.data ?? []) as Balance[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];

  const enrolled = balances.length;
  const hoursLeft = balances.reduce((s, b) => s + Number(b.hours_remaining), 0);
  const unpaid = invoices.filter((i) => i.status !== "paid");
  const unpaidTotal = unpaid.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Student overview</h1>

      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Enrolled classes" value={enrolled} />
        <StatCard label="Hours remaining" value={formatHours(hoursLeft)} />
        <StatCard
          label="Unpaid invoices"
          value={unpaid.length}
          hint={unpaid.length ? `${formatIDR(unpaidTotal)} due` : "All settled"}
        />
      </div>

      <Card>
        <CardTitle>Jump to</CardTitle>
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/student/classes" className="text-navy underline-offset-2 hover:underline">
            Browse & enroll →
          </Link>
          <Link href="/student/invoices" className="text-navy underline-offset-2 hover:underline">
            Pay invoices →
          </Link>
        </div>
      </Card>
    </div>
  );
}
