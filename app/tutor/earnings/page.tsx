import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";

type Earning = { id: string; lesson_id: string; amount: number; created_at: string };

export default async function TutorEarningsPage() {
  const supabase = await createClient();
  const { data: earnRows } = await supabase
    .from("earnings")
    .select("id,lesson_id,amount,created_at")
    .order("created_at", { ascending: false });
  const earnings = (earnRows ?? []) as Earning[];

  const lessonIds = earnings.map((e) => e.lesson_id);
  const lessonsRes = lessonIds.length
    ? await supabase.from("lessons").select("id,class_id,starts_at").in("id", lessonIds)
    : { data: [] };
  const lessons = (lessonsRes.data ?? []) as { id: string; class_id: string; starts_at: string }[];
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  const classIds = [...new Set(lessons.map((l) => l.class_id))];
  const classesRes = classIds.length
    ? await supabase.from("classes").select("id,name").in("id", classIds)
    : { data: [] };
  const className = new Map(((classesRes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));

  const total = earnings.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Earnings</h1>

      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <StatCard label="Total earned" value={formatIDR(total)} />
        <StatCard label="Lessons paid" value={earnings.length} />
      </div>

      <Card>
        <CardTitle>Per lesson</CardTitle>
        {earnings.length === 0 ? (
          <p className="mt-2 text-sm text-muted">
            No earnings yet. You&apos;re paid once a logbook is approved by the admin.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Lesson (WIB)</th>
                  <th className="py-2 font-medium">Amount</th>
                </tr>
              </thead>
              <tbody>
                {earnings.map((e) => {
                  const lesson = lessonById.get(e.lesson_id);
                  return (
                    <tr key={e.id} className="border-b border-cloud/60">
                      <td className="py-2 font-medium text-navy">
                        {lesson ? className.get(lesson.class_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 text-muted">
                        {lesson ? formatDateTimeWIB(lesson.starts_at) : "—"}
                      </td>
                      <td className="py-2 text-navy">{formatIDR(e.amount)}</td>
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
