-- Phase 4: programs, program_registrations, register/cancel/payment-status RPCs

-- ============================================================================
-- programs
-- ============================================================================

create table programs (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  instructor_name text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  capacity int not null check (capacity > 0),
  price_cents int,
  status text not null default 'published' check (status in ('draft', 'published', 'cancelled')),
  created_by uuid references profiles (id),
  created_at timestamptz not null default now()
);

alter table programs enable row level security;

create policy "authenticated can read published programs" on programs
  for select using (status = 'published' or is_admin());

create policy "admin manages programs" on programs
  for all using (is_admin()) with check (is_admin());

-- ============================================================================
-- program_registrations
-- ============================================================================

create table program_registrations (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references programs (id) on delete cascade,
  profile_id uuid not null references profiles (id),
  status text not null default 'registered' check (status in ('registered', 'waitlisted', 'cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'paid', 'waived')),
  waitlist_position int,
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz
);

create unique index program_registrations_active_unique
  on program_registrations (program_id, profile_id)
  where status in ('registered', 'waitlisted');

alter table program_registrations enable row level security;

create policy "self or admin can read registration" on program_registrations
  for select using (profile_id = auth.uid() or is_admin());

-- Identity-free per-program counts (like court_availability) so members can see
-- how full a program is without reading other members' registration rows. The
-- view runs as owner, bypassing program_registrations RLS; it exposes counts
-- only, no identities.
create view program_availability as
  select
    p.id as program_id,
    p.capacity,
    count(r.*) filter (where r.status = 'registered') as registered_count,
    count(r.*) filter (where r.status = 'waitlisted') as waitlisted_count
  from programs p
  left join program_registrations r on r.program_id = p.id
  where p.status = 'published'
  group by p.id, p.capacity;

grant select on program_availability to authenticated;

-- ============================================================================
-- register_for_program(): capacity + waitlist, serialized per-program.
-- ============================================================================

create or replace function register_for_program(p_program_id uuid) returns program_registrations
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_program programs%rowtype;
  v_registered_count int;
  v_next_waitlist_position int;
  v_registration program_registrations%rowtype;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  perform pg_advisory_xact_lock(hashtext(p_program_id::text));

  select * into v_program from programs where id = p_program_id;
  if v_program is null or v_program.status <> 'published' then
    raise exception 'Program not available for registration';
  end if;

  select count(*) into v_registered_count
    from program_registrations
    where program_id = p_program_id and status = 'registered';

  if v_registered_count < v_program.capacity then
    insert into program_registrations (program_id, profile_id, status)
      values (p_program_id, v_user, 'registered')
      returning * into v_registration;
  else
    select coalesce(max(waitlist_position), 0) + 1 into v_next_waitlist_position
      from program_registrations
      where program_id = p_program_id and status = 'waitlisted';

    insert into program_registrations (program_id, profile_id, status, waitlist_position)
      values (p_program_id, v_user, 'waitlisted', v_next_waitlist_position)
      returning * into v_registration;
  end if;

  return v_registration;
exception
  when unique_violation then
    raise exception 'You are already registered for this program';
end;
$$;

grant execute on function register_for_program to authenticated;

-- ============================================================================
-- cancel_registration(): owner or admin; promotes earliest waitlisted member
-- when a 'registered' seat is freed.
-- ============================================================================

create or replace function cancel_registration(p_registration_id uuid) returns program_registrations
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_registration program_registrations%rowtype;
  v_promoted_id uuid;
begin
  select * into v_registration from program_registrations where id = p_registration_id;
  if v_registration is null then
    raise exception 'Registration not found';
  end if;

  if v_registration.profile_id <> v_user and not is_admin() then
    raise exception 'Not authorized to cancel this registration';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_registration.program_id::text));

  update program_registrations
    set status = 'cancelled', cancelled_at = now()
    where id = p_registration_id
    returning * into v_registration;

  if v_registration.status = 'cancelled' then
    select id into v_promoted_id
      from program_registrations
      where program_id = v_registration.program_id and status = 'waitlisted'
      order by waitlist_position asc
      limit 1;

    if v_promoted_id is not null then
      update program_registrations
        set status = 'registered', waitlist_position = null
        where id = v_promoted_id;
    end if;
  end if;

  return v_registration;
end;
$$;

grant execute on function cancel_registration to authenticated;

-- ============================================================================
-- set_registration_payment_status(): admin-only.
-- ============================================================================

create or replace function set_registration_payment_status(
  p_registration_id uuid, p_status text
) returns program_registrations
language plpgsql security definer set search_path = public as $$
declare
  v_registration program_registrations%rowtype;
begin
  if not is_admin() then
    raise exception 'Admin only';
  end if;

  if p_status not in ('unpaid', 'paid', 'waived') then
    raise exception 'Invalid payment status';
  end if;

  update program_registrations
    set payment_status = p_status
    where id = p_registration_id
    returning * into v_registration;

  if v_registration is null then
    raise exception 'Registration not found';
  end if;

  return v_registration;
end;
$$;

grant execute on function set_registration_payment_status to authenticated;
