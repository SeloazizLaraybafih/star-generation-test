"use client";

import { useActionState } from "react";
import { enroll } from "@/app/student/classes/actions";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import type { FormState } from "@/lib/types";

export function EnrollForm({ classId }: { classId: string }) {
  const [state, formAction, pending] = useActionState(enroll, {} as FormState);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <input type="hidden" name="class_id" value={classId} />
        <div className="flex flex-col gap-1">
          <label htmlFor={`hours-${classId}`} className="text-xs font-medium text-muted">
            Hours
          </label>
          <Input
            id={`hours-${classId}`}
            name="hours"
            type="number"
            min={1}
            defaultValue={12}
            className="w-24"
          />
        </div>
        <Button type="submit" variant="gold" disabled={pending}>
          {pending ? "Enrolling…" : "Enroll"}
        </Button>
      </div>
      {state.error && (
        <p className="text-xs text-destructive" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
