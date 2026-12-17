import Link from "next/link";
import { notFound } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { ClassForm } from "@/components/admin/ClassForm";
import { updateClass } from "../actions";
import { formatIDR, formatDateTimeWIB, formatHours, formatMonth } from "@/lib/format";
import { lessonDisplayStatus } from "@/lib/lessons";

type Balance = {
  enrollment_id: string;
  student_id: string;
  hours_purchased: number;
  hours_remaining: number;
};

export default async function ClassDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [classRes, rateRes, tutorsRes] = await Promise.all([
    supabase.from("classes").select("id,name,capacity,tutor_id,description,image_url").eq("id", id).maybeSingle(),
    supabase.from("class_rates").select("student_rate,tutor_rate").eq("class_id", id).maybeSingle(),
    supabase.from("profiles").select("id,full_name").eq("role", "tutor").order("full_name"),
  ]);

  const cls = classRes.data as {
    id: string;
    name: string;
    capacity: number;
    tutor_id: string;
    description: string | null;
    image_url: string | null;
  } | null;
  if (!cls) notFound();
  const rate = rateRes.data as { student_rate: number; tutor_rate: number } | null;
  const tutors = (tutorsRes.data ?? []) as { id: string; full_name: string }[];

  const [enrollRes, lessonsRes, logbooksRes, profilesRes] = await Promise.all([
    supabase.from("enrollment_balances").select("enrollment_id,student_id,hours_purchased,hours_remaining").eq("class_id", id),
    supabase.from("lessons").select("id,starts_at,ends_at,status").eq("class_id", id).order("starts_at"),
    supabase.from("logbooks").select("id,month,status").eq("class_id", id).order("month", { ascending: false }),
    supabase.from("profiles").select("id,full_name"),
  ]);

  const balances = (enrollRes.data ?? []) as Balance[];
  const lessons = (lessonsRes.data ?? []) as { id: string; starts_at: string; ends_at: string; status: string }[];

  // "Completed" is derived from the clock (see lib/lessons.ts).
  await io();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const logbooks = (logbooksRes.data ?? []) as { id: string; month: string; status: string }[];
  const nameOf = new Map(((profilesRes.data ?? []) as { id: string; full_name: string }[]).map((p) => [p.id, p.full_name]));

  const invoicesRes = await supabase
    .from("invoices")
    .select("enrollment_id,status")
    .in("enrollment_id", balances.map((b) => b.enrollment_id).length ? balances.map((b) => b.enrollment_id) : ["00000000-0000-0000-0000-000000000000"]);
  const invoiceStatus = new Map(((invoicesRes.data ?? []) as { enrollment_id: string; status: string }[]).map((i) => [i.enrollment_id, i.status]));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/classes" className="text-sm text-muted hover:underline">
          ← Classes
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-navy">{cls.name}</h1>
      </div>

      <Card>
        <CardTitle>Edit class</CardTitle>
        <p className="mb-4 mt-1 text-sm text-muted">
          Changing rates only affects new enrollments — students who already paid keep their price.
          Capacity can&apos;t drop below the number already enrolled.
        </p>
        <ClassForm
          action={updateClass.bind(null, cls.id)}
          tutors={tutors}
          submitLabel="Save changes"
          defaults={{
            name: cls.name,
            description: cls.description,
            image_url: cls.image_url,
            student_rate: rate?.student_rate,
            tutor_rate: rate?.tutor_rate,
            capacity: cls.capacity,
            tutor_id: cls.tutor_id,
          }}
        />
      </Card>

      <Card>
        <CardTitle>Students ({balances.length} / {cls.capacity})</CardTitle>
        {balances.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No students enrolled yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Student</th>
                  <th className="py-2 font-medium">Hours bought</th>
                  <th className="py-2 font-medium">Hours left</th>
                  <th className="py-2 font-medium">Invoice</th>
                </tr>
              </thead>
              <tbody>
                {balances.map((b) => (
                  <tr key={b.enrollment_id} className="border-b border-cloud/60">
                    <td className="py-2 font-medium text-navy">{nameOf.get(b.student_id) ?? "—"}</td>
                    <td className="py-2 text-muted">{formatHours(b.hours_purchased)}</td>
                    <td className="py-2 text-muted">{formatHours(b.hours_remaining)}</td>
                    <td className="py-2">
                      <StatusBadge status={invoiceStatus.get(b.enrollment_id) ?? "unpaid"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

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
                  <th className="py-2 font-medium">Ends (WIB)</th>
                  <th className="py-2 font-medium">Hours</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {lessons.map((l) => {
                  const hours = (new Date(l.ends_at).getTime() - new Date(l.starts_at).getTime()) / 3600000;
                  return (
                    <tr key={l.id} className="border-b border-cloud/60">
                      <td className="py-2 text-navy">{formatDateTimeWIB(l.starts_at)}</td>
                      <td className="py-2 text-muted">{formatDateTimeWIB(l.ends_at)}</td>
                      <td className="py-2 text-muted">{formatHours(hours)}</td>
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
        <CardTitle>Logbooks</CardTitle>
        {logbooks.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No logbooks yet.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {logbooks.map((lb) => (
              <li key={lb.id} className="flex items-center justify-between border-b border-cloud/60 pb-2">
                <Link href={`/admin/logbooks/${lb.id}`} className="font-medium text-navy hover:underline">
                  {formatMonth(lb.month)}
                </Link>
                <StatusBadge status={lb.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>

      {rate && (
        <p className="text-xs text-muted">
          Margin: {formatIDR(rate.student_rate - rate.tutor_rate)} / hour per student.
        </p>
      )}
    </div>
  );
}
