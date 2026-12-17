import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { ScheduleLessonForm } from "@/components/tutor/ScheduleLessonForm";
import { cancelLesson } from "./actions";
import { formatDateTimeWIB, formatHours } from "@/lib/format";
import { lessonDisplayStatus } from "@/lib/lessons";

type Lesson = { id: string; class_id: string; starts_at: string; ends_at: string; status: string };

export default async function TutorSchedulePage() {
  const supabase = await createClient();
  const [classesRes, lessonsRes] = await Promise.all([
    supabase.from("classes").select("id,name").order("name"),
    supabase.from("lessons").select("id,class_id,starts_at,ends_at,status").order("starts_at"),
  ]);

  const classes = (classesRes.data ?? []) as { id: string; name: string }[];
  const lessons = (lessonsRes.data ?? []) as Lesson[];
  const className = new Map(classes.map((c) => [c.id, c.name]));

  // Marks which lessons are still in the future, so it must be read per request
  // rather than captured into a prerendered shell. See the note in the tutor
  // overview page.
  await io();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Schedule</h1>

      <Card>
        <CardTitle>Schedule a lesson</CardTitle>
        <p className="mb-4 mt-1 text-sm text-muted">
          Times are in WIB (UTC+7). Lessons can&apos;t overlap another of your lessons.
        </p>
        <ScheduleLessonForm classes={classes} />
      </Card>

      <Card>
        <CardTitle>Your lessons</CardTitle>
        {lessons.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No lessons scheduled yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Starts (WIB)</th>
                  <th className="py-2 font-medium">Ends (WIB)</th>
                  <th className="py-2 font-medium">Hours</th>
                  <th className="py-2 font-medium">Status</th>
                  <th className="py-2 font-medium"></th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((l) => {
                  const hours = (new Date(l.ends_at).getTime() - new Date(l.starts_at).getTime()) / 3600000;
                  const isUpcoming = new Date(l.starts_at).getTime() > now;
                  return (
                    <tr key={l.id} className="border-b border-cloud/60">
                      <td className="py-2 font-medium text-navy">{className.get(l.class_id) ?? "—"}</td>
                      <td className="py-2 text-navy">{formatDateTimeWIB(l.starts_at)}</td>
                      <td className="py-2 text-muted">{formatDateTimeWIB(l.ends_at)}</td>
                      <td className="py-2 text-muted">{formatHours(hours)}</td>
                      <td className="py-2">
                        <StatusBadge status={lessonDisplayStatus(l.status, l.ends_at, now)} />
                      </td>
                      <td className="py-2 text-right">
                        {l.status === "scheduled" && isUpcoming && (
                          <form action={cancelLesson}>
                            <input type="hidden" name="lesson_id" value={l.id} />
                            <button
                              type="submit"
                              className="rounded-card border border-cloud px-3 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
                            >
                              Cancel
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
