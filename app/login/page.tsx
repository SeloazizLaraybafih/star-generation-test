import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth";
import { Card } from "@/components/ui/Card";
import { LoginForm } from "@/components/LoginForm";

export default async function LoginPage() {
  // Already signed in? Go to the right dashboard.
  const auth = await getAuth();
  if (auth) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-card bg-navy text-xl font-bold text-gold">
            ★
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Star Generation</h1>
            <p className="text-sm text-muted">Sign in to continue</p>
          </div>
        </div>

        <Card>
          <LoginForm />
        </Card>

        <div className="mt-4 rounded-card border border-cloud bg-white/60 p-3 text-xs text-muted">
          <p className="font-medium text-navy">Demo logins (password: Password123!)</p>
          <p className="mt-1">admin@stargeneration.net · tutor1@stargeneration.net · student1@stargeneration.net</p>
        </div>
      </div>
    </main>
  );
}
