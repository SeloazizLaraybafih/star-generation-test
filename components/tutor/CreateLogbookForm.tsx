"use client";

import { useActionState } from "react";
import { createLogbook } from "@/app/tutor/logbooks/actions";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import type { FormState } from "@/lib/types";

export function CreateLogbookForm({ classes }: { classes: { id: string; name: string }[] }) {
  const [state, formAction, pending] = useActionState(createLogbook, {} as FormState);

  if (classes.length === 0) {
    return <p className="text-sm text-muted">You have no assigned classes yet.</p>;
  }

  return (
    <form action={formAction} className="flex flex-col gap-4 sm:flex-row sm:items-end">
      <Field label="Class" htmlFor="class_id" className="flex-1">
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
      <Field label="Month" htmlFor="month">
        <Input id="month" name="month" type="month" required />
      </Field>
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
