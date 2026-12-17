"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function payInvoice(formData: FormData) {
  const id = String(formData.get("invoice_id") ?? "");
  const supabase = await createClient();
  await supabase.rpc("pay_invoice", { p_invoice_id: id });
  revalidatePath("/student/invoices");
  revalidatePath("/student/classes");
  revalidatePath("/student");
}
