"use client";

import { useActionState } from "react";
import { scheduleLesson } from "@/app/tutor/schedule/actions";
import { Button } from "@/components/ui/Button";
import type { FormState } from "@/lib/types";

const inputClass =
  "w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy " +
  "focus:outline-none focus:ring-2 focus:ring-gold";

export function ScheduleLessonForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(scheduleLesson, {} as FormState);

  if (classes.length === 0) {
    return <p className="text-sm text-muted">You have no assigned classes yet.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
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

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="starts_at" className="text-sm font-medium text-navy">
            Starts (WIB)
          </label>
          <input id="starts_at" name="starts_at" type="datetime-local" required className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="ends_at" className="text-sm font-medium text-navy">
            Ends (WIB)
          </label>
          <input id="ends_at" name="ends_at" type="datetime-local" required className={inputClass} />
        </div>
      </div>

      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Scheduling…" : "Schedule lesson"}
        </Button>
      </div>
    </form>
  );
}
