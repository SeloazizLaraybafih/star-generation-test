-- =============================================================
-- Star Generation — 05 STUDENT RPCs
-- =============================================================

-- A browseable catalog so students can discover classes to enroll in BEFORE
-- they can see the class via RLS. SECURITY DEFINER so it can read class_rates,
-- but student_rate is only revealed to students/admins (never to tutors), and
-- tutor_rate is never exposed at all.
create or replace function public.class_catalog()
returns table (
  id               uuid,
  name             text,
  capacity         integer,
  seats_taken      integer,
  seats_left       integer,
  student_rate     integer,
  already_enrolled boolean
) language sql stable security definer set search_path = public as $$
  select
    c.id,
    c.name,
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

-- Pay an invoice (simulated). The student may pay their OWN invoice; an admin
-- may pay any. Undo stays admin-only (mark_invoice_unpaid).
create or replace function public.pay_invoice(p_invoice_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_student uuid;
begin
  select e.student_id into v_student
  from invoices i
  join enrollments e on e.id = i.enrollment_id
  where i.id = p_invoice_id;

  if v_student is null then raise exception 'Invoice not found'; end if;
  if not (public.is_admin() or v_student = auth.uid()) then
    raise exception 'You can only pay your own invoice';
  end if;

  update invoices set status = 'paid', paid_at = now(), paid_by = auth.uid()
    where id = p_invoice_id and status = 'unpaid';
  if not found then raise exception 'Invoice not found or already paid'; end if;
end; $$;

revoke all on function public.class_catalog() from public, anon;
revoke all on function public.pay_invoice(uuid) from public, anon;
grant execute on function public.class_catalog() to authenticated;
grant execute on function public.pay_invoice(uuid) to authenticated;
