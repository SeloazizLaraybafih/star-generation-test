"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import type { FormState } from "@/lib/types";

type Tutor = { id: string; full_name: string };

type Defaults = {
  name?: string;
  student_rate?: number;
  tutor_rate?: number;
  capacity?: number;
  tutor_id?: string;
};

const inputClass =
  "w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy " +
  "placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-gold";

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
      <div className="flex flex-col gap-1">
        <label htmlFor="name" className="text-sm font-medium text-navy">
          Class name
        </label>
        <input
          id="name"
          name="name"
          required
          defaultValue={defaults.name}
          placeholder="Beginner Mathematics — Group A"
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="student_rate" className="text-sm font-medium text-navy">
            Student rate (Rp / hour)
          </label>
          <input
            id="student_rate"
            name="student_rate"
            type="number"
            min={0}
            required
            defaultValue={defaults.student_rate}
            placeholder="150000"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="tutor_rate" className="text-sm font-medium text-navy">
            Tutor rate (Rp / hour)
          </label>
          <input
            id="tutor_rate"
            name="tutor_rate"
            type="number"
            min={0}
            required
            defaultValue={defaults.tutor_rate}
            placeholder="100000"
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="capacity" className="text-sm font-medium text-navy">
            Capacity
          </label>
          <input
            id="capacity"
            name="capacity"
            type="number"
            min={1}
            required
            defaultValue={defaults.capacity ?? 2}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="tutor_id" className="text-sm font-medium text-navy">
            Assigned tutor
          </label>
          <select
            id="tutor_id"
            name="tutor_id"
            required
            defaultValue={defaults.tutor_id ?? ""}
            className={inputClass}
          >
            <option value="" disabled>
              Select a tutor…
            </option>
            {tutors.map((t) => (
              <option key={t.id} value={t.id}>
                {t.full_name}
              </option>
            ))}
          </select>
        </div>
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
