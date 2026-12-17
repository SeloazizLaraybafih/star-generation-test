"use client";

import { useActionState } from "react";
import { addEntry } from "@/app/tutor/logbooks/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import type { FormState } from "@/lib/types";

type Lesson = { id: string; label: string };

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
      <Field label="Lesson" htmlFor="lesson_id">
        <Select id="lesson_id" name="lesson_id" required defaultValue="">
          <option value="" disabled>
            Select a lesson…
          </option>
          {lessons.map((l) => (
            <option key={l.id} value={l.id}>
              {l.label}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="Topic" htmlFor="topic">
        <Input id="topic" name="topic" required placeholder="e.g. Fractions and decimals" />
      </Field>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Activities" htmlFor="activities">
          <Textarea id="activities" name="activities" required rows={3} />
        </Field>
        <Field label="Observation" htmlFor="observation">
          <Textarea id="observation" name="observation" required rows={3} />
        </Field>
        <Field label="Recommendation" htmlFor="recommendation">
          <Textarea id="recommendation" name="recommendation" required rows={3} />
        </Field>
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
