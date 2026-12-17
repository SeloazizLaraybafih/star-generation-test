"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

// A datetime-local value ("2026-12-20T09:00") is interpreted as WIB (UTC+7),
// regardless of the tutor's browser timezone.
function toWIB(local: string): string | null {
  if (!local) return null;
  return local.slice(0, 16) + ":00+07:00";
}

export async function scheduleLesson(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const classId = String(formData.get("class_id") ?? "");
  const start = toWIB(String(formData.get("starts_at") ?? ""));
  const end = toWIB(String(formData.get("ends_at") ?? ""));

  if (!classId || !start || !end) return { error: "Please fill in all fields." };
  if (new Date(end) <= new Date(start))
    return { error: "End time must be after the start time." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("lessons")
    .insert({ class_id: classId, starts_at: start, ends_at: end });

  if (error) {
    if (error.code === "23P01") return { error: "This overlaps another of your lessons." };
    if (error.code === "23514") return { error: "End time must be after the start time." };
    if (error.code === "42501") return { error: "You can only schedule lessons for your own classes." };
    // P0001 is our own raise in lessons_check_student_hours, already written as
    // a sentence for the tutor (which student is short, and by how much).
    if (error.code === "P0001") return { error: error.message };
    return { error: error.message };
  }

  revalidatePath("/tutor/schedule");
  redirect("/tutor/schedule");
}

export async function cancelLesson(formData: FormData) {
  const id = String(formData.get("lesson_id") ?? "");
  const supabase = await createClient();
  await supabase.from("lessons").update({ status: "cancelled" }).eq("id", id);
  revalidatePath("/tutor/schedule");
}
