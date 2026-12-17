"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function createLogbook(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const classId = String(formData.get("class_id") ?? "");
  const month = String(formData.get("month") ?? ""); // "2026-11"
  if (!classId || !month) return { error: "Please choose a class and a month." };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("logbooks")
    .insert({ class_id: classId, month: `${month}-01` })
    .select("id")
    .single();

  if (error) {
    if (error.code === "23505")
      return { error: "A logbook for this class and month already exists." };
    return { error: error.message };
  }

  revalidatePath("/tutor/logbooks");
  redirect(`/tutor/logbooks/${data.id}`);
}

export async function addEntry(
  logbookId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const lessonId = String(formData.get("lesson_id") ?? "");
  const topic = String(formData.get("topic") ?? "").trim();
  const activities = String(formData.get("activities") ?? "").trim();
  const observation = String(formData.get("observation") ?? "").trim();
  const recommendation = String(formData.get("recommendation") ?? "").trim();

  if (!lessonId || !topic || !activities || !observation || !recommendation)
    return { error: "Please fill in all fields." };

  const supabase = await createClient();
  const { error } = await supabase.from("logbook_entries").insert({
    logbook_id: logbookId,
    lesson_id: lessonId,
    topic,
    activities,
    observation,
    recommendation,
  });

  if (error) {
    if (error.code === "23505") return { error: "This lesson already has an entry." };
    return { error: error.message }; // trigger messages are already user-friendly
  }

  revalidatePath(`/tutor/logbooks/${logbookId}`);
  return {};
}

export async function submitLogbook(formData: FormData) {
  const id = String(formData.get("logbook_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("submit_logbook", { p_logbook_id: id });
  revalidatePath("/tutor/logbooks");
  revalidatePath(`/tutor/logbooks/${id}`);
}
