"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function approveLogbook(formData: FormData) {
  const id = String(formData.get("logbook_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("approve_logbook", { p_logbook_id: id });
  revalidatePath("/admin/logbooks");
  revalidatePath(`/admin/logbooks/${id}`);
}

export async function rejectLogbook(formData: FormData) {
  const id = String(formData.get("logbook_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("reject_logbook", { p_logbook_id: id });
  revalidatePath("/admin/logbooks");
  revalidatePath(`/admin/logbooks/${id}`);
}
