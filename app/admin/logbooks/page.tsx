import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { ReviewQueue, type PendingLogbook } from "@/components/admin/ReviewQueue";
import { formatMonth } from "@/lib/format";

type Logbook = { id: string; class_id: string; month: string; status: string };

export default async function AdminLogbooksPage() {
  const supabase = await createClient();
  const [lbRes, classRes] = await Promise.all([
    supabase.from("logbooks").select("id,class_id,month,status").order("month", { ascending: false }),
    supabase.from("classes").select("id,name"),
  ]);

  const logbooks = (lbRes.data ?? []) as Logbook[];
  const className = new Map(((classRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));

  const submitted = logbooks.filter((l) => l.status === "submitted");
  const awaiting = submitted.length;

  // Preview each pending payout so the whole month can be approved in one pass.
  const pending: PendingLogbook[] = await Promise.all(
    submitted.map(async (lb) => {
      const { data } = await supabase.rpc("preview_logbook_earnings", { p_logbook_id: lb.id });
      const p = (data ?? [])[0] as { lesson_count: number; total_amount: number } | undefined;
      return {
        id: lb.id,
        className: className.get(lb.class_id) ?? "—",
        month: lb.month,
        lessonCount: Number(p?.lesson_count ?? 0),
        amount: Number(p?.total_amount ?? 0),
      };
    }),
  );

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Logbooks</h1>
      <p className="-mt-3 text-sm text-muted">
        Awaiting your approval: <span className="font-semibold text-navy">{awaiting}</span>
      </p>

      {pending.length > 0 && (
        <Card>
          <CardTitle>Needs review ({pending.length})</CardTitle>
          <p className="mt-1 text-xs text-muted">
            Each payout is shown before you approve. Tick the ones you&apos;re happy with and
            approve them together.
          </p>
          <ReviewQueue items={pending} />
        </Card>
      )}

      <Card>
        <CardTitle>All logbooks</CardTitle>
        {logbooks.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No logbooks yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Month</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {logbooks.map((lb) => (
                  <tr key={lb.id} className="border-b border-cloud/60">
                    <td className="py-2 font-medium text-navy">{className.get(lb.class_id) ?? "—"}</td>
                    <td className="py-2 text-muted">{formatMonth(lb.month)}</td>
                    <td className="py-2">
                      <StatusBadge status={lb.status} />
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/admin/logbooks/${lb.id}`} className="text-sm text-navy hover:underline">
                        Review →
                      </Link>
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
