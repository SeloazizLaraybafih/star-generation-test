-- =============================================================
-- Star Generation — 02 FUNCTIONS (helpers, triggers, views, RPCs)
-- All timestamps are UTC; "month"/"day" are computed in Asia/Jakarta (WIB).
-- The helper functions below are SECURITY DEFINER so they can check
-- ownership/membership regardless of the caller's RLS, and are used by the
-- policies in 03 to keep those policies simple and recursion-free.
-- =============================================================

-- ---------- Access helpers (SECURITY DEFINER) ----------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_class_tutor(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.classes where id = p_class_id and tutor_id = auth.uid());
$$;

create or replace function public.has_paid_for_class(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.enrollments e
    join public.invoices i on i.enrollment_id = e.id
    where e.class_id = p_class_id and e.student_id = auth.uid()
      and e.status = 'active' and i.status = 'paid'
  );
$$;

create or replace function public.can_read_logbook(p_logbook_id uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_class uuid; v_status logbook_status;
begin
  select class_id, status into v_class, v_status from public.logbooks where id = p_logbook_id;
  if v_class is null then return false; end if;
  return public.is_admin()
      or public.is_class_tutor(v_class)
      or (v_status = 'approved' and public.has_paid_for_class(v_class));
end; $$;

create or replace function public.can_write_logbook(p_logbook_id uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v_class uuid;
begin
  select class_id into v_class from public.logbooks where id = p_logbook_id;
  if v_class is null then return false; end if;
  return public.is_admin() or public.is_class_tutor(v_class);
end; $$;

-- hours between two timestamps as numeric (90 min -> 1.50)
create or replace function public.lesson_hours(p_start timestamptz, p_end timestamptz)
returns numeric language sql immutable as $$
  select extract(epoch from (p_end - p_start)) / 3600.0;
$$;

-- =============================================================
-- Triggers (all SECURITY DEFINER: they validate/compute, never return data)
-- =============================================================

create or replace function public.classes_check_tutor()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles where id = new.tutor_id and role = 'tutor') then
    raise exception 'Assigned tutor must be a profile with role = tutor';
  end if;
  return new;
end; $$;
create trigger trg_classes_check_tutor
  before insert or update of tutor_id on public.classes
  for each row execute function public.classes_check_tutor();

create or replace function public.lessons_set_tutor()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  select c.tutor_id into new.tutor_id from public.classes c where c.id = new.class_id;
  if new.tutor_id is null then
    raise exception 'Class % not found for lesson', new.class_id;
  end if;
  return new;
end; $$;
create trigger trg_lessons_set_tutor
  before insert on public.lessons
  for each row execute function public.lessons_set_tutor();

create or replace function public.enrollments_check_capacity()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_capacity integer; v_count integer;
begin
  select capacity into v_capacity from public.classes where id = new.class_id for update;
  if v_capacity is null then raise exception 'Class % not found', new.class_id; end if;
  select count(*) into v_count
    from public.enrollments
    where class_id = new.class_id and status = 'active' and id <> new.id;
  if new.status = 'active' and v_count >= v_capacity then
    raise exception 'Class is full (capacity %)', v_capacity;
  end if;
  return new;
end; $$;
create trigger trg_enrollments_capacity
  before insert or update on public.enrollments
  for each row execute function public.enrollments_check_capacity();

create or replace function public.logbook_entries_validate()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_lesson public.lessons%rowtype; v_logbook public.logbooks%rowtype;
begin
  select * into v_logbook from public.logbooks where id = new.logbook_id;
  select * into v_lesson  from public.lessons  where id = new.lesson_id;

  if v_logbook.status = 'approved' then
    raise exception 'Cannot modify an approved logbook';
  end if;
  if v_lesson.class_id <> v_logbook.class_id then
    raise exception 'Lesson belongs to a different class than the logbook';
  end if;
  if date_trunc('month', v_lesson.starts_at at time zone 'Asia/Jakarta')::date <> v_logbook.month then
    raise exception 'Lesson is not in the logbook month';
  end if;
  if not (v_lesson.status = 'scheduled' and v_lesson.ends_at <= now()) then
    raise exception 'Lesson has not ended yet (or is cancelled)';
  end if;
  return new;
end; $$;
create trigger trg_logbook_entries_validate
  before insert or update on public.logbook_entries
  for each row execute function public.logbook_entries_validate();

create or replace function public.logbook_entries_block_approved_delete()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from public.logbooks where id = old.logbook_id and status = 'approved') then
    raise exception 'Cannot modify an approved logbook';
  end if;
  return old;
end; $$;
create trigger trg_logbook_entries_block_delete
  before delete on public.logbook_entries
  for each row execute function public.logbook_entries_block_approved_delete();

create or replace function public.logbooks_block_update_when_approved()
returns trigger language plpgsql as $$
begin
  if old.status = 'approved' then
    raise exception 'An approved logbook is read-only';
  end if;
  return new;
end; $$;
create trigger trg_logbooks_readonly
  before update on public.logbooks
  for each row execute function public.logbooks_block_update_when_approved();

