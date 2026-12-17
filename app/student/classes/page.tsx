import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { EnrollForm } from "@/components/student/EnrollForm";
import { payInvoice } from "@/app/student/invoices/actions";
import { formatIDR, formatHours } from "@/lib/format";

type Catalog = {
  id: string;
  name: string;
  seats_left: number;
  student_rate: number | null;
  already_enrolled: boolean;
};
type Balance = { enrollment_id: string; class_id: string; hours_remaining: number };
type Invoice = { id: string; enrollment_id: string; status: string };

export default async function StudentClassesPage() {
  const supabase = await createClient();
  const [catalogRes, balancesRes, invoicesRes] = await Promise.all([
    supabase.rpc("class_catalog"),
    supabase.from("enrollment_balances").select("enrollment_id,class_id,hours_remaining"),
    supabase.from("invoices").select("id,enrollment_id,status"),
  ]);

  const catalog = (catalogRes.data ?? []) as Catalog[];
  const balances = (balancesRes.data ?? []) as Balance[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];

  const nameOf = new Map(catalog.map((c) => [c.id, c.name]));
  const invoiceOf = new Map(invoices.map((i) => [i.enrollment_id, i]));
  const available = catalog.filter((c) => !c.already_enrolled);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">My classes</h1>

      <Card>
        <CardTitle>Enrolled</CardTitle>
        {balances.length === 0 ? (
          <p className="mt-2 text-sm text-muted">You haven&apos;t enrolled in any classes yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Hours left</th>
                  <th className="py-2 font-medium">Invoice</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {balances.map((b) => {
                  const inv = invoiceOf.get(b.enrollment_id);
                  const paid = inv?.status === "paid";
                  return (
                    <tr key={b.enrollment_id} className="border-b border-cloud/60">
                      <td className="py-2 font-medium text-navy">{nameOf.get(b.class_id) ?? "—"}</td>
                      <td className="py-2 text-muted">{formatHours(b.hours_remaining)}</td>
                      <td className="py-2">
                        <StatusBadge status={inv?.status ?? "unpaid"} />
                      </td>
                      <td className="py-2 text-right">
                        {paid ? (
                          <Link href={`/student/classes/${b.class_id}`} className="text-sm text-navy hover:underline">
                            Open →
                          </Link>
                        ) : inv ? (
                          <form action={payInvoice}>
                            <input type="hidden" name="invoice_id" value={inv.id} />
                            <button
                              type="submit"
                              className="rounded-card bg-gold px-3 py-1 text-xs font-medium text-navy hover:bg-gold/90"
                            >
                              Pay now
                            </button>
                          </form>
                        ) : null}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Available classes</CardTitle>
        {available.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No other classes to join right now.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-3">
            {available.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-cloud p-4"
              >
                <div>
                  <p className="font-medium text-navy">{c.name}</p>
                  <p className="text-sm text-muted">
                    {c.student_rate !== null ? `${formatIDR(c.student_rate)} / hour` : ""} ·{" "}
                    {c.seats_left} seat{c.seats_left === 1 ? "" : "s"} left
                  </p>
                </div>
                {c.seats_left > 0 ? (
                  <EnrollForm classId={c.id} />
                ) : (
                  <span className="text-sm text-muted">Full</span>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
