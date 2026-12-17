import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { ClassForm } from "@/components/admin/ClassForm";
import { createClass } from "./actions";
import { formatIDR } from "@/lib/format";

type ClassRow = { id: string; name: string; capacity: number; tutor_id: string };
type RateRow = { class_id: string; student_rate: number; tutor_rate: number };
type Tutor = { id: string; full_name: string };
type EnrollRow = { class_id: string; status: string };

export default async function AdminClassesPage() {
  const supabase = await createClient();
  const [classesRes, ratesRes, tutorsRes, enrollRes] = await Promise.all([
    supabase.from("classes").select("id,name,capacity,tutor_id").order("created_at"),
    supabase.from("class_rates").select("class_id,student_rate,tutor_rate"),
    supabase.from("profiles").select("id,full_name").eq("role", "tutor").order("full_name"),
    supabase.from("enrollments").select("class_id,status"),
  ]);

  const classes = (classesRes.data ?? []) as ClassRow[];
  const rates = (ratesRes.data ?? []) as RateRow[];
  const tutors = (tutorsRes.data ?? []) as Tutor[];
  const enrollments = (enrollRes.data ?? []) as EnrollRow[];

  const rateOf = new Map(rates.map((r) => [r.class_id, r]));
  const tutorName = new Map(tutors.map((t) => [t.id, t.full_name]));
  const activeCount = new Map<string, number>();
  for (const e of enrollments) {
    if (e.status === "active")
      activeCount.set(e.class_id, (activeCount.get(e.class_id) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">Classes</h1>

      <Card>
        <CardTitle>Create a class</CardTitle>
        <p className="mb-4 mt-1 text-sm text-muted">
          Set the rates, capacity and the tutor who will teach it.
        </p>
        <ClassForm action={createClass} tutors={tutors} submitLabel="Create class" />
      </Card>

      <Card>
        <CardTitle>All classes</CardTitle>
        {classes.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No classes yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-cloud text-left text-muted">
                  <th className="py-2 font-medium">Class</th>
                  <th className="py-2 font-medium">Tutor</th>
                  <th className="py-2 font-medium">Enrolled</th>
                  <th className="py-2 font-medium">Student rate</th>
                  <th className="py-2 font-medium">Tutor rate</th>
                  <th className="py-2 font-medium">Margin / hr</th>
                </tr>
              </thead>
              <tbody>
                {classes.map((c) => {
                  const r = rateOf.get(c.id);
                  const margin = r ? r.student_rate - r.tutor_rate : 0;
                  return (
                    <tr key={c.id} className="border-b border-cloud/60">
                      <td className="py-2">
                        <Link
                          href={`/admin/classes/${c.id}`}
                          className="font-medium text-navy underline-offset-2 hover:underline"
                        >
                          {c.name}
                        </Link>
                      </td>
                      <td className="py-2 text-muted">{tutorName.get(c.tutor_id) ?? "—"}</td>
                      <td className="py-2 text-muted">
                        {activeCount.get(c.id) ?? 0} / {c.capacity}
                      </td>
                      <td className="py-2 text-muted">{r ? formatIDR(r.student_rate) : "—"}</td>
                      <td className="py-2 text-muted">{r ? formatIDR(r.tutor_rate) : "—"}</td>
                      <td className="py-2 text-navy">{formatIDR(margin)}</td>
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
