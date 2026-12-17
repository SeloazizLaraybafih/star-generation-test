# Architecture

## Overview

The app is a single Next.js project (App Router) with Supabase providing Postgres and
Auth. Pages read data on the server as React Server Components, and all writes go through
Server Actions that call Postgres functions. Tailwind CSS handles styling.

The guiding idea is simple: **the database is the source of truth and the place where the
rules live.** The Next.js layer makes things pleasant to use, but every rule that
protects money or access is enforced in Postgres, so it holds even if someone talks to
the API directly.

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS.
- **Backend:** Supabase Postgres with Row-Level Security (RLS), database triggers,
  constraints, and `SECURITY DEFINER` functions (RPCs).
- **Auth:** Supabase Auth; sessions refreshed in `proxy.ts` (the App Router middleware).

---

## Data model

```mermaid
erDiagram
    profiles     ||--o{ classes        : "assigned tutor"
    profiles     ||--o{ enrollments    : "student"
    classes      ||--|| class_rates    : "1 rate row"
    classes      ||--o{ enrollments    : "has"
    enrollments  ||--|| invoices       : "1 invoice"
    classes      ||--o{ lessons        : "scheduled in"
    classes      ||--o{ logbooks       : "monthly"
    logbooks     ||--o{ logbook_entries: "entries"
    lessons      ||--|| logbook_entries: "1 entry per lesson"
    lessons      ||--|| earnings       : "1 earning per lesson"
    logbooks     ||--o{ earnings       : "paid on approval"

    profiles {
      uuid id
      text role "admin | tutor | student"
      text full_name
    }
    classes {
      uuid id
      text name
      text description
      text image_url
      int capacity
      uuid tutor_id
    }
    class_rates {
      uuid class_id
      int student_rate
      int tutor_rate
    }
    enrollments {
      uuid id
      uuid class_id
      uuid student_id
      numeric hours_purchased
      int student_rate_snapshot
      text status
    }
    invoices {
      uuid id
      uuid enrollment_id
      int amount
      text status "unpaid | paid"
      timestamptz paid_at
    }
    lessons {
      uuid id
      uuid class_id
      uuid tutor_id
      timestamptz starts_at
      timestamptz ends_at
      text status "scheduled | cancelled"
    }
    logbooks {
      uuid id
      uuid class_id
      date month
      text status "draft | submitted | approved"
    }
    logbook_entries {
      uuid id
      uuid logbook_id
      uuid lesson_id
      text topic_activities_etc
    }
    earnings {
      uuid id
      uuid lesson_id
      uuid logbook_id
      uuid tutor_id
      int amount
    }
```

A few notes on the shape:

- **Rates are in their own table (`class_rates`), not on `classes`.** This is what lets
  tutors and paying students read a class without ever seeing a price (explained in
  DECISIONS.md).
- **`enrollments` keeps a `student_rate_snapshot`**, so a paid student's price never
  changes when the class rate is edited.
- **`enrollment_balances` is a database view** (not a table) that calculates each
  student's hours used and hours remaining live, so there is no counter to keep in sync.
- **`earnings` has one row per lesson** (`lesson_id` is unique), which is what makes
  paying a tutor twice impossible.
- **`lessons.status` is only `scheduled` or `cancelled`.** There is no `ended` value and
  no job that sets one. Whether a lesson has finished is derived by comparing its end
  time to the current time, both in `enrollment_balances` and, for the status label the
  screens show, in `lib/lessons.ts`.
- **Class cover images live in Supabase Storage**, in a `class-images` bucket. The class
  row only keeps the public URL. The bucket is readable by anyone but writable only by
  admins, enforced by a storage policy.

---

## Where the business rules are enforced, and why

Everything important is enforced in the database. The reason is trust: an RLS policy or a
constraint cannot be skipped by a bad request, whereas a check written only in the app
can be. The app still shows friendly messages, but it is not the thing standing between a
user and the data.

| Rule | Where it is enforced |
|------|----------------------|
| Students see only classes they paid for; tutors only their own | RLS policies on `classes`, `lessons`, `logbooks` using helper functions (`has_paid_for_class`, `is_class_tutor`) |
| Logbooks hidden from students until approved | RLS policy `logbooks_select` → `can_read_logbook` |
| Tutors never see any rate | `class_rates` is admin-only; `enrollments` (holds the snapshot) is owner/admin-only |
| No duplicate enrollment | check in `enroll_in_class` + `UNIQUE(class_id, student_id)` |
| No exceeding capacity | `enrollments_check_capacity` trigger |
| Lesson end after start; no tutor overlap | `CHECK` + a `btree_gist` `EXCLUDE` constraint (`no_tutor_overlap`) |
| A lesson can never exceed a paid student's remaining hours | `lessons_check_student_hours` trigger (counts scheduled lessons, future ones included) |
| One logbook per class per month | `UNIQUE(class_id, month)` |
| One entry per ended lesson | `UNIQUE(lesson_id)` + trigger that requires the lesson to have ended |
| Approved logbook is read-only | `logbooks_block_update_when_approved` trigger |
| Earnings paid once, never doubled | `UNIQUE(lesson_id)` + `ON CONFLICT DO NOTHING` in `approve_logbook` |
| Only admins upload class images | storage policy on the `class-images` bucket |

Writes that need to check the caller or touch several tables at once go through
`SECURITY DEFINER` functions (RPCs) such as `enroll_in_class`, `pay_invoice`,
`submit_logbook`, `approve_logbook`, and `update_class`. Each one checks who is calling
before doing anything.

---

## How the code is organized

Routes are grouped by role, so the structure mirrors the three views in the brief:

```
app/
  login/              sign-in (server action + client form)
  admin/              overview, classes, invoices, logbooks
  tutor/              overview, schedule, logbooks, earnings
  student/            overview, classes, invoices
```

- **Reads** happen in Server Components using a per-request Supabase client, so RLS
  applies automatically to whoever is signed in.
- **Writes** are Server Actions (one `actions.ts` per feature) that call an RPC and then
  refresh the page data.
- Each role has a layout that checks the signed-in user's role before rendering, and a
  shared `DashboardShell` for the sidebar and navigation.

Shared, non-visual code lives in `lib/` — the Supabase clients, auth helpers, formatting
(Rupiah and WIB dates), and types.

---

## Design system

The Star Generation theme is defined once as Tailwind v4 theme tokens in
`app/globals.css`. Each token becomes a utility class, so the brand colours are used by
name rather than copied as hex values around the codebase.

| Token | Value | Used for |
|-------|-------|----------|
| `navy` | `#2F3F5F` | primary text, sidebar, primary buttons |
| `gold` | `#F1C019` | accent, highlights, active states |
| `surface` | `#FAFDFF` | cards and page background |
| `cloud` | `#E0E2E7` | borders |
| `muted` | `#6E7585` | muted text |
| `success` | `#0AB848` | Paid, Approved |
| `destructive` | `#FF2819` | destructive actions |

Type is **DM Sans** (loaded as a Next.js font), and cards use a **6px radius**
(`rounded-card`), both from the brief.

Reusable UI pieces live in `components/ui/` (`Button`, `Card`, `Badge`, `StatCard`), with
a shared `StatusBadge` for the Paid / Approved / Draft states. Feature-specific forms sit
next to their role under `components/admin`, `components/tutor`, and `components/student`.
This keeps the small shared vocabulary in one place and the one-off forms close to where
they are used.
