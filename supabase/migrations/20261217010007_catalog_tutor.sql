-- =============================================================
-- Students browse the catalogue before enrolling, so the class
-- detail page has to render for a class they cannot read directly
-- (RLS on `classes` only exposes classes they have paid for).
-- class_catalog() is SECURITY DEFINER, so it is the one place that
-- can safely surface the tutor's name to a prospective student.
--
-- Only the tutor's name is exposed -- never the tutor rate, which
-- stays admin-only.
-- =============================================================
drop function if exists public.class_catalog();

create or replace function public.class_catalog()
returns table (
  id               uuid,
  name             text,
  description      text,
  image_url        text,
  tutor_name       text,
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
    t.full_name,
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
  left join profiles t on t.id = c.tutor_id
  left join (
    select class_id, count(*) as taken
    from enrollments where status = 'active' group by class_id
  ) cnt on cnt.class_id = c.id
  order by c.name;
$$;

-- ---------- Grants ----------
revoke all on function public.class_catalog() from public, anon;
grant execute on function public.class_catalog() to authenticated;
