import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/StatusBadge";
import { formatIDR, formatDateTimeWIB, formatHours, formatMonth } from "@/lib/format";
import { approveLogbook, rejectLogbook } from "../actions";

type Entry = {
  id: string;
  lesson_id: string;
  topic: string;
  activities: string;
  observation: string;
  recommendation: string;
};

export default async function LogbookDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: lb } = await supabase
    .from("logbooks")
    .select("id,class_id,month,status,approved_at")
    .eq("id", id)
    .maybeSingle();
  if (!lb) notFound();
  const logbook = lb as { id: string; class_id: string; month: string; status: string; approved_at: string | null };

  const [classRes, entriesRes, previewRes] = await Promise.all([
    supabase.from("classes").select("name,tutor_id").eq("id", logbook.class_id).maybeSingle(),
    supabase
      .from("logbook_entries")
      .select("id,lesson_id,topic,activities,observation,recommendation")
      .eq("logbook_id", id),
    supabase.rpc("preview_logbook_earnings", { p_logbook_id: id }),
  ]);

  const cls = classRes.data as { name: string; tutor_id: string } | null;
  const entries = (entriesRes.data ?? []) as Entry[];
  const preview = (previewRes.data ?? [])[0] as { lesson_count: number; total_amount: number } | undefined;

  const tutorRes = cls
    ? await supabase.from("profiles").select("full_name").eq("id", cls.tutor_id).maybeSingle()
    : { data: null };
  const tutorName = (tutorRes.data as { full_name: string } | null)?.full_name ?? "—";

  const lessonsRes = entries.length
    ? await supabase.from("lessons").select("id,starts_at,ends_at").in("id", entries.map((e) => e.lesson_id))
    : { data: [] };
  const lessonById = new Map(
    ((lessonsRes.data ?? []) as { id: string; starts_at: string; ends_at: string }[]).map((l) => [l.id, l]),
  );

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/logbooks" className="text-sm text-muted hover:underline">
          ← Logbooks
        </Link>
        <div className="mt-1 flex items-center gap-3">
          <h1 className="text-2xl font-bold text-navy">
            {cls?.name ?? "Logbook"} · {formatMonth(logbook.month)}
          </h1>
          <StatusBadge status={logbook.status} />
        </div>
        <p className="mt-1 text-sm text-muted">Tutor: {tutorName}</p>
      </div>

      {/* Earnings preview + approval */}
      <Card>
        <CardTitle>Tutor earnings for this logbook</CardTitle>
        <div className="mt-2 flex items-end gap-6">
          <div>
            <p className="text-2xl font-bold text-navy">{formatIDR(preview?.total_amount ?? 0)}</p>
            <p className="text-xs text-muted">{preview?.lesson_count ?? 0} lesson(s)</p>
          </div>
        </div>

        <div className="mt-4">
          {logbook.status === "submitted" ? (
            <div className="flex gap-3">
              <form action={approveLogbook}>
                <input type="hidden" name="logbook_id" value={logbook.id} />
                <Button type="submit" variant="primary">
                  Approve &amp; pay tutor
                </Button>
              </form>
              <form action={rejectLogbook}>
                <input type="hidden" name="logbook_id" value={logbook.id} />
                <Button type="submit" variant="secondary">
                  Send back to tutor
                </Button>
              </form>
            </div>
          ) : logbook.status === "approved" ? (
            <p className="text-sm text-success">
              Approved{logbook.approved_at ? ` on ${formatDateTimeWIB(logbook.approved_at)}` : ""} — read-only.
            </p>
          ) : (
            <p className="text-sm text-muted">
              Waiting for the tutor to finalise and submit this logbook.
            </p>
          )}
        </div>
      </Card>

      {/* Entries */}
      <Card>
        <CardTitle>Entries ({entries.length})</CardTitle>
        {entries.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No entries in this logbook.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-4">
            {entries.map((e) => {
              const lesson = lessonById.get(e.lesson_id);
              const hours = lesson
                ? (new Date(lesson.ends_at).getTime() - new Date(lesson.starts_at).getTime()) / 3600000
                : 0;
              return (
                <div key={e.id} className="rounded-card border border-cloud p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-navy">{e.topic}</h3>
                    {lesson && (
                      <span className="text-xs text-muted">
                        {formatDateTimeWIB(lesson.starts_at)} · {formatHours(hours)}h
                      </span>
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
    </div>
  );
}
