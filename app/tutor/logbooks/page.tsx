import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { CreateLogbookForm } from "@/components/tutor/CreateLogbookForm";
import { formatMonth } from "@/lib/format";

type Logbook = { id: string; class_id: string; month: string; status: string };

export default async function TutorLogbooksPage() {
  const supabase = await createClient();
  const [classesRes, lbRes] = await Promise.all([
    supabase.from("classes").select("id,name").order("name"),
    supabase.from("logbooks").select("id,class_id,month,status").order("month", { ascending: false }),
  ]);

  const classes = (classesRes.data ?? []) as { id: string; name: string }[];
  const logbooks = (lbRes.data ?? []) as Logbook[];
  const className = new Map(classes.map((c) => [c.id, c.name]));

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Logbooks</h1>

      <Card>
        <CardTitle>Start a monthly logbook</CardTitle>
        <p className="mb-4 mt-1 text-sm text-muted">
          One logbook per class per month. Add an entry for each lesson that has ended.
        </p>
        <CreateLogbookForm classes={classes} />
      </Card>

      <Card>
        <CardTitle>Your logbooks</CardTitle>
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
                      <Link href={`/tutor/logbooks/${lb.id}`} className="text-sm text-navy hover:underline">
                        Open →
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
