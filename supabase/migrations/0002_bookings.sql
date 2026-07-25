-- Phase 2: bookings, booking_players, release-window logic, create_booking()/cancel_booking() RPCs

-- ============================================================================
-- bookings
-- ============================================================================

create table bookings (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references courts (id),
  created_by uuid not null references profiles (id),
  start_at timestamptz not null,
  end_at timestamptz not null,
  duration_minutes int not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  cancelled_at timestamptz,
  cancelled_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  constraint bookings_duration_matches
    check (duration_minutes = extract(epoch from (end_at - start_at)) / 60)
);

-- Anti-double-booking guarantee enforced by Postgres itself (immune to app-layer races).
alter table bookings add constraint bookings_no_overlap
  exclude using gist (
    court_id with =,
    tstzrange(start_at, end_at) with &&
  ) where (status = 'confirmed');

create index bookings_court_start_idx on bookings (court_id, start_at);
create index bookings_created_by_idx on bookings (created_by, status, start_at);

-- ============================================================================
-- booking_players (tagged players; organizer also gets a row)
-- ============================================================================

create table booking_players (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings (id) on delete cascade,
  profile_id uuid not null references profiles (id),
  is_organizer boolean not null default false,
  added_at timestamptz not null default now(),
  unique (booking_id, profile_id)
);

-- ============================================================================
-- RLS: identity-restricted reads on bookings/booking_players (hide organizer
-- identity from members who aren't part of the booking); no direct insert —
-- all writes go through the RPCs below.
-- ============================================================================

alter table bookings enable row level security;
alter table booking_players enable row level security;

-- SECURITY DEFINER (runs as owner, bypassing RLS) so it can read booking_players
-- WITHOUT re-triggering booking_players' own SELECT policy. This breaks what
-- would otherwise be mutual recursion between the bookings and booking_players
-- policies (Postgres aborts with "infinite recursion detected in policy ...").
-- The organizer also has a booking_players row, so this covers organizer +
-- tagged players in one check.
create or replace function is_booking_participant(p_booking_id uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from booking_players
    where booking_id = p_booking_id and profile_id = auth.uid()
  );
$$;

create policy "participant or admin can read booking detail" on bookings
  for select using (
    created_by = auth.uid() or is_admin() or is_booking_participant(id)
  );

create policy "organizer or admin can update booking" on bookings
  for update using (created_by = auth.uid() or is_admin())
  with check (created_by = auth.uid() or is_admin());

create policy "participant or admin can read booking_players" on booking_players
  for select using (is_admin() or is_booking_participant(booking_id));

-- Public, identity-free availability — safe for every member to read directly
-- for the calendar grid (busy/free + time, no organizer/player identity).
create view court_availability as
  select id, court_id, start_at, end_at, duration_minutes
  from bookings
  where status = 'confirmed';

grant select on court_availability to authenticated;

-- ============================================================================
-- Release-window computation (pure function of now() vs. a computed instant —
-- no cron job "opens" anything). Mirrors lib/booking-window.ts on the client.
-- ============================================================================

create or replace function compute_release_instant(
  slot_date date, tz text, window_days int, release_hour int
) returns timestamptz
language sql immutable as $$
  select ((slot_date - window_days)::text || ' ' || release_hour || ':00:00')::timestamp at time zone tz;
$$;

-- ============================================================================
-- create_booking(): single transaction validating duration-per-court,
-- start-time alignment, operating hours, release window, and the per-member
-- active-booking cap, then inserts. The EXCLUDE constraint above is the hard
-- backstop against overlap even if two requests race.
-- ============================================================================

create or replace function create_booking(
  p_court_id uuid,
  p_start_at timestamptz,
  p_duration_minutes int,
  p_tagged_profile_ids uuid[] default '{}'
) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_end_at   timestamptz := p_start_at + make_interval(mins => p_duration_minutes);
  v_user     uuid := auth.uid();
  v_settings club_settings%rowtype;
  v_active_count int;
  v_booking  bookings;
begin
  if v_user is null then
    raise exception 'Not authenticated';
  end if;

  select * into v_settings from club_settings limit 1;

  -- serialize this member's own concurrent attempts (closes the self-race on the cap check)
  perform pg_advisory_xact_lock(hashtext(v_user::text));

  if not exists (
    select 1 from court_durations
    where court_id = p_court_id and duration_minutes = p_duration_minutes
  ) then
    raise exception 'Duration not allowed on this court';
  end if;

  if p_duration_minutes = 90 then
    if extract(minute from p_start_at)::int not in (0, 30) then
      raise exception 'Start time must be on the hour or half hour';
    end if;
  else
    if extract(minute from p_start_at)::int <> 0 then
      raise exception 'Start time must be on the hour';
    end if;
  end if;

  if (p_start_at at time zone v_settings.timezone)::time < make_time(v_settings.open_hour, 0, 0)
     or (v_end_at at time zone v_settings.timezone)::time > make_time(v_settings.close_hour, 0, 0) then
    raise exception 'Outside club operating hours';
  end if;

  if now() < compute_release_instant(
    p_start_at::date, v_settings.timezone, v_settings.booking_window_days, v_settings.release_hour
  ) then
    raise exception 'Booking window not yet open for this date';
  end if;

  select count(*) into v_active_count
    from bookings
    where created_by = v_user and status = 'confirmed' and start_at > now();
  if v_active_count >= v_settings.max_active_bookings_per_member then
    raise exception 'Active booking limit reached (max %)', v_settings.max_active_bookings_per_member;
  end if;

  insert into bookings (court_id, created_by, start_at, end_at, duration_minutes)
    values (p_court_id, v_user, p_start_at, v_end_at, p_duration_minutes)
    returning * into v_booking;

  insert into booking_players (booking_id, profile_id, is_organizer)
    values (v_booking.id, v_user, true);

  insert into booking_players (booking_id, profile_id)
    select v_booking.id, x from unnest(p_tagged_profile_ids) as x
    where x <> v_user
    on conflict do nothing;

  return v_booking;
exception
  when exclusion_violation then
    raise exception 'That court/time was just booked by someone else. Please pick another slot.';
end;
$$;

grant execute on function create_booking to authenticated;

-- ============================================================================
-- cancel_booking(): organizer or admin only; soft-cancel frees the slot
-- immediately because the EXCLUDE constraint is scoped to status='confirmed'.
-- ============================================================================

create or replace function cancel_booking(p_booking_id uuid) returns bookings
language plpgsql security definer set search_path = public as $$
declare
  v_user uuid := auth.uid();
  v_booking bookings;
begin
  select * into v_booking from bookings where id = p_booking_id;

  if v_booking is null then
    raise exception 'Booking not found';
  end if;

  if v_booking.created_by <> v_user and not is_admin() then
    raise exception 'Not authorized to cancel this booking';
  end if;

  update bookings
    set status = 'cancelled', cancelled_at = now(), cancelled_by = v_user
    where id = p_booking_id
    returning * into v_booking;

  return v_booking;
end;
$$;

grant execute on function cancel_booking to authenticated;
