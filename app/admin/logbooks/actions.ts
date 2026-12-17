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

/**
 * Approve several submitted logbooks at once from the review queue.
 * Still an admin-only action, and the admin still sees each payout before
 * approving — it just saves opening every logbook one by one.
 */
export async function approveSelected(formData: FormData) {
  const ids = formData.getAll("logbook_id").map(String).filter(Boolean);
  if (ids.length === 0) return;

  const supabase = await createClient();
  for (const id of ids) {
    await supabase.rpc("approve_logbook", { p_logbook_id: id });
    revalidatePath(`/admin/logbooks/${id}`);
  }
  revalidatePath("/admin/logbooks");
  revalidatePath("/admin");
}

export async function rejectLogbook(formData: FormData) {
  const id = String(formData.get("logbook_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("reject_logbook", { p_logbook_id: id });
  revalidatePath("/admin/logbooks");
  revalidatePath(`/admin/logbooks/${id}`);
}
