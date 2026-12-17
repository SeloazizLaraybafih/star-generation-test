-- =============================================================
-- Star Generation — 06 CLASS MEDIA
-- Adds a description and a cover image to classes, a Storage bucket for the
-- images (public to read, admin-only to write), and extends the class RPCs.
-- =============================================================

alter table public.classes
  add column if not exists description text,
  add column if not exists image_url   text;

-- ---------- Storage bucket for class cover images ----------
insert into storage.buckets (id, name, public)
values ('class-images', 'class-images', true)
on conflict (id) do nothing;

-- Anyone may read a cover image (the bucket is public, images are not sensitive).
drop policy if exists class_images_read on storage.objects;
create policy class_images_read on storage.objects
  for select
  using (bucket_id = 'class-images');

-- Only admins may upload / replace / remove them.
drop policy if exists class_images_admin_write on storage.objects;
create policy class_images_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'class-images' and public.is_admin())
  with check (bucket_id = 'class-images' and public.is_admin());

-- =============================================================
-- Class RPCs, now carrying description + image_url.
-- Dropped first because the parameter list changed (otherwise Postgres
-- would create an overload instead of replacing).
-- =============================================================
drop function if exists public.create_class(text, integer, integer, integer, uuid);
drop function if exists public.update_class(uuid, text, integer, integer, integer, uuid);

create or replace function public.create_class(
  p_name         text,
  p_student_rate integer,
  p_tutor_rate   integer,
  p_capacity     integer,
  p_tutor_id     uuid,
  p_description  text default null,
  p_image_url    text default null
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

  insert into classes (name, capacity, tutor_id, description, image_url)
  values (trim(p_name), p_capacity, p_tutor_id,
          nullif(trim(coalesce(p_description, '')), ''),
          nullif(trim(coalesce(p_image_url, '')), ''))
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
  p_tutor_id     uuid,
  p_description  text default null,
  p_image_url    text default null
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

  select count(*) into v_active from enrollments where class_id = p_class_id and status = 'active';
  if p_capacity < v_active then
    raise exception 'Capacity cannot be below current enrollment (%)', v_active;
  end if;

  update classes
    set name        = trim(p_name),
        capacity    = p_capacity,
        tutor_id    = p_tutor_id,
        description = nullif(trim(coalesce(p_description, '')), ''),
        image_url   = nullif(trim(coalesce(p_image_url, '')), '')
    where id = p_class_id;
  update class_rates set student_rate = p_student_rate, tutor_rate = p_tutor_rate
    where class_id = p_class_id;
end; $$;

-- =============================================================
-- Catalog now also returns the description and cover image.
-- =============================================================
drop function if exists public.class_catalog();

create or replace function public.class_catalog()
returns table (
  id               uuid,
  name             text,
  description      text,
  image_url        text,
  capacity         integer,
  seats_taken      integer,
  seats_left       integer,
  student_rate     integer,
  already_enrolled boolean
) language sql stable security definer set search_path = public as $$
  select
    c.id,
    c.name,
    c.description,
    c.image_url,
    c.capacity,
    coalesce(cnt.taken, 0)::integer,
    (c.capacity - coalesce(cnt.taken, 0))::integer,
    case
      when public.is_admin()
        or exists (select 1 from profiles where id = auth.uid() and role = 'student')
      then cr.student_rate
      else null
    end,
    exists (
      select 1 from enrollments e
      where e.class_id = c.id and e.student_id = auth.uid() and e.status = 'active'
    )
  from classes c
  join class_rates cr on cr.class_id = c.id
  left join (
    select class_id, count(*) as taken
    from enrollments where status = 'active' group by class_id
  ) cnt on cnt.class_id = c.id
  order by c.name;
$$;

-- ---------- Grants ----------
revoke all on function
  public.create_class(text, integer, integer, integer, uuid, text, text),
  public.update_class(uuid, text, integer, integer, integer, uuid, text, text),
  public.class_catalog()
  from public, anon;
grant execute on function
  public.create_class(text, integer, integer, integer, uuid, text, text),
  public.update_class(uuid, text, integer, integer, integer, uuid, text, text),
  public.class_catalog()
  to authenticated;
