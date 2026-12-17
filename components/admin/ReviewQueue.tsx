"use client";

import { useState } from "react";
import Link from "next/link";
import { approveSelected } from "@/app/admin/logbooks/actions";
import { Button } from "@/components/ui/Button";
import { formatIDR, formatMonth } from "@/lib/format";

export type PendingLogbook = {
  id: string;
  className: string;
  month: string;
  lessonCount: number;
  amount: number;
};

/**
 * The admin's "needs review" queue: every submitted logbook with the payout it
 * will create, so a month can be approved in one pass instead of one page per
 * logbook. Approval is still admin-only and the earnings are always shown first.
 */
export function ReviewQueue({ items }: { items: PendingLogbook[] }) {
  const [selected, setSelected] = useState<string[]>(items.map((i) => i.id));

  const toggle = (id: string) =>
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const allOn = selected.length === items.length;
  const chosen = items.filter((i) => selected.includes(i.id));
  const total = chosen.reduce((s, i) => s + i.amount, 0);

  return (
    <form action={approveSelected} className="mt-3 flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setSelected(allOn ? [] : items.map((i) => i.id))}
        className="self-start text-xs font-medium text-navy underline-offset-2 hover:underline"
      >
        {allOn ? "Clear selection" : "Select all"}
      </button>

      <ul className="flex flex-col gap-2">
        {items.map((i) => {
          const on = selected.includes(i.id);
          return (
            <li
              key={i.id}
              className={`flex flex-wrap items-center gap-3 rounded-card border p-3 transition-colors ${
                on ? "border-gold/60 bg-gold/5" : "border-cloud"
              }`}
            >
              <input
                type="checkbox"
                name="logbook_id"
                value={i.id}
                checked={on}
                onChange={() => toggle(i.id)}
                aria-label={`Approve ${i.className} ${formatMonth(i.month)}`}
                className="h-4 w-4 accent-[#2f3f5f]"
              />
              <div className="min-w-0 flex-1">
                <p className="font-medium text-navy">{i.className}</p>
                <p className="text-xs text-muted">
                  {formatMonth(i.month)} · {i.lessonCount} lesson
                  {i.lessonCount === 1 ? "" : "s"}
                </p>
              </div>
              <span className="font-semibold tabular-nums text-navy">{formatIDR(i.amount)}</span>
              <Link
                href={`/admin/logbooks/${i.id}`}
                className="text-xs text-muted underline-offset-2 hover:text-navy hover:underline"
              >
                Open
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-cloud pt-3">
        <p className="text-sm text-muted">
          Approving <span className="font-semibold text-navy">{chosen.length}</span> logbook
          {chosen.length === 1 ? "" : "s"} · total payout{" "}
          <span className="font-semibold text-navy">{formatIDR(total)}</span>
        </p>
        <Button type="submit" disabled={chosen.length === 0}>
          Approve selected &amp; pay
        </Button>
      </div>
    </form>
  );
}
