export type Role = "admin" | "tutor" | "student";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
};

// Shared return shape for form Server Actions used with useActionState.
export type FormState = { error?: string };
