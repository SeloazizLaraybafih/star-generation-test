import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { AddEntryForm } from "@/components/tutor/AddEntryForm";
import { submitLogbook } from "../actions";
import { formatIDR, formatDateTimeWIB, formatHours, formatMonth, wibMonthKey } from "@/lib/format";

type Entry = {
  id: string;
  lesson_id: string;
  topic: string;
  activities: string;
  observation: string;
  recommendation: string;
};
type Lesson = { id: string; starts_at: string; ends_at: string; status: string };

export default async function TutorLogbookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: lb } = await supabase
    .from("logbooks")
    .select("id,class_id,month,status")
    .eq("id", id)
    .maybeSingle();
  if (!lb) notFound();
  const logbook = lb as { id: string; class_id: string; month: string; status: string };

  const [classRes, entriesRes, lessonsRes, previewRes] = await Promise.all([
    supabase.from("classes").select("name").eq("id", logbook.class_id).maybeSingle(),
    supabase
      .from("logbook_entries")
      .select("id,lesson_id,topic,activities,observation,recommendation")
      .eq("logbook_id", id),
    supabase
      .from("lessons")
      .select("id,starts_at,ends_at,status")
      .eq("class_id", logbook.class_id)
      .eq("status", "scheduled")
      .lte("ends_at", new Date().toISOString()),
    supabase.rpc("preview_logbook_earnings", { p_logbook_id: id }),
  ]);

  const className = (classRes.data as { name: string } | null)?.name ?? "Class";
  const entries = (entriesRes.data ?? []) as Entry[];
  const endedLessons = (lessonsRes.data ?? []) as Lesson[];
  const preview = (previewRes.data ?? [])[0] as { lesson_count: number; total_amount: number } | undefined;

  const monthKey = logbook.month.slice(0, 7);
  const usedLessonIds = new Set(entries.map((e) => e.lesson_id));
  const lessonById = new Map(endedLessons.map((l) => [l.id, l]));

  // Lessons that ended in this logbook's WIB month and don't yet have an entry.
  const eligible = endedLessons
    .filter((l) => wibMonthKey(l.starts_at) === monthKey && !usedLessonIds.has(l.id))
    .map((l) => {
      const hours = (new Date(l.ends_at).getTime() - new Date(l.starts_at).getTime()) / 3600000;
      return { id: l.id, label: `${formatDateTimeWIB(l.starts_at)} · ${formatHours(hours)}h` };
    });

  const isDraft = logbook.status === "draft";

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/tutor/logbooks" className="text-sm text-muted hover:underline">
          ← Logbooks
        </Link>
        <div className="mt-1 flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy">
            {className} · {formatMonth(logbook.month)}
          </h1>
          <StatusBadge status={logbook.status} />
        </div>
      </div>

      {/* Add entry (draft only) */}
      {isDraft && (
        <Card>
          <CardTitle>Add a lesson entry</CardTitle>
          <p className="mb-4 mt-1 text-sm text-muted">
            Only lessons that have ended in this month can be logged.
          </p>
          <AddEntryForm logbookId={logbook.id} lessons={eligible} />
        </Card>
      )}

      {/* Entries */}
      <Card>
        <CardTitle>Entries ({entries.length})</CardTitle>
        {entries.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No entries yet.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-4">
            {entries.map((e) => {
              const lesson = lessonById.get(e.lesson_id);
              return (
                <div key={e.id} className="rounded-card border border-cloud p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-navy">{e.topic}</h3>
                    {lesson && (
                      <span className="text-xs text-muted">{formatDateTimeWIB(lesson.starts_at)}</span>
                    )}
                  </div>
                  <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs font-medium text-muted">Activities</dt>
                      <dd className="text-navy">{e.activities}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">Observation</dt>
                      <dd className="text-navy">{e.observation}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-muted">Recommendation</dt>
                      <dd className="text-navy">{e.recommendation}</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Submit / status */}
      <Card>
        <CardTitle>Finalise</CardTitle>
        {isDraft ? (
          <div className="mt-2">
            <p className="mb-3 text-sm text-muted">
              When the month is complete, submit the logbook for admin approval. You can&apos;t
              edit it while it&apos;s under review.
            </p>
            {entries.length === 0 ? (
              <p className="text-sm text-muted">Add at least one entry before submitting.</p>
            ) : (
              <form action={submitLogbook}>
                <input type="hidden" name="logbook_id" value={logbook.id} />
                <Button type="submit">Submit for approval</Button>
              </form>
            )}
          </div>
        ) : logbook.status === "submitted" ? (
          <p className="mt-2 text-sm text-muted">
            Submitted — waiting for admin approval. Expected earnings:{" "}
            <span className="font-semibold text-navy">{formatIDR(preview?.total_amount ?? 0)}</span>.
          </p>
        ) : (
          <p className="mt-2 text-sm text-success">
            Approved — you earned{" "}
            <span className="font-semibold">{formatIDR(preview?.total_amount ?? 0)}</span> for this logbook.
          </p>
        )}
      </Card>
    </div>
  );
}
