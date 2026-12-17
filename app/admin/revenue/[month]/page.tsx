import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDR, formatDateTimeWIB, formatMonth, wibMonthKey } from "@/lib/format";

type Invoice = {
  id: string;
  enrollment_id: string;
  amount: number;
  paid_at: string | null;
  paid_by: string | null;
};
type Enrollment = { id: string; class_id: string; student_id: string };

export default async function RevenueMonthPage({
  params,
}: {
  params: Promise<{ month: string }>;
}) {
  const { month } = await params; // "YYYY-MM"
  const supabase = await createClient();

  const [invRes, enrRes, classRes, profRes] = await Promise.all([
    supabase.from("invoices").select("id,enrollment_id,amount,paid_at,paid_by").eq("status", "paid"),
    supabase.from("enrollments").select("id,class_id,student_id"),
    supabase.from("classes").select("id,name"),
    supabase.from("profiles").select("id,full_name"),
  ]);

  const enrollments = (enrRes.data ?? []) as Enrollment[];
  const classNameOf = new Map(
    ((classRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]),
  );
  const personOf = new Map(
    ((profRes.data ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]),
  );
  const enrollmentOf = new Map(enrollments.map((e) => [e.id, e]));

  // Only the invoices paid during this WIB month.
  const rows = ((invRes.data ?? []) as Invoice[])
    .filter((i) => i.paid_at && wibMonthKey(i.paid_at) === month)
    .sort((a, b) => (a.paid_at! < b.paid_at! ? 1 : -1));

  const total = rows.reduce((s, r) => s + r.amount, 0);

  // Which classes the money came from, biggest first.
  const byClass = new Map<string, number>();
  for (const r of rows) {
    const classId = enrollmentOf.get(r.enrollment_id)?.class_id;
    if (!classId) continue;
    byClass.set(classId, (byClass.get(classId) ?? 0) + r.amount);
  }
  const classTotals = [...byClass.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin" className="text-sm text-muted hover:underline">
          ← Overview
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-navy">
          Revenue · {formatMonth(`${month}-01`)}
        </h1>
        <p className="mt-1 text-sm text-muted">
          Every invoice paid during this month (WIB), and which class it came from.
        </p>
      </div>

      <div className="stagger grid grid-cols-2 gap-4 sm:max-w-md">
        <StatCard label="Collected" value={formatIDR(total)} />
        <StatCard label="Payments" value={rows.length} />
      </div>

      <Card>
        <CardTitle>Where it came from</CardTitle>
        {classTotals.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Nothing collected in this month.</p>
        ) : (
          <ul className="mt-3 flex flex-col">
            {classTotals.map(([classId, amount]) => (
              <li
                key={classId}
                className="flex items-center justify-between gap-3 border-b border-cloud/60 py-2"
              >
                <span className="font-medium text-navy">{classNameOf.get(classId) ?? "—"}</span>
                <span className="font-semibold tabular-nums text-navy">{formatIDR(amount)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Payments ({rows.length})</CardTitle>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No payments in this month.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Student</th>
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Paid at (WIB)</th>
                  <th className="py-2 font-medium">Marked by</th>
                  <th className="py-2 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const enr = enrollmentOf.get(r.enrollment_id);
                  return (
                    <tr key={r.id} className="border-b border-cloud/60">
                      <td className="py-2 font-medium text-navy">
                        {enr ? personOf.get(enr.student_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-muted">
                        {enr ? classNameOf.get(enr.class_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-muted">
                        {r.paid_at ? formatDateTimeWIB(r.paid_at) : "—"}
                      </td>
                      <td className="py-2 text-muted">
                        {r.paid_by ? personOf.get(r.paid_by) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-right font-semibold tabular-nums text-navy">
                        {formatIDR(r.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
