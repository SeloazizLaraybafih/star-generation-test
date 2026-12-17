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
insert into public.classes (id, name, capacity, tutor_id) values
  ('00000000-0000-0000-0000-00000d000001', 'Beginner Mathematics — Group A', 2,
   '00000000-0000-0000-0000-0000000b0001')
on conflict (id) do nothing;

-- Rates in IDR/hour: students pay 150,000, tutor earns 100,000 (margin 50,000).
insert into public.class_rates (class_id, student_rate, tutor_rate) values
  ('00000000-0000-0000-0000-00000d000001', 150000, 100000)
on conflict (class_id) do nothing;
