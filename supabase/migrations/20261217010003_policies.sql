-- =============================================================
-- Star Generation — 03 POLICIES (Row-Level Security)
-- Enforced by Postgres on every query, so the rules hold even through the
-- raw API, not just the UI. Default-deny: no matching policy = refused.
-- Checks use the SECURITY DEFINER helpers from 02.
-- =============================================================

alter table public.profiles        enable row level security;
alter table public.classes         enable row level security;
alter table public.class_rates     enable row level security;
alter table public.enrollments     enable row level security;
alter table public.invoices        enable row level security;
alter table public.lessons         enable row level security;
alter table public.logbooks        enable row level security;
alter table public.logbook_entries enable row level security;
alter table public.earnings        enable row level security;

-- ---------- profiles ----------
create policy profiles_select on public.profiles
  for select to authenticated using (true);
create policy profiles_admin_write on public.profiles
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- classes (no rates here) ----------
-- Admin: all. Tutor: their own classes. Student: classes they've paid for.
create policy classes_select on public.classes
  for select to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or public.has_paid_for_class(id));
create policy classes_admin_write on public.classes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- class_rates (the sensitive money) ----------
-- Admin only. Tutors/students never read rates; the RPCs (SECURITY DEFINER)
-- read them internally when enrolling / computing earnings.
create policy class_rates_admin_all on public.class_rates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- enrollments ----------
create policy enrollments_select on public.enrollments
  for select to authenticated
  using (public.is_admin() or student_id = auth.uid());
create policy enrollments_admin_update on public.enrollments
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- invoices ----------
create policy invoices_select on public.invoices
  for select to authenticated
  using (
    public.is_admin()
    or exists (select 1 from public.enrollments e
               where e.id = invoices.enrollment_id and e.student_id = auth.uid())
  );

-- ---------- lessons ----------
create policy lessons_select on public.lessons
  for select to authenticated
  using (public.is_admin() or tutor_id = auth.uid() or public.has_paid_for_class(class_id));
create policy lessons_write on public.lessons
  for all to authenticated
  using (public.is_admin() or public.is_class_tutor(class_id))
  with check (public.is_admin() or public.is_class_tutor(class_id));

-- ---------- logbooks ----------
create policy logbooks_select on public.logbooks
  for select to authenticated using (public.can_read_logbook(id));
create policy logbooks_write on public.logbooks
  for all to authenticated
  using (public.is_admin() or public.is_class_tutor(class_id))
  with check (public.is_admin() or public.is_class_tutor(class_id));

-- ---------- logbook_entries ----------
create policy logbook_entries_select on public.logbook_entries
  for select to authenticated using (public.can_read_logbook(logbook_id));
create policy logbook_entries_write on public.logbook_entries
  for all to authenticated
  using (public.can_write_logbook(logbook_id))
  with check (public.can_write_logbook(logbook_id));

-- ---------- earnings ----------
create policy earnings_select on public.earnings
  for select to authenticated
  using (public.is_admin() or tutor_id = auth.uid());

-- =============================================================
-- Grants. RLS narrows these further per row/action above.
-- =============================================================
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.enrollment_balances to authenticated;

-- Only authenticated users may call the action functions (not anonymous).
revoke all on function
  public.enroll_in_class(uuid, numeric),
  public.mark_invoice_paid(uuid),
  public.mark_invoice_unpaid(uuid),
  public.submit_logbook(uuid),
  public.reject_logbook(uuid),
  public.preview_logbook_earnings(uuid),
  public.approve_logbook(uuid)
  from public, anon;
grant execute on function
  public.enroll_in_class(uuid, numeric),
  public.mark_invoice_paid(uuid),
  public.mark_invoice_unpaid(uuid),
  public.submit_logbook(uuid),
  public.reject_logbook(uuid),
  public.preview_logbook_earnings(uuid),
  public.approve_logbook(uuid)
  to authenticated;
