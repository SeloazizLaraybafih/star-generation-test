export type Role = "admin" | "tutor" | "student";

export type Profile = {
  id: string;
  full_name: string;
  role: Role;
};
