"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markPaid(formData: FormData) {
  const id = String(formData.get("invoice_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("mark_invoice_paid", { p_invoice_id: id });
  revalidatePath("/admin/invoices");
}

export async function markUnpaid(formData: FormData) {
  const id = String(formData.get("invoice_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("mark_invoice_unpaid", { p_invoice_id: id });
  revalidatePath("/admin/invoices");
}