-- =============================================================
-- View: live "hours remaining" per enrollment.
-- SECURITY INVOKER so it respects the viewer's RLS.
-- =============================================================
create or replace view public.enrollment_balances
with (security_invoker = true) as
  select
    e.id              as enrollment_id,
    e.class_id,
    e.student_id,
    e.hours_purchased,
    coalesce(used.hours_used, 0) as hours_used,
    e.hours_purchased - coalesce(used.hours_used, 0) as hours_remaining
  from public.enrollments e
  left join public.invoices i on i.enrollment_id = e.id
  left join lateral (
    select coalesce(sum(public.lesson_hours(l.starts_at, l.ends_at)), 0) as hours_used
    from public.lessons l
    where l.class_id = e.class_id
      and l.status = 'scheduled'
      and l.ends_at <= now()
      and i.status = 'paid'
      and l.ends_at > i.paid_at
  ) used on true;

-- =============================================================
-- Server-side actions (RPCs). SECURITY DEFINER; each checks the caller.
-- =============================================================

create or replace function public.enroll_in_class(p_class_id uuid, p_hours numeric)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_rate integer; v_enrollment_id uuid; v_invoice_id uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'student') then
    raise exception 'Only students can enroll';
  end if;
  if p_hours is null or p_hours <= 0 then
    raise exception 'Hours must be greater than zero';
  end if;
  select student_rate into v_rate from class_rates where class_id = p_class_id;
  if v_rate is null then raise exception 'Class not found'; end if;

  insert into enrollments (class_id, student_id, hours_purchased, student_rate_snapshot)
  values (p_class_id, auth.uid(), p_hours, v_rate)
  returning id into v_enrollment_id;

  insert into invoices (enrollment_id, amount)
  values (v_enrollment_id, round(p_hours * v_rate))
  returning id into v_invoice_id;

  return v_invoice_id;
exception
  when unique_violation then
    raise exception 'You are already enrolled in this class';
end; $$;

create or replace function public.mark_invoice_paid(p_invoice_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change invoice status'; end if;
  update invoices set status = 'paid', paid_at = now(), paid_by = auth.uid()
    where id = p_invoice_id and status = 'unpaid';
  if not found then raise exception 'Invoice not found or already paid'; end if;
end; $$;

create or replace function public.mark_invoice_unpaid(p_invoice_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change invoice status'; end if;
  update invoices set status = 'unpaid', paid_at = null, paid_by = null
    where id = p_invoice_id and status = 'paid';
  if not found then raise exception 'Invoice not found or not paid'; end if;
end; $$;

create or replace function public.submit_logbook(p_logbook_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_class uuid; v_status logbook_status;
begin
  select class_id, status into v_class, v_status from logbooks where id = p_logbook_id;
  if v_class is null then raise exception 'Logbook not found'; end if;
  if not exists (select 1 from classes where id = v_class and tutor_id = auth.uid()) then
    raise exception 'Only the assigned tutor can submit this logbook';
  end if;
  if v_status <> 'draft' then raise exception 'Only a draft logbook can be submitted'; end if;
  update logbooks set status = 'submitted' where id = p_logbook_id;
end; $$;

create or replace function public.reject_logbook(p_logbook_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_status logbook_status;
begin
  if not public.is_admin() then raise exception 'Only admins can send a logbook back'; end if;
  select status into v_status from logbooks where id = p_logbook_id;
  if v_status is null then raise exception 'Logbook not found'; end if;
  if v_status <> 'submitted' then raise exception 'Only a submitted logbook can be sent back'; end if;
  update logbooks set status = 'draft' where id = p_logbook_id;
end; $$;

create or replace function public.preview_logbook_earnings(p_logbook_id uuid)
returns table (lesson_count integer, total_amount integer)
language plpgsql security definer set search_path = public stable as $$
declare v_class uuid; v_rate integer;
begin
  select class_id into v_class from logbooks where id = p_logbook_id;
  if v_class is null then raise exception 'Logbook not found'; end if;
  if not (public.is_admin() or exists (select 1 from classes where id = v_class and tutor_id = auth.uid())) then
    raise exception 'Not allowed';
  end if;
  select tutor_rate into v_rate from class_rates where class_id = v_class;
  return query
    select count(*)::integer,
           coalesce(sum(round(v_rate * public.lesson_hours(l.starts_at, l.ends_at))), 0)::integer
    from logbook_entries le
    join lessons l on l.id = le.lesson_id
    where le.logbook_id = p_logbook_id;
end; $$;

create or replace function public.approve_logbook(p_logbook_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_class uuid; v_status logbook_status; v_rate integer; v_tutor uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can approve a logbook'; end if;
  select class_id, status into v_class, v_status from logbooks where id = p_logbook_id;
  if v_class is null then raise exception 'Logbook not found'; end if;
  if v_status <> 'submitted' then raise exception 'Only a submitted logbook can be approved'; end if;
  select tutor_rate into v_rate from class_rates where class_id = v_class;
  select tutor_id into v_tutor from classes where id = v_class;

  insert into earnings (lesson_id, logbook_id, tutor_id, amount)
  select l.id, p_logbook_id, v_tutor,
         round(v_rate * public.lesson_hours(l.starts_at, l.ends_at))
  from logbook_entries le
  join lessons l on l.id = le.lesson_id
  where le.logbook_id = p_logbook_id
  on conflict (lesson_id) do nothing;   -- never double-pay

  update logbooks
    set status = 'approved', approved_by = auth.uid(), approved_at = now()
    where id = p_logbook_id;
end; $$;
