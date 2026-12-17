import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDR, formatMonth, wibMonthKey } from "@/lib/format";

export default async function AdminOverview() {
  const supabase = await createClient();

  const [classesCount, studentsCount, invRes, logRes] = await Promise.all([
    supabase.from("classes").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "student"),
    supabase.from("invoices").select("amount,status,paid_at"),
    supabase.from("logbooks").select("status"),
  ]);

  const invoices = (invRes.data ?? []) as {
    amount: number;
    status: string;
    paid_at: string | null;
  }[];
  const logbooks = (logRes.data ?? []) as { status: string }[];

  const unpaid = invoices.filter((i) => i.status === "unpaid");
  const unpaidTotal = unpaid.reduce((s, i) => s + i.amount, 0);
  const paid = invoices.filter((i) => i.status === "paid" && i.paid_at);
  const revenue = paid.reduce((s, i) => s + i.amount, 0);
  const awaiting = logbooks.filter((l) => l.status === "submitted").length;

  // Collected revenue grouped by the WIB month it was paid in, newest first.
  const byMonth = new Map<string, { total: number; count: number }>();
  for (const i of paid) {
    const key = wibMonthKey(i.paid_at!);
    const row = byMonth.get(key) ?? { total: 0, count: 0 };
    row.total += i.amount;
    row.count += 1;
    byMonth.set(key, row);
  }
  const months = [...byMonth.entries()].sort((a, b) => b[0].localeCompare(a[0]));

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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>Collected revenue</CardTitle>
          <span className="text-2xl font-bold text-success">{formatIDR(revenue)}</span>
        </div>
        <p className="mt-1 text-xs text-muted">
          By the month the invoice was paid (WIB). Open a month to see where it came from.
        </p>

        {months.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No payments collected yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {months.map(([key, row]) => (
              <li key={key}>
                <Link
                  href={`/admin/revenue/${key}`}
                  className="group flex items-center justify-between gap-3 border-b border-cloud/60 py-2.5 transition-colors hover:bg-navy/[0.03]"
                >
                  <span className="font-medium text-navy">{formatMonth(`${key}-01`)}</span>
                  <span className="flex items-center gap-3">
                    <span className="text-xs text-muted">
                      {row.count} invoice{row.count === 1 ? "" : "s"}
                    </span>
                    <span className="font-semibold tabular-nums text-success">
                      {formatIDR(row.total)}
                    </span>
                    <span className="text-muted transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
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
