"use client";

import { useActionState, useState } from "react";
import { signIn, type SignInState } from "@/app/login/actions";
import { Button } from "@/components/ui/Button";

const initialState: SignInState = {};

const DEMO_PASSWORD = "Password123!";
const DEMO_ACCOUNTS = [
  { role: "Admin", email: "admin@stargeneration.net" },
  { role: "Tutor 1", email: "tutor1@stargeneration.net" },
  { role: "Tutor 2", email: "tutor2@stargeneration.net" },
  { role: "Student 1", email: "student1@stargeneration.net" },
  { role: "Student 2", email: "student2@stargeneration.net" },
  { role: "Student 3", email: "student3@stargeneration.net" },
];

const inputClass =
  "w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy " +
  "placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-gold";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  return (
    <div className="flex flex-col gap-5">
      <form action={formAction} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-navy">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="off"
            required
            placeholder="you@stargeneration.net"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-sm font-medium text-navy">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="off"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>

        {state.error && (
          <p className="text-sm text-destructive" role="alert">
            {state.error}
          </p>
        )}

        <Button type="submit" disabled={pending} className="mt-1">
          {pending ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <div className="rounded-card border border-cloud bg-surface p-4">
        <p className="text-sm font-semibold text-navy">Demo accounts</p>
        <p className="mt-0.5 text-xs text-muted">
          Click one to fill the form, then press Sign in. Password:{" "}
          <span className="font-mono font-medium text-navy">Password123!</span>
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {DEMO_ACCOUNTS.map((a) => (
            <button
              key={a.email}
              type="button"
              onClick={() => {
                setEmail(a.email);
                setPassword(DEMO_PASSWORD);
              }}
              className="group flex items-center justify-between gap-3 rounded-card border border-cloud bg-white px-3 py-2.5 text-left transition hover:border-gold hover:bg-gold/5 focus:outline-none focus:ring-2 focus:ring-gold"
            >
              <span className="text-sm font-semibold text-navy">{a.role}</span>
              <span className="font-mono text-xs text-muted group-hover:text-navy">
                {a.email}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
