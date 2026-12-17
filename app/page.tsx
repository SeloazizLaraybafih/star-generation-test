import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";

// Root: send people to the right place based on auth + role.
export default async function Home() {
  const auth = await getAuth();
  if (!auth) redirect("/login");
  redirect(`/${auth.profile.role}`);
}
