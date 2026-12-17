import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { formatDateTimeWIB, formatHours, formatMonth } from "@/lib/format";

type Lesson = { id: string; starts_at: string; ends_at: string; status: string };
type Logbook = { id: string; month: string; status: string };
type Entry = {
  id: string;
  logbook_id: string;
  lesson_id: string;
  topic: string;
  activities: string;
  observation: string;
  recommendation: string;
};

export default async function StudentClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // RLS only returns the class if the student has paid for it.
  const { data: cls } = await supabase
    .from("classes")
    .select("id,name,tutor_id,description,image_url")
    .eq("id", id)
    .maybeSingle();

  if (!cls) {
    return (
      <div className="flex flex-col gap-4">
        <Link href="/student/classes" className="text-sm text-muted hover:underline">
          ← My classes
        </Link>
        <Card>
          <CardTitle>Class locked</CardTitle>
          <p className="mt-1 text-sm text-muted">
            You don&apos;t have access to this class yet. Pay your invoice to unlock the schedule
            and logbooks.
          </p>
          <Link href="/student/invoices" className="mt-3 inline-block text-sm text-navy hover:underline">
            Go to invoices →
          </Link>
        </Card>
      </div>
    );
  }
  const klass = cls as {
    id: string;
    name: string;
    tutor_id: string;
    description: string | null;
    image_url: string | null;
  };

  const { data: tutorRow } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", klass.tutor_id)
    .maybeSingle();
  const tutorName = (tutorRow as { full_name: string } | null)?.full_name ?? "—";

  const [balanceRes, lessonsRes, logbooksRes] = await Promise.all([
    supabase.from("enrollment_balances").select("hours_remaining,hours_purchased").eq("class_id", id).maybeSingle(),
    supabase.from("lessons").select("id,starts_at,ends_at,status").eq("class_id", id).order("starts_at"),
    supabase.from("logbooks").select("id,month,status").eq("class_id", id).eq("status", "approved").order("month", { ascending: false }),
  ]);

  const balance = balanceRes.data as { hours_remaining: number; hours_purchased: number } | null;
  const lessons = (lessonsRes.data ?? []) as Lesson[];
  const logbooks = (logbooksRes.data ?? []) as Logbook[];

  const entriesRes = logbooks.length
    ? await supabase
        .from("logbook_entries")
        .select("id,logbook_id,lesson_id,topic,activities,observation,recommendation")
        .in("logbook_id", logbooks.map((l) => l.id))
    : { data: [] };
  const entries = (entriesRes.data ?? []) as Entry[];
  const lessonTime = new Map(lessons.map((l) => [l.id, l.starts_at]));
  const entriesByLogbook = new Map<string, Entry[]>();
  for (const e of entries) {
    const arr = entriesByLogbook.get(e.logbook_id) ?? [];
    arr.push(e);
    entriesByLogbook.set(e.logbook_id, arr);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/student/classes" className="text-sm text-muted hover:underline">
          ← My classes
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-navy">{klass.name}</h1>
        <p className="mt-1 text-sm text-muted">
          Tutor: <span className="font-medium text-navy">{tutorName}</span>
        </p>
      </div>

      {(klass.image_url || klass.description) && (
        <Card className="flex flex-col gap-4 sm:flex-row">
          {klass.image_url && (
            <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-card sm:h-28 sm:w-48">
              <Image src={klass.image_url} alt="" fill sizes="192px" className="object-cover" />
            </div>
          )}
          {klass.description && (
            <p className="max-w-prose text-sm text-muted">{klass.description}</p>
          )}
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 sm:max-w-md">
        <StatCard label="Hours left" value={balance ? formatHours(balance.hours_remaining) : "—"} />
        <StatCard label="Hours bought" value={balance ? formatHours(balance.hours_purchased) : "—"} />
      </div>

      <Card>
        <CardTitle>Schedule</CardTitle>
        {lessons.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No lessons scheduled yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Starts (WIB)</th>
                  <th className="py-2 font-medium">Duration</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((l) => {
                  const hours =
                    (new Date(l.ends_at).getTime() - new Date(l.starts_at).getTime()) / 3600000;
                  return (
                    <tr key={l.id} className="border-b border-cloud/60">
                      <td className="py-2 text-navy">{formatDateTimeWIB(l.starts_at)}</td>
                      <td className="py-2 text-muted">{formatHours(hours)} hours</td>
                      <td className="py-2">
                        <StatusBadge status={l.status} />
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
        <CardTitle>Approved logbooks</CardTitle>
        {logbooks.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No approved logbooks yet.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-5">
            {logbooks.map((lb) => (
              <div key={lb.id}>
                <h3 className="font-semibold text-navy">{formatMonth(lb.month)}</h3>
                <div className="mt-2 flex flex-col gap-3">
                  {(entriesByLogbook.get(lb.id) ?? []).map((e) => (
                    <div key={e.id} className="rounded-card border border-cloud p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium text-navy">{e.topic}</h4>
                        {lessonTime.get(e.lesson_id) && (
                          <span className="text-xs text-muted">
                            {formatDateTimeWIB(lessonTime.get(e.lesson_id)!)}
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
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
