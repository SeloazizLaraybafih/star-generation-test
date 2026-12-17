export type Role = "admin" | "tutor" | "student";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
};

// Shared return shape for form Server Actions used with useActionState.
export type FormState = { error?: string };

// One row of the class_catalog() RPC. Used by the student catalogue list and
// the class detail page, which is why it lives here rather than in either page.
export type CatalogClass = {
  id: string;
  name: string;
  description: string | null;
  image_url: string | null;
  tutor_name: string | null;
  capacity: number;
  seats_taken: number;
  seats_left: number;
  student_rate: number | null;
  already_enrolled: boolean;
};
