import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Card, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/StatusBadge";
import { payInvoice } from "@/app/student/invoices/actions";
import { formatIDR, formatHours } from "@/lib/format";
import type { CatalogClass } from "@/lib/types";

type Balance = { enrollment_id: string; class_id: string; hours_remaining: number };
type Invoice = { id: string; enrollment_id: string; status: string };

/** Cover thumbnail, falling back to the star mark when a class has no image. */
function ClassThumb({ src }: { src: string | null }) {
  if (!src) {
    return (
      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-card bg-navy/5 text-lg">
        <span aria-hidden>★</span>
      </div>
    );
  }
  return (
    <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-card">
      <Image src={src} alt="" fill sizes="80px" className="object-cover" />
    </div>
  );
}

export default async function StudentClassesPage() {
  const supabase = await createClient();
  const [catalogRes, balancesRes, invoicesRes] = await Promise.all([
    supabase.rpc("class_catalog"),
    supabase.from("enrollment_balances").select("enrollment_id,class_id,hours_remaining"),
    supabase.from("invoices").select("id,enrollment_id,status"),
  ]);

  const catalog = (catalogRes.data ?? []) as CatalogClass[];
  const balances = (balancesRes.data ?? []) as Balance[];
  const invoices = (invoicesRes.data ?? []) as Invoice[];

  const classOf = new Map(catalog.map((c) => [c.id, c]));
  const invoiceOf = new Map(invoices.map((i) => [i.enrollment_id, i]));
  const available = catalog.filter((c) => !c.already_enrolled);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-navy">My classes</h1>

      <Card>
        <CardTitle>Enrolled</CardTitle>
        {balances.length === 0 ? (
          <p className="mt-2 text-sm text-muted">You haven&apos;t enrolled in any classes yet.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {balances.map((b) => {
              const cls = classOf.get(b.class_id);
              const inv = invoiceOf.get(b.enrollment_id);
              const paid = inv?.status === "paid";
              return (
                // The row is a card, not a link, so the "Pay now" button is not
                // nested inside an anchor. The link is stretched over the row
                // instead, and the button sits above it.
                <div
                  key={b.enrollment_id}
                  className="group relative flex items-center gap-4 rounded-card border border-cloud p-3 transition-all hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
                >
                  <ClassThumb src={cls?.image_url ?? null} />

                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-navy">{cls?.name ?? "—"}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-muted">
                      <span>{formatHours(b.hours_remaining)} hours left</span>
                      <StatusBadge status={inv?.status ?? "unpaid"} />
                    </p>
                  </div>

                  <Link
                    href={`/student/classes/${b.class_id}`}
                    className="absolute inset-0 rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                  >
                    <span className="sr-only">Open {cls?.name ?? "class"}</span>
                  </Link>

                  {paid || !inv ? (
                    <span
                      aria-hidden
                      className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-navy"
                    >
                      →
                    </span>
                  ) : (
                    <form action={payInvoice} className="relative shrink-0">
                      <input type="hidden" name="invoice_id" value={inv.id} />
                      <button
                        type="submit"
                        className="rounded-card bg-gold px-3 py-1.5 text-xs font-medium text-navy transition-colors hover:bg-gold/90"
                      >
                        Pay now
                      </button>
                    </form>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardTitle>Available classes</CardTitle>
        {available.length === 0 ? (
          <p className="mt-2 text-sm text-muted">No other classes to join right now.</p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {available.map((c) => (
              <Link
                key={c.id}
                href={`/student/classes/${c.id}`}
                className="group flex items-center gap-4 rounded-card border border-cloud p-3 transition-all hover:-translate-y-0.5 hover:border-gold hover:shadow-md"
              >
                <ClassThumb src={c.image_url} />

                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-navy">{c.name}</p>
                  <p className="mt-0.5 text-sm text-muted">
                    {c.student_rate !== null && `${formatIDR(c.student_rate)} / hour · `}
                    {c.seats_left > 0
                      ? `${c.seats_left} seat${c.seats_left === 1 ? "" : "s"} left`
                      : "Full"}
                  </p>
                </div>

                <span
                  aria-hidden
                  className="shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-navy"
                >
                  →
                </span>
              </Link>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
