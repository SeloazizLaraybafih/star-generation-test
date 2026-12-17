import Image from "next/image";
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
      <div className="animate-rise w-full max-w-sm">
        <div className="mb-6 flex items-center gap-3">
          <Image
            src="/logo.png"
            alt="Star Generation"
            width={44}
            height={44}
            className="h-11 w-11 object-contain"
            priority
          />
          <div>
            <h1 className="text-xl font-bold text-navy">Star Generation</h1>
            <p className="text-sm text-muted">Sign in to continue</p>
          </div>
        </div>

        <Card>
          <LoginForm />
        </Card>
      </div>
    </main>
  );
}
