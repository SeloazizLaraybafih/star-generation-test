import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";
import { markPaid, markUnpaid } from "./actions";

type Invoice = {
  id: string;
  amount: number;
  status: string;
  paid_at: string | null;
  enrollment_id: string;
};
type Enrollment = { id: string; class_id: string; student_id: string };

export default async function AdminInvoicesPage() {
  const supabase = await createClient();
  const [invRes, enrRes, classRes, profRes] = await Promise.all([
    supabase.from("invoices").select("id,amount,status,paid_at,enrollment_id").order("created_at", { ascending: false }),
    supabase.from("enrollments").select("id,class_id,student_id"),
    supabase.from("classes").select("id,name"),
    supabase.from("profiles").select("id,full_name"),
  ]);

  const invoices = (invRes.data ?? []) as Invoice[];
  const enrollment = new Map(((enrRes.data ?? []) as Enrollment[]).map((e) => [e.id, e]));
  const className = new Map(((classRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));
  const studentName = new Map(((profRes.data ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]));

  const unpaidTotal = invoices.filter((i) => i.status === "unpaid").reduce((s, i) => s + i.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Invoices</h1>
      <p className="-mt-3 text-sm text-muted">
        Outstanding (unpaid): <span className="font-semibold text-navy">{formatIDR(unpaidTotal)}</span>
      </p>

      <Card>
        <CardTitle>All invoices</CardTitle>
        {invoices.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No invoices yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Student</th>
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Amount</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Paid at (WIB)</th>
                  <th className="py-2 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const enr = enrollment.get(inv.enrollment_id);
                  return (
                    <tr key={inv.id} className="border-b border-cloud/60">
                      <td className="py-2 font-medium text-navy">
                        {enr ? studentName.get(enr.student_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-muted">
                        {enr ? className.get(enr.class_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-navy">{formatIDR(inv.amount)}</td>
                      <td className="py-2">
                        <StatusBadge status={inv.status} />
                      </td>
                      <td className="py-2 text-muted">
                        {inv.paid_at ? formatDateTimeWIB(inv.paid_at) : "—"}
                      </td>
                      <td className="py-2">
                        {inv.status === "unpaid" ? (
                          <form action={markPaid}>
                            <input type="hidden" name="invoice_id" value={inv.id} />
                            <button
                              type="submit"
                              className="rounded-card bg-success/10 px-3 py-1 text-xs font-medium text-success hover:bg-success/20"
                            >
                              Mark paid
                            </button>
                          </form>
                        ) : (
                          <form action={markUnpaid}>
                            <input type="hidden" name="invoice_id" value={inv.id} />
                            <button
                              type="submit"
                              title="Paid by mistake? Put this invoice back to unpaid."
                              className="rounded-card border border-cloud px-3 py-1 text-xs font-medium text-muted transition-colors hover:border-destructive/40 hover:bg-destructive/5 hover:text-destructive"
                            >
                              Mark unpaid
                            </button>
                          </form>
                        )}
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
