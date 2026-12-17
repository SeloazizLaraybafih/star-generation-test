"use client";

import { useActionState } from "react";
import { createLogbook } from "@/app/tutor/logbooks/actions";
import { Button } from "@/components/ui/Button";
import type { FormState } from "@/lib/types";

const inputClass =
  "w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy " +
  "focus:outline-none focus:ring-2 focus:ring-gold";

export function CreateLogbookForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createLogbook, {} as FormState);

  if (classes.length === 0) {
    return <p className="text-sm text-muted">You have no assigned classes yet.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <div className="flex flex-1 flex-col gap-1">
        <label htmlFor="class_id" className="text-sm font-medium text-navy">
          Class
        </label>
        <select id="class_id" name="class_id" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Select a class…
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="month" className="text-sm font-medium text-navy">
          Month
        </label>
        <input id="month" name="month" type="month" required className={inputClass} />
      </div>
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Start logbook"}
        </Button>
      </div>
      {state.error && (
        <p className="w-full text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
