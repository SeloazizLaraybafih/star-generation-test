import Link from "next/link";
import { signOut } from "@/app/actions/auth";
import type { Role } from "@/lib/types";

type NavItem = { href: string; label: string };

const roleLabels: Record<Role, string> = {
  admin: "Admin",
  tutor: "Tutor",
  student: "Student",
};

export function DashboardShell({
  role,
  name,
  nav,
  children,
}: {
  role: Role;
  name: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Sidebar */}
      <aside className="flex w-60 flex-col gap-6 bg-navy p-5 text-white">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-card bg-white/10 text-gold">
            ★
          </div>
          <span className="font-bold">Star Generation</span>
        </div>

        <nav className="flex flex-col gap-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-card px-3 py-2 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main area */}
      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-cloud bg-white px-6 py-3">
          <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-medium text-navy">
            {roleLabels[role]}
          </span>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted">{name}</span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-card border border-cloud px-3 py-1.5 text-sm font-medium text-navy transition-colors hover:bg-cloud/40"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
