-- =============================================================
-- Star Generation — 04 SEED
-- Creates the auth logins, their profiles, and one class (capacity 2).
-- Targets Supabase's GoTrue auth schema. Safe to re-run (ON CONFLICT).
--
-- SEEDED LOGINS (all share the same password):
--   Password: Password123!
--   admin@stargeneration.net     (admin)
--   tutor1@stargeneration.net    (tutor)  <- assigned to the seeded class
--   tutor2@stargeneration.net    (tutor)
--   student1@stargeneration.net  (student)
--   student2@stargeneration.net  (student)
--   student3@stargeneration.net  (student)
-- =============================================================

-- ---------- Auth users ----------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
)
values
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000a0001', 'authenticated', 'authenticated', 'admin@stargeneration.net',    crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000b0001', 'authenticated', 'authenticated', 'tutor1@stargeneration.net',   crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000b0002', 'authenticated', 'authenticated', 'tutor2@stargeneration.net',   crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000c0001', 'authenticated', 'authenticated', 'student1@stargeneration.net', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000c0002', 'authenticated', 'authenticated', 'student2@stargeneration.net', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-0000000c0003', 'authenticated', 'authenticated', 'student3@stargeneration.net', crypt('Password123!', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

-- ---------- Auth identities (required for email/password sign-in) ----------
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000a0001', '00000000-0000-0000-0000-0000000a0001', jsonb_build_object('sub','00000000-0000-0000-0000-0000000a0001','email','admin@stargeneration.net'),    'email', now(), now(), now()),
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000b0001', '00000000-0000-0000-0000-0000000b0001', jsonb_build_object('sub','00000000-0000-0000-0000-0000000b0001','email','tutor1@stargeneration.net'),   'email', now(), now(), now()),
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000b0002', '00000000-0000-0000-0000-0000000b0002', jsonb_build_object('sub','00000000-0000-0000-0000-0000000b0002','email','tutor2@stargeneration.net'),   'email', now(), now(), now()),
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000c0001', '00000000-0000-0000-0000-0000000c0001', jsonb_build_object('sub','00000000-0000-0000-0000-0000000c0001','email','student1@stargeneration.net'), 'email', now(), now(), now()),
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000c0002', '00000000-0000-0000-0000-0000000c0002', jsonb_build_object('sub','00000000-0000-0000-0000-0000000c0002','email','student2@stargeneration.net'), 'email', now(), now(), now()),
  (gen_random_uuid(), '00000000-0000-0000-0000-0000000c0003', '00000000-0000-0000-0000-0000000c0003', jsonb_build_object('sub','00000000-0000-0000-0000-0000000c0003','email','student3@stargeneration.net'), 'email', now(), now(), now())
on conflict do nothing;

-- ---------- Profiles ----------
insert into public.profiles (id, full_name, role) values
  ('00000000-0000-0000-0000-0000000a0001', 'Admin User',  'admin'),
  ('00000000-0000-0000-0000-0000000b0001', 'Tutor One',   'tutor'),
  ('00000000-0000-0000-0000-0000000b0002', 'Tutor Two',   'tutor'),
  ('00000000-0000-0000-0000-0000000c0001', 'Student One', 'student'),
  ('00000000-0000-0000-0000-0000000c0002', 'Student Two', 'student'),
  ('00000000-0000-0000-0000-0000000c0003', 'Student Three','student')
on conflict (id) do nothing;

-- ---------- One class, capacity 2, taught by Tutor One ----------
insert into public.classes (id, name, capacity, tutor_id, description) values
  ('00000000-0000-0000-0000-00000d000001', 'Beginner Mathematics — Group A', 2,
   '00000000-0000-0000-0000-0000000b0001',
   'Small-group maths for beginners: fractions, decimals and problem solving, with weekly practice and a short recap every session.')
on conflict (id) do nothing;

-- Rates in IDR/hour: students pay 150,000, tutor earns 100,000 (margin 50,000).
insert into public.class_rates (class_id, student_rate, tutor_rate) values
  ('00000000-0000-0000-0000-00000d000001', 150000, 100000)
on conflict (class_id) do nothing;

-- =============================================================
-- DEMO ACTIVITY (optional) — makes the app look like a system already in use:
-- two more classes, enrollments (paid + unpaid), past & upcoming lessons, and
-- logbooks in every state (approved w/ earnings, submitted, draft).
-- All business rules still apply (capacity, overlap, "entry only for an ended
-- lesson", month match, one earning per lesson) — this block just satisfies
-- them the same way the app would. Guarded so it runs only once.
-- Remove this whole block if you want the bare required seed.
-- =============================================================
do $$
declare
  wib_month date := date_trunc('month', now() at time zone 'Asia/Jakarta')::date;
begin
  if exists (select 1 from public.classes where id = '00000000-0000-0000-0000-00000d000002') then
    return; -- demo data already present
  end if;

  -- ---------- Two more classes (so both tutors + all students are active) ----------
  insert into public.classes (id, name, capacity, tutor_id, description) values
    ('00000000-0000-0000-0000-00000d000002', 'Intermediate English — Group B', 3, '00000000-0000-0000-0000-0000000b0002',
     'Conversational and written English for intermediate learners: grammar in context, reading passages and speaking practice every week.'),
    ('00000000-0000-0000-0000-00000d000003', 'Physics Foundations — Group C',  2, '00000000-0000-0000-0000-0000000b0001',
     'Foundational physics built around experiments: motion, forces and energy, explained with worked examples and simple demonstrations.');
  insert into public.class_rates (class_id, student_rate, tutor_rate) values
    ('00000000-0000-0000-0000-00000d000002', 175000, 110000),
    ('00000000-0000-0000-0000-00000d000003', 200000, 130000);

  -- ---------- Enrollments (Math A fills to 2/2) ----------
  insert into public.enrollments (id, class_id, student_id, hours_purchased, student_rate_snapshot) values
    ('00000000-0000-0000-0000-00000e000001', '00000000-0000-0000-0000-00000d000001', '00000000-0000-0000-0000-0000000c0001', 12, 150000),
    ('00000000-0000-0000-0000-00000e000002', '00000000-0000-0000-0000-00000d000001', '00000000-0000-0000-0000-0000000c0002', 10, 150000),
    ('00000000-0000-0000-0000-00000e000003', '00000000-0000-0000-0000-00000d000002', '00000000-0000-0000-0000-0000000c0001',  8, 175000),
    ('00000000-0000-0000-0000-00000e000004', '00000000-0000-0000-0000-00000d000002', '00000000-0000-0000-0000-0000000c0003', 15, 175000),
    ('00000000-0000-0000-0000-00000e000005', '00000000-0000-0000-0000-00000d000003', '00000000-0000-0000-0000-0000000c0002',  6, 200000);

  -- ---------- Invoices (mix of paid and unpaid; paid dates in the past) ----------
  insert into public.invoices (id, enrollment_id, amount, status, paid_at, paid_by) values
    ('00000000-0000-0000-0000-00000f000001', '00000000-0000-0000-0000-00000e000001', 1800000, 'paid',   now() - interval '15 days', '00000000-0000-0000-0000-0000000c0001'),
    ('00000000-0000-0000-0000-00000f000002', '00000000-0000-0000-0000-00000e000002', 1500000, 'unpaid', null, null),
    ('00000000-0000-0000-0000-00000f000003', '00000000-0000-0000-0000-00000e000003', 1400000, 'paid',   now() - interval '12 days', '00000000-0000-0000-0000-0000000c0001'),
    ('00000000-0000-0000-0000-00000f000004', '00000000-0000-0000-0000-00000e000004', 2625000, 'paid',   now() - interval '20 days', '00000000-0000-0000-0000-0000000c0003'),
    ('00000000-0000-0000-0000-00000f000005', '00000000-0000-0000-0000-00000e000005', 1200000, 'unpaid', null, null);

  -- ---------- Lessons (tutor_id is filled automatically by trigger) ----------
  -- Math A (tutor1): two ended today (1.5h each) + one upcoming
  insert into public.lessons (id, class_id, starts_at, ends_at, status) values
    ('00000000-0000-0000-0000-0000001a0001', '00000000-0000-0000-0000-00000d000001', now() - interval '6 hours',          now() - interval '4 hours 30 minutes', 'scheduled'),
    ('00000000-0000-0000-0000-0000001a0002', '00000000-0000-0000-0000-00000d000001', now() - interval '3 hours',          now() - interval '1 hour 30 minutes',  'scheduled'),
    ('00000000-0000-0000-0000-0000001a0003', '00000000-0000-0000-0000-00000d000001', now() + interval '3 days',           now() + interval '3 days 1 hour 30 minutes', 'scheduled'),
  -- English B (tutor2): one ended today (1h) + one upcoming
    ('00000000-0000-0000-0000-0000001b0001', '00000000-0000-0000-0000-00000d000002', now() - interval '5 hours',          now() - interval '4 hours',            'scheduled'),
    ('00000000-0000-0000-0000-0000001b0002', '00000000-0000-0000-0000-00000d000002', now() + interval '2 days',           now() + interval '2 days 1 hour',      'scheduled'),
  -- Physics C (tutor1): one upcoming
    ('00000000-0000-0000-0000-0000001c0002', '00000000-0000-0000-0000-00000d000003', now() + interval '5 days',           now() + interval '5 days 2 hours',     'scheduled');

  -- ---------- Math A logbook: APPROVED (insert draft, add entries, then approve) ----------
  insert into public.logbooks (id, class_id, month, status)
    values ('00000000-0000-0000-0000-00000090b001', '00000000-0000-0000-0000-00000d000001', wib_month, 'draft');
  insert into public.logbook_entries (logbook_id, lesson_id, topic, activities, observation, recommendation) values
    ('00000000-0000-0000-0000-00000090b001', '00000000-0000-0000-0000-0000001a0001', 'Fractions', 'Worked examples on the board, then group practice', 'Students grasped equivalent fractions quickly', 'Revisit mixed numbers next session'),
    ('00000000-0000-0000-0000-00000090b001', '00000000-0000-0000-0000-0000001a0002', 'Decimals',  'Converting fractions to decimals with worksheets',  'Confident overall; two need help with place value', 'Short recap quiz next time');
  update public.logbooks
    set status = 'approved', approved_by = '00000000-0000-0000-0000-0000000a0001', approved_at = now() - interval '1 hour'
    where id = '00000000-0000-0000-0000-00000090b001';
  -- Earnings: tutor rate 100,000 x 1.5h = 150,000 per lesson (as approve_logbook would compute)
  insert into public.earnings (lesson_id, logbook_id, tutor_id, amount) values
    ('00000000-0000-0000-0000-0000001a0001', '00000000-0000-0000-0000-00000090b001', '00000000-0000-0000-0000-0000000b0001', 150000),
    ('00000000-0000-0000-0000-0000001a0002', '00000000-0000-0000-0000-00000090b001', '00000000-0000-0000-0000-0000000b0001', 150000);

  -- ---------- English B logbook: SUBMITTED (waiting for admin approval) ----------
  insert into public.logbooks (id, class_id, month, status)
    values ('00000000-0000-0000-0000-00000090b002', '00000000-0000-0000-0000-00000d000002', wib_month, 'submitted');
  insert into public.logbook_entries (logbook_id, lesson_id, topic, activities, observation, recommendation) values
    ('00000000-0000-0000-0000-00000090b002', '00000000-0000-0000-0000-0000001b0001', 'Present Perfect', 'Reading passage and sentence drills', 'Good participation; pronunciation improving', 'Introduce past perfect for contrast next week');

  -- ---------- Physics C logbook: DRAFT (started, no entries yet) ----------
  insert into public.logbooks (id, class_id, month, status)
    values ('00000000-0000-0000-0000-00000090b003', '00000000-0000-0000-0000-00000d000003', wib_month, 'draft');
end $$;
