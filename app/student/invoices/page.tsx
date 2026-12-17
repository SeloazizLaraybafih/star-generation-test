import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { payInvoice } from "@/app/student/invoices/actions";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";

type Catalog = { id: string; name: string };
type Balance = { enrollment_id: string; class_id: string };
type Invoice = {
  id: string;
  enrollment_id: string;
  amount: number;
  status: string;
  paid_at: string | null;
};

export default async function StudentInvoicesPage() {
  const supabase = await createClient();
  const [catalogRes, balancesRes, invoicesRes] = await Promise.all([
    supabase.rpc("class_catalog"),
    supabase.from("enrollment_balances").select("enrollment_id,class_id"),
    supabase
      .from("invoices")
      .select("id,enrollment_id,amount,status,paid_at")
      .order("created_at", { ascending: false }),
  ]);

  const catalog = (catalogRes.data ?? []) as Catalog[];
  const balances = (balancesRes.data ?? []) as Balance[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];

  const nameOf = new Map(catalog.map((c) => [c.id, c.name]));
  const classOf = new Map(balances.map((b) => [b.enrollment_id, b.class_id]));
  const classNameFor = (enrollmentId: string) =>
    nameOf.get(classOf.get(enrollmentId) ?? "") ?? "—";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Invoices</h1>

      <Card>
        <CardTitle>Your invoices</CardTitle>
        {invoices.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No invoices yet. Enroll in a class to get one.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Amount</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium">Paid (WIB)</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-b border-cloud/60">
                    <td className="py-2 font-medium text-navy">{classNameFor(inv.enrollment_id)}</td>
                    <td className="py-2 text-navy">{formatIDR(inv.amount)}</td>
                    <td className="py-2">
                      <StatusBadge status={inv.status} />
                    </td>
                    <td className="py-2 text-muted">
                      {inv.paid_at ? formatDateTimeWIB(inv.paid_at) : "—"}
                    </td>
                    <td className="py-2 text-right">
                      {inv.status !== "paid" && (
                        <form action={payInvoice}>
                          <input type="hidden" name="invoice_id" value={inv.id} />
                          <button
                            type="submit"
                            className="rounded-card bg-gold px-3 py-1 text-xs font-medium text-navy hover:bg-gold/90"
                          >
                            Pay now
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
