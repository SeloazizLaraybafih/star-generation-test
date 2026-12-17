# Star Generation — Group Class Enrollment & Billing

Role-based app for group classes: **admins** create classes and oversee billing,
**tutors** schedule lessons and keep monthly logbooks, and **students** enroll,
pay, and follow their progress. Built as a shippable feature, not a prototype.

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** (CSS-based theme)
- **Supabase** — Postgres, Auth, and Row-Level Security (run locally via the Supabase CLI)

Most business rules are enforced in the **database** (constraints, triggers, RLS,
and SQL functions), so they hold even if the API is called directly. See
[ARCHITECTURE.md](ARCHITECTURE.md) for how it fits together and
[DECISIONS.md](DECISIONS.md) for the choices behind it.

## Prerequisites

- **Node.js** 20+ and npm
- **Docker Desktop** (running) — the local Supabase stack runs in Docker
- **Supabase CLI** — https://supabase.com/docs/guides/cli

## Setup (from a fresh clone)

```bash
# 1. Install dependencies
npm install

# 2. Start the local Supabase stack (Postgres + Auth + Studio).
#    This also applies the migrations in supabase/migrations and the seed data.
supabase start

# 3. Create your local env file, then paste in the anon key that `supabase start`
#    printed (or run `supabase status` to see it again). The URL is already set.
cp .env.example .env.local

# 4. Run the app
npm run dev
```

Then open **http://localhost:3000**.

- Supabase Studio (local dashboard): **http://127.0.0.1:54323**
- To wipe and re-apply the schema + seed at any time: `supabase db reset`
- To see the local URL and keys again at any time: `supabase status`

## Seeded logins

There is no sign-up flow. Use these seeded accounts — **all share the password
`Password123!`**:

| Role    | Email                         | Notes                               |
| ------- | ----------------------------- | ----------------------------------- |
| Admin   | `admin@stargeneration.net`    | Full oversight + logbook approval   |
| Tutor   | `tutor1@stargeneration.net`   | Assigned to the seeded class        |
| Tutor   | `tutor2@stargeneration.net`   |                                     |
| Student | `student1@stargeneration.net` |                                     |
| Student | `student2@stargeneration.net` |                                     |
| Student | `student3@stargeneration.net` |                                     |

Seeded data also includes one class — **Beginner Mathematics — Group A**
(student rate Rp150,000/hr, tutor rate Rp100,000/hr, capacity 2, taught by Tutor One).

## Take a tour (the full story end to end)

The quickest way to see everything work, using the seeded accounts:

1. **Student** (`student1`) — open **My classes**, enroll in *Beginner Mathematics — Group A*
   with an hour package, then **pay the invoice**. The class unlocks.
2. **Tutor** (`tutor1`) — go to **Schedule** and add a lesson (times are in WIB; a tutor's
   lessons can't overlap). To try the logbook straight away, set the lesson for earlier
   today so it already counts as *ended*. Then open **Logbooks**, create this month's
   logbook, add an entry for the lesson, and **submit** it.
3. **Admin** (`admin`) — open **Logbooks**, **preview the tutor's earnings**, then
   **approve & pay**. Check the overview for unpaid invoices and collected revenue.
4. **Back as the tutor** — see the lesson in **Earnings**. **Back as the student** — the
   approved logbook and remaining hours now show on the class page.

## Project structure

```
app/
  login/              Sign-in (server action + client form)
  admin/              Overview, classes, invoices, logbooks (+ approval & earnings preview)
  tutor/              Overview, schedule, logbooks, earnings
  student/            Overview, classes, invoices
components/
  ui/                 Reusable pieces (Button, Card, Badge, StatCard)
  admin|tutor|student/ Feature-specific forms
  DashboardShell, StatusBadge, LoginForm
lib/
  supabase/           Browser + server clients, session refresh
  auth.ts             Role guards (requireRole, etc.)
  format.ts           Rupiah + WIB date formatting
  types.ts, cn.ts
proxy.ts              Session refresh + route guard (Next 16's renamed middleware)
app/globals.css       Brand theme as Tailwind v4 tokens
supabase/
  migrations/         Schema, functions/triggers/views, RLS policies, RPCs
  seed.sql            Seeded users, profiles, and class
```

## Useful commands

| Command             | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Start the app (dev)                           |
| `npm run build`     | Production build                              |
| `supabase start`    | Start local Supabase (applies migrations+seed)|
| `supabase db reset` | Re-create the DB from migrations + seed       |
| `supabase stop`     | Stop the local Supabase stack                 |
