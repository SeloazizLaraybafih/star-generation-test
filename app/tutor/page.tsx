import Link from "next/link";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatCard } from "@/components/ui/StatCard";
import { formatIDR } from "@/lib/format";

export default async function TutorOverview() {
  const supabase = await createClient();
  const [classesRes, lessonsRes, logbooksRes, earningsRes] = await Promise.all([
    supabase.from("classes").select("id", { count: "exact", head: true }),
    supabase.from("lessons").select("starts_at,status"),
    supabase.from("logbooks").select("status"),
    supabase.from("earnings").select("amount"),
  ]);

  const lessons = (lessonsRes.data ?? []) as { starts_at: string; status: string }[];
  const logbooks = (logbooksRes.data ?? []) as { status: string }[];
  const earnings = (earningsRes.data ?? []) as { amount: number }[];

  // "Upcoming" is relative to the current request, so the clock read must stay
  // out of any prerendered shell. await io() marks the IO that follows; it
  // resolves immediately while Cache Components is off. The rule below guards
  // against unstable re-renders, which cannot happen in a Server Component.
  await io();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const upcoming = lessons.filter((l) => l.status === "scheduled" && new Date(l.starts_at).getTime() > now).length;
  const drafts = logbooks.filter((l) => l.status === "draft").length;
  const submitted = logbooks.filter((l) => l.status === "submitted").length;
  const total = earnings.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Tutor overview</h1>

      <div className="stagger grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Assigned classes" value={classesRes.count ?? 0} />
        <StatCard label="Upcoming lessons" value={upcoming} />
        <StatCard label="Draft logbooks" value={drafts} hint={`${submitted} awaiting approval`} />
        <StatCard label="Total earned" value={formatIDR(total)} />
      </div>

      <Card>
        <CardTitle>Jump to</CardTitle>
        <div className="mt-2 flex flex-wrap gap-3 text-sm">
          <Link href="/tutor/schedule" className="text-navy underline-offset-2 hover:underline">
            Schedule lessons →
          </Link>
          <Link href="/tutor/logbooks" className="text-navy underline-offset-2 hover:underline">
            Write logbooks →
          </Link>
          <Link href="/tutor/earnings" className="text-navy underline-offset-2 hover:underline">
            View earnings →
          </Link>
        </div>
      </Card>
    </div>
  );
}
