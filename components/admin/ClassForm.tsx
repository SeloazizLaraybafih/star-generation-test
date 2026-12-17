"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { MoneyInput } from "@/components/ui/MoneyInput";
import { ClassImageUpload } from "@/components/admin/ClassImageUpload";
import type { FormState } from "@/lib/types";

type Tutor = { id: string; full_name: string };

type Defaults = {
  name?: string;
  description?: string | null;
  image_url?: string | null;
  student_rate?: number;
  tutor_rate?: number;
  capacity?: number;
  tutor_id?: string;
};

export function ClassForm({
  action,
  tutors,
  defaults = {},
  submitLabel,
}: {
  action: (prev: FormState, formData: FormData) => Promise<FormState>;
  tutors: Tutor[];
  defaults?: Defaults;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {} as FormState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Class name" htmlFor="name">
        <Input
          id="name"
          name="name"
          required
          defaultValue={defaults.name}
          placeholder="Beginner Mathematics — Group A"
        />
      </Field>

      <Field
        label="Description"
        htmlFor="description"
        hint="Shown to students browsing the catalogue."
      >
        <Textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={defaults.description ?? ""}
          placeholder="What this class covers, who it suits, how a session runs…"
        />
      </Field>

      <Field label="Cover image">
        <ClassImageUpload defaultValue={defaults.image_url} />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Student rate (Rp / hour)" htmlFor="student_rate">
          <MoneyInput
            id="student_rate"
            name="student_rate"
            required
            defaultValue={defaults.student_rate}
            placeholder="150.000"
          />
        </Field>
        <Field label="Tutor rate (Rp / hour)" htmlFor="tutor_rate">
          <MoneyInput
            id="tutor_rate"
            name="tutor_rate"
            required
            defaultValue={defaults.tutor_rate}
            placeholder="100.000"
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Capacity" htmlFor="capacity">
          <Input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            required
            defaultValue={defaults.capacity ?? 2}
          />
        </Field>
        <Field label="Assigned tutor" htmlFor="tutor_id">
          <Select id="tutor_id" name="tutor_id" required defaultValue={defaults.tutor_id ?? ""}>
            <option value="" disabled>
              Select a tutor…
            </option>
            {tutors.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {state.error && (
        <p className="text-sm text-destructive" role="alert">
          {state.error}
        </p>
      )}

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
