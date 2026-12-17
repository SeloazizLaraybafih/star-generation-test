import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

// Returns the signed-in user + their profile, or null if not signed in.
export async function getAuth(): Promise<{ userId: string; profile: Profile } | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, role")
    .eq("id", user.id)
    .single<Profile>();

  if (!profile) return null;
  return { userId: user.id, profile };
}

// Use in a page/layout to require any signed-in user.
export async function requireUser() {
  const auth = await getAuth();
  if (!auth) redirect("/login");
  return auth;
}

// Use in a role area's layout to require a specific role.
// Wrong role -> send to "/", which routes them to their own dashboard.
export async function requireRole(role: Role) {
  const auth = await requireUser();
  if (auth.profile.role !== role) redirect("/");
  return auth;
}
