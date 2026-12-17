import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { StatusBadge } from "@/components/StatusBadge";
import { EnrollForm } from "@/components/student/EnrollForm";
import { formatDateTimeWIB, formatHours, formatIDR, formatMonth } from "@/lib/format";
import { lessonDisplayStatus } from "@/lib/lessons";
import type { CatalogClass } from "@/lib/types";

function BackLink() {
  return (
    <Link href="/student/classes" className="text-sm text-muted hover:underline">
      ← My classes
    </Link>
  );
}

/**
 * Cover, name, tutor and description. Shared by the "browsing before enrolling"
 * view and the enrolled view, so a class looks the same before and after paying.
 * Availability is hidden once enrolled, where price and seats are just noise.
 */
function ClassHero({
  entry,
  showAvailability = true,
}: {
  entry: CatalogClass;
  showAvailability?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row">
      {entry.image_url ? (
        <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-card sm:h-36 sm:w-56">
          <Image
            src={entry.image_url}
            alt=""
            fill
            sizes="(max-width: 640px) 100vw, 224px"
            className="object-cover"
            priority
          />
        </div>
      ) : (
        <div className="flex h-44 w-full shrink-0 items-center justify-center rounded-card bg-navy/5 text-4xl sm:h-36 sm:w-56">
          <span aria-hidden>★</span>
        </div>
      )}

      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold text-navy">{entry.name}</h1>
        <p className="mt-1 text-sm text-muted">
          Tutor: <span className="font-medium text-navy">{entry.tutor_name ?? "—"}</span>
        </p>
        {entry.description && (
          <p className="mt-3 max-w-prose text-sm leading-relaxed text-muted">
            {entry.description}
          </p>
        )}
        {showAvailability && (
          <p className="mt-3 text-sm text-muted">
            {entry.student_rate !== null && (
              <span className="font-semibold text-navy">
                {formatIDR(entry.student_rate)} / hour
              </span>
            )}
            {entry.student_rate !== null && " · "}
            {entry.seats_left > 0
              ? `${entry.seats_left} of ${entry.capacity} seat${entry.capacity === 1 ? "" : "s"} left`
              : "Full"}
          </p>
        )}
      </div>
    </div>
  );
}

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

  const [catalogRes, clsRes] = await Promise.all([
    // SECURITY DEFINER, so it returns every class -- including ones this
    // student has not enrolled in and therefore cannot read directly.
    supabase.rpc("class_catalog"),
    // RLS only returns the class row once the student has paid for it, so this
    // doubles as the access check. The display fields come from the catalogue.
    supabase.from("classes").select("id").eq("id", id).maybeSingle(),
  ]);

  const entry = ((catalogRes.data ?? []) as CatalogClass[]).find((c) => c.id === id);
  if (!entry) notFound();

  const hasAccess = clsRes.data !== null;

  // No class row means the student has not paid for this class yet. Either they
  // are browsing it (-> enrol here) or they enrolled and owe an invoice
  // (-> send them to pay). Both get the catalogue view rather than a dead end.
  if (!hasAccess) {
    return (
      <div className="flex flex-col gap-6">
        <BackLink />
        <ClassHero entry={entry} />
        <Card>
          {entry.already_enrolled ? (
            <>
              <CardTitle>Payment pending</CardTitle>
              <p className="mt-1 text-sm text-muted">
                You&apos;re enrolled in this class. Pay your invoice to unlock the schedule and
                logbooks.
              </p>
              <Link
                href="/student/invoices"
                className="mt-3 inline-block text-sm font-medium text-navy hover:underline"
              >
                Go to invoices →
              </Link>
            </>
          ) : entry.seats_left > 0 ? (
            <>
              <CardTitle>Enroll</CardTitle>
              <p className="mt-1 mb-3 text-sm text-muted">
                Choose how many hours to buy. We&apos;ll raise an invoice you can pay right away.
              </p>
              <EnrollForm classId={entry.id} />
            </>
          ) : (
            <>
              <CardTitle>Class full</CardTitle>
              <p className="mt-1 text-sm text-muted">
                There are no seats left in this class right now.
              </p>
            </>
          )}
        </Card>
      </div>
    );
  }

  const [balanceRes, lessonsRes, logbooksRes] = await Promise.all([
    supabase.from("enrollment_balances").select("hours_remaining,hours_purchased,hours_used").eq("class_id", id).maybeSingle(),
    supabase.from("lessons").select("id,starts_at,ends_at,status").eq("class_id", id).order("starts_at"),
    supabase.from("logbooks").select("id,month,status").eq("class_id", id).eq("status", "approved").order("month", { ascending: false }),
  ]);

  // "Completed" is derived from the clock, so keep the read out of any
  // prerendered shell (see the note in the tutor overview page).
  await io();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const balance = balanceRes.data as {
    hours_remaining: number;
    hours_purchased: number;
    hours_used: number;
  } | null;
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
      <BackLink />
      <ClassHero entry={entry} showAvailability={false} />

      <div>
        <div className="stagger grid grid-cols-3 gap-4 sm:max-w-xl">
          <StatCard label="Hours bought" value={balance ? formatHours(balance.hours_purchased) : "—"} />
          <StatCard label="Hours used" value={balance ? formatHours(balance.hours_used) : "—"} />
          <StatCard label="Hours left" value={balance ? formatHours(balance.hours_remaining) : "—"} />
        </div>
        <p className="mt-2 text-xs text-muted">
          Hours are only used once a lesson has finished. Lessons still to come don&apos;t count
          against your balance yet.
        </p>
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
                        <StatusBadge status={lessonDisplayStatus(l.status, l.ends_at, now)} />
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
