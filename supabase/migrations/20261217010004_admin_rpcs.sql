-- =============================================================
-- Star Generation — 04 ADMIN RPCs
-- Creating/updating a class spans two tables (classes + class_rates), so we do
-- it atomically in a SECURITY DEFINER function that checks the caller is admin.
-- =============================================================

create or replace function public.create_class(
  p_name         text,
  p_student_rate integer,
  p_tutor_rate   integer,
  p_capacity     integer,
  p_tutor_id     uuid
) returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Only admins can create classes'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Class name is required'; end if;
  if p_student_rate < 0 or p_tutor_rate < 0 then raise exception 'Rates must be zero or more'; end if;
  if p_capacity < 1 then raise exception 'Capacity must be at least 1'; end if;
  if not exists (select 1 from profiles where id = p_tutor_id and role = 'tutor') then
    raise exception 'Assigned tutor must be a tutor';
  end if;

  insert into classes (name, capacity, tutor_id)
  values (trim(p_name), p_capacity, p_tutor_id)
  returning id into v_id;

  insert into class_rates (class_id, student_rate, tutor_rate)
  values (v_id, p_student_rate, p_tutor_rate);

  return v_id;
end; $$;

create or replace function public.update_class(
  p_class_id     uuid,
  p_name         text,
  p_student_rate integer,
  p_tutor_rate   integer,
  p_capacity     integer,
  p_tutor_id     uuid
) returns void language plpgsql security definer set search_path = public as $$
declare v_active integer;
begin
  if not public.is_admin() then raise exception 'Only admins can update classes'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Class name is required'; end if;
  if p_student_rate < 0 or p_tutor_rate < 0 then raise exception 'Rates must be zero or more'; end if;
  if not exists (select 1 from classes where id = p_class_id) then raise exception 'Class not found'; end if;
  if not exists (select 1 from profiles where id = p_tutor_id and role = 'tutor') then
    raise exception 'Assigned tutor must be a tutor';
  end if;

  -- Capacity can't drop below the number of students already enrolled.
  select count(*) into v_active from enrollments where class_id = p_class_id and status = 'active';
  if p_capacity < v_active then
    raise exception 'Capacity cannot be below current enrollment (%)', v_active;
  end if;

  -- Note: existing paid students keep their rate snapshot; existing lessons keep
  -- their original tutor. Only future enrollments/lessons use the new values.
  update classes set name = trim(p_name), capacity = p_capacity, tutor_id = p_tutor_id
    where id = p_class_id;
  update class_rates set student_rate = p_student_rate, tutor_rate = p_tutor_rate
    where class_id = p_class_id;
end; $$;

revoke all on function
  public.create_class(text, integer, integer, integer, uuid),
  public.update_class(uuid, text, integer, integer, integer, uuid)
  from public, anon;
grant execute on function
  public.create_class(text, integer, integer, integer, uuid),
  public.update_class(uuid, text, integer, integer, integer, uuid)
  to authenticated;
