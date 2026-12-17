"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/cn";
import type { Role } from "@/lib/types";

type NavItem = { href: string; label: string };

const roleLabels: Record<Role, string> = {
  admin: "Admin",
  tutor: "Tutor",
  student: "Student",
};

/* Small inline icons so the nav reads at a glance, no icon dependency. */
function NavIcon({ label }: { label: string }) {
  const l = label.toLowerCase();
  const p = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  if (l.includes("overview"))
    return (
      <svg {...p}>
        <rect x="3" y="3" width="7" height="9" rx="1" />
        <rect x="14" y="3" width="7" height="5" rx="1" />
        <rect x="14" y="12" width="7" height="9" rx="1" />
        <rect x="3" y="16" width="7" height="5" rx="1" />
      </svg>
    );
  if (l.includes("class"))
    return (
      <svg {...p}>
        <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
        <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
      </svg>
    );
  if (l.includes("invoice"))
    return (
      <svg {...p}>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <path d="M2 10h20" />
      </svg>
    );
  if (l.includes("logbook"))
    return (
      <svg {...p}>
        <rect x="8" y="2" width="8" height="4" rx="1" />
        <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      </svg>
    );
  if (l.includes("schedule"))
    return (
      <svg {...p}>
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    );
  if (l.includes("earning"))
    return (
      <svg {...p}>
        <path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2" />
        <path d="M22 12h-5a2 2 0 0 0 0 4h5v-4z" />
      </svg>
    );
  return (
    <svg {...p}>
      <circle cx="12" cy="12" r="4" />
    </svg>
  );
}

/** A nav link is active on its own page, and on pages nested under it. */
function isActive(pathname: string, href: string) {
  const isRoot = href.split("/").length <= 2; // e.g. "/admin"
  return isRoot ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

/**
 * Declared at module scope, not inside DashboardShell. A component created
 * during render is a brand new type on every render, so React unmounts the old
 * tree and mounts a fresh one instead of updating it -- losing DOM state and
 * restarting transitions. Everything it needs comes in as props.
 */
function Sidebar({
  role,
  nav,
  pathname,
  onNavigate,
}: {
  role: Role;
  nav: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col gap-7 bg-navy p-5 text-white">
      <div className="flex items-center gap-2.5">
        <Image
          src="/logo.png"
          alt="Star Generation"
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
          priority
        />
        <span className="font-bold tracking-tight">Star Generation</span>
      </div>

      <nav className="flex flex-col gap-1">
        {nav.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-card px-3 py-2 text-sm transition-all duration-150",
                active
                  ? "bg-white/10 font-semibold text-white"
                  : "text-white/70 hover:translate-x-0.5 hover:bg-white/5 hover:text-white",
              )}
            >
              {active && (
                <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-gold" />
              )}
              <span className={cn("transition-colors", active ? "text-gold" : "text-white/55 group-hover:text-white")}>
                <NavIcon label={item.label} />
              </span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-white/10 pt-4 text-xs text-white/40">
        {roleLabels[role]} workspace
      </div>
    </div>
  );
}

export function DashboardShell({
  role,
  name,
  nav,
  children,
}: {
  role: Role;
  name: string;
  nav: NavItem[];
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">
          <Sidebar role={role} nav={nav} pathname={pathname} />
        </div>
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-fade absolute inset-0 bg-navy/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-hidden
          />
          <div className="animate-rise absolute inset-y-0 left-0 w-64 shadow-2xl">
            <Sidebar
              role={role}
              nav={nav}
              pathname={pathname}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-cloud bg-white/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="rounded-card p-2 text-navy transition-colors hover:bg-cloud/50 lg:hidden"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-navy">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              {roleLabels[role]}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted sm:inline">{name}</span>
            <form action={signOut}>
              <button
                type="submit"
                className="rounded-card border border-cloud px-3 py-1.5 text-sm font-medium text-navy transition-all hover:bg-cloud/40 hover:shadow-sm active:scale-[0.97]"
              >
                Sign out
              </button>
            </form>
          </div>
        </header>

        {/* key on pathname so the entrance animation replays on each navigation */}
        <main key={pathname} className="animate-fade mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
