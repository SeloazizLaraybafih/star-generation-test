"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/types";

export async function enroll(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const classId = String(formData.get("class_id") ?? "");
  const hours = Number(formData.get("hours"));

  if (!classId) return { error: "Missing class." };
  if (!Number.isFinite(hours) || hours <= 0)
    return { error: "Enter a valid number of hours." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("enroll_in_class", {
    p_class_id: classId,
    p_hours: hours,
  });
  if (error) return { error: error.message }; // "already enrolled" / "Class is full" / ...

  revalidatePath("/student/classes");
  redirect("/student/invoices");
}
