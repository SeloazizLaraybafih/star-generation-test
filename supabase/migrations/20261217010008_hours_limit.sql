-- =============================================================
-- Hard limit: a lesson can never commit more hours than a paid
-- student has left in their package.
--
-- Before this, `hours_remaining` was only a number on a screen. A tutor
-- could keep scheduling lessons past a student's package and the balance
-- would quietly go negative once those lessons ended, which means
-- teaching that nobody paid for.
--
-- The check counts every lesson that is still 'scheduled' and ends after
-- the student paid, including lessons in the future. Counting only
-- lessons that have already ended would let a tutor schedule a year of
-- lessons up front and only discover the shortfall as they happened.
--
-- A group class is limited by its smallest remaining package: the lesson
-- is one event for everyone, so it cannot run for some students and not
-- others. The student who is short has to buy more hours first.
--
-- Enforced as a trigger, not in the server action, so it holds for any
-- caller -- including the API, SQL and any future screen.
-- =============================================================
create or replace function public.lessons_check_student_hours()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_needed numeric := public.lesson_hours(new.starts_at, new.ends_at);
  v_name   text;
  v_left   numeric;
begin
  -- Cancelling frees hours up; it can never push anyone over.
  if new.status = 'cancelled' then
    return new;
  end if;

  -- The worst-off paid student in this class, if the lesson does not fit.
  select p.full_name, e.hours_purchased - c.committed
    into v_name, v_left
  from enrollments e
  join invoices i on i.enrollment_id = e.id and i.status = 'paid'
  join profiles p on p.id = e.student_id
  cross join lateral (
    select coalesce(sum(public.lesson_hours(l.starts_at, l.ends_at)), 0) as committed
    from lessons l
    where l.class_id = e.class_id
      and l.status = 'scheduled'
      and l.ends_at > i.paid_at
      -- On UPDATE, exclude the row being changed: its old hours are being
      -- replaced by the new ones, not added to them.
      and (tg_op = 'INSERT' or l.id <> new.id)
  ) c
  where e.class_id = new.class_id
    and e.status = 'active'
    and e.hours_purchased - c.committed < v_needed
  order by e.hours_purchased - c.committed
  limit 1;

  if found then
    -- No explicit errcode: the default P0001 keeps this message distinct
    -- from the overlap (23P01) and end-before-start (23514) violations, so
    -- the tutor sees this sentence rather than a generic one.
    raise exception
      'Not enough hours: % has % left and this lesson needs %. The student must buy more hours first.',
      v_name, round(v_left, 2), round(v_needed, 2);
  end if;

  return new;
end; $$;

drop trigger if exists trg_lessons_check_hours on public.lessons;
create trigger trg_lessons_check_hours
  before insert or update of starts_at, ends_at, status on public.lessons
  for each row execute function public.lessons_check_student_hours();
