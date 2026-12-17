"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

function parse(formData: FormData) {
  return {
    name: String(formData.get("name") ?? "").trim(),
    description: String(formData.get("description") ?? "").trim(),
    image_url: String(formData.get("image_url") ?? "").trim(),
    student_rate: Number(formData.get("student_rate")),
    tutor_rate: Number(formData.get("tutor_rate")),
    capacity: Number(formData.get("capacity")),
    tutor_id: String(formData.get("tutor_id") ?? ""),
  };
}

function validate(v: ReturnType<typeof parse>): string | null {
  if (!v.name) return "Class name is required.";
  if (!v.tutor_id) return "Please assign a tutor.";
  if (![v.student_rate, v.tutor_rate, v.capacity].every(Number.isFinite))
    return "Rates and capacity must be numbers.";
  if (v.capacity < 1) return "Capacity must be at least 1.";
  return null;
}

export async function createClass(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const v = parse(formData);
  const err = validate(v);
  if (err) return { error: err };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_class", {
    p_name: v.name,
    p_student_rate: v.student_rate,
    p_tutor_rate: v.tutor_rate,
    p_capacity: v.capacity,
    p_tutor_id: v.tutor_id,
    p_description: v.description,
    p_image_url: v.image_url,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/classes");
  redirect("/admin/classes");
}

export async function updateClass(
  classId: string,
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const v = parse(formData);
  const err = validate(v);
  if (err) return { error: err };

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_class", {
    p_class_id: classId,
    p_name: v.name,
    p_student_rate: v.student_rate,
    p_tutor_rate: v.tutor_rate,
    p_capacity: v.capacity,
    p_tutor_id: v.tutor_id,
    p_description: v.description,
    p_image_url: v.image_url,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/classes");
  revalidatePath(`/admin/classes/${classId}`);
  redirect(`/admin/classes/${classId}`);
}
