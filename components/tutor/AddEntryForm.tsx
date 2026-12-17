"use client";

import { useActionState } from "react";
import { addEntry } from "@/app/tutor/logbooks/actions";
import { Button } from "@/components/ui/Button";
import type { FormState } from "@/lib/types";

type Lesson = { id: string; label: string };

const inputClass =
  "w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy " +
  "focus:outline-none focus:ring-2 focus:ring-gold";

export function AddEntryForm({
  logbookId,
  lessons,
}: {
  logbookId: string;
  lessons: Lesson[];
}) {
  const action = addEntry.bind(null, logbookId);
  const [state, formAction, pending] = useActionState(action, {} as FormState);

  if (lessons.length === 0) {
    return (
      <p className="text-sm text-muted">
        No ended lessons without an entry for this month. Schedule and finish a lesson first.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <label htmlFor="lesson_id" className="text-sm font-medium text-navy">
          Lesson
        </label>
        <select id="lesson_id" name="lesson_id" required defaultValue="" className={inputClass}>
          <option value="" disabled>
            Select a lesson…
          </option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="topic" className="text-sm font-medium text-navy">
          Topic
        </label>
        <input id="topic" name="topic" required className={inputClass} />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="activities" className="text-sm font-medium text-navy">
            Activities
          </label>
          <textarea id="activities" name="activities" required rows={3} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="observation" className="text-sm font-medium text-navy">
            Observation
          </label>
          <textarea id="observation" name="observation" required rows={3} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="recommendation" className="text-sm font-medium text-navy">
            Recommendation
          </label>
          <textarea id="recommendation" name="recommendation" required rows={3} className={inputClass} />
        </div>
      </div>

      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add entry"}
        </Button>
      </div>
    </form>
  );
}
