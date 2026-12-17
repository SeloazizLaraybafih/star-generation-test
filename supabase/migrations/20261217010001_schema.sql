-- =============================================================
-- Star Generation — 01 SCHEMA  (extensions, enums, tables)
-- Run order: schema -> functions -> policies, then seed.sql
-- Money is stored as INTEGER Rupiah (IDR has no cents) to avoid
-- floating-point rounding bugs. Hours are numeric(6,2) (e.g. 1.50).
-- =============================================================

create extension if not exists pgcrypto;   -- gen_random_uuid(), crypt() for seeding
create extension if not exists btree_gist;  -- needed for the tutor "no overlap" constraint

-- ---------- Enums ----------
create type user_role         as enum ('admin', 'tutor', 'student');
create type enrollment_status as enum ('active', 'cancelled');
create type invoice_status    as enum ('unpaid', 'paid');
create type lesson_status     as enum ('scheduled', 'cancelled');
create type logbook_status    as enum ('draft', 'submitted', 'approved');

-- ---------- profiles ----------
create table public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text not null,
  role       user_role not null,
  created_at timestamptz not null default now()
);

-- ---------- classes ----------
-- No rates here on purpose: this row is visible to the assigned tutor and to
-- paid students, so ownership/membership checks can read it. Rates live in
-- class_rates (admin-only) so tutors and students can never read them.
create table public.classes (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  capacity   integer not null check (capacity > 0),
  tutor_id   uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);
create index on public.classes (tutor_id);

-- ---------- class_rates ----------
-- Admin-only. student_rate = IDR/hour students pay; tutor_rate = IDR/hour the
-- tutor earns. Margin = student_rate - tutor_rate.
create table public.class_rates (
  class_id     uuid primary key references public.classes(id) on delete cascade,
  student_rate integer not null check (student_rate >= 0),
  tutor_rate   integer not null check (tutor_rate >= 0)
);

-- ---------- enrollments ----------
-- student_rate_snapshot freezes the price at purchase time, so later rate
-- changes never affect someone who already paid.
create table public.enrollments (
  id                    uuid primary key default gen_random_uuid(),
  class_id              uuid not null references public.classes(id) on delete cascade,
  student_id            uuid not null references public.profiles(id),
  hours_purchased       numeric(6,2) not null check (hours_purchased > 0),
  student_rate_snapshot integer not null check (student_rate_snapshot >= 0),
  status                enrollment_status not null default 'active',
  created_at            timestamptz not null default now(),
  unique (class_id, student_id)   -- RULE: no duplicate enrollment
);
create index on public.enrollments (student_id);

-- ---------- invoices ----------
create table public.invoices (
  id            uuid primary key default gen_random_uuid(),
  enrollment_id uuid not null unique references public.enrollments(id) on delete cascade,
  amount        integer not null check (amount >= 0),
  status        invoice_status not null default 'unpaid',
  paid_at       timestamptz,
  paid_by       uuid references public.profiles(id),
  created_at    timestamptz not null default now(),
  constraint invoice_paid_consistency check ((status = 'paid') = (paid_at is not null))
);

-- ---------- lessons ----------
-- tutor_id is copied from the class on insert (see functions). The exclusion
-- constraint stops a tutor's non-cancelled lessons from overlapping in time.
-- A lesson has "ended" when ends_at <= now() and status = 'scheduled'.
create table public.lessons (
  id         uuid primary key default gen_random_uuid(),
  class_id   uuid not null references public.classes(id) on delete cascade,
  tutor_id   uuid not null references public.profiles(id),
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  status     lesson_status not null default 'scheduled',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),                               -- RULE: end after start
  constraint no_tutor_overlap exclude using gist (           -- RULE: no tutor overlap
    tutor_id with =,
    tstzrange(starts_at, ends_at) with &&
  ) where (status <> 'cancelled')
);
create index on public.lessons (class_id);

-- ---------- logbooks ----------
create table public.logbooks (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes(id) on delete cascade,
  month       date not null,
  status      logbook_status not null default 'draft',
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (class_id, month),                                   -- RULE: one per class/month
  check (month = date_trunc('month', month)::date),
  constraint logbook_approved_consistency check ((status = 'approved') = (approved_at is not null))
);

-- ---------- logbook_entries ----------
create table public.logbook_entries (
  id             uuid primary key default gen_random_uuid(),
  logbook_id     uuid not null references public.logbooks(id) on delete cascade,
  lesson_id      uuid not null unique references public.lessons(id),
  topic          text not null,
  activities     text not null,
  observation    text not null,
  recommendation text not null,
  created_at     timestamptz not null default now()
);
create index on public.logbook_entries (logbook_id);

-- ---------- earnings ----------
-- unique(lesson_id) guarantees a tutor is paid at most once per lesson.
create table public.earnings (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null unique references public.lessons(id),
  logbook_id uuid not null references public.logbooks(id) on delete cascade,
  tutor_id   uuid not null references public.profiles(id),
  amount     integer not null check (amount >= 0),
  created_at timestamptz not null default now()
);
create index on public.earnings (tutor_id);
