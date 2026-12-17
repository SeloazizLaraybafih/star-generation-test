import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDR } from "@/lib/format";

export default async function AdminOverview() {
  const supabase = await createClient();

  const [classesCount, studentsCount, invRes, logRes] = await Promise.all([
    supabase.from("classes").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("invoices").select("amount,status"),
    supabase.from("logbooks").select("status"),
  ]);

  const invoices = (invRes.data ?? []) as { amount: number; status: string }[];
  const logbooks = (logRes.data ?? []) as { status: string }[];

  const unpaid = invoices.filter((i) => i.status === "unpaid");
  const unpaidTotal = unpaid.reduce((s, i) => s + i.amount, 0);
  const revenue = invoices.filter((i) => i.status === "paid").reduce((s, i) => s + i.amount, 0);
  const awaiting = logbooks.filter((l) => l.status === "submitted").length;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Admin overview</h1>

      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Classes" value={classesCount.count ?? 0} />
        <StatCard label="Students" value={studentsCount.count ?? 0} />
        <StatCard
          label="Unpaid invoices"
          value={unpaid.length}
          hint={`${formatIDR(unpaidTotal)} outstanding`}
        />
        <StatCard
          label="Logbooks to approve"
          value={awaiting}
          hint="Awaiting your review"
        />
      </div>

      <Card>
        <CardTitle>Collected revenue</CardTitle>
        <p className="mt-1 text-2xl font-bold text-success">{formatIDR(revenue)}</p>
        <p className="mt-1 text-xs text-muted">Sum of all paid invoices.</p>
      </Card>

      <Card>
        <CardTitle>Jump to</CardTitle>
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/admin/classes" className="text-navy underline-offset-2 hover:underline">
            Manage classes →
          </Link>
          <Link href="/admin/invoices" className="text-navy underline-offset-2 hover:underline">
            Review invoices →
          </Link>
          <Link href="/admin/logbooks" className="text-navy underline-offset-2 hover:underline">
            Approve logbooks →
          </Link>
        </div>
      </Card>
    </div>
  );
}
