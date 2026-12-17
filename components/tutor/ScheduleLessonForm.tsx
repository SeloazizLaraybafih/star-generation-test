"use client";

import { useActionState } from "react";
import { scheduleLesson } from "@/app/tutor/schedule/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import type { FormState } from "@/lib/types";

export function ScheduleLessonForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(scheduleLesson, {} as FormState);

  if (classes.length === 0) {
    return <p className="text-sm text-muted">You have no assigned classes yet.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Class" htmlFor="class_id">
        <Select id="class_id" name="class_id" required defaultValue="">
          <option value="" disabled>
            Select a class…
          </option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Starts (WIB)" htmlFor="starts_at">
          <Input id="starts_at" name="starts_at" type="datetime-local" required />
        </Field>
        <Field label="Ends (WIB)" htmlFor="ends_at">
          <Input id="ends_at" name="ends_at" type="datetime-local" required />
        </Field>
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
