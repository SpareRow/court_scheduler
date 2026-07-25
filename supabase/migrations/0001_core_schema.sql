-- Phase 1: core schema — profiles, courts, court_durations, club_settings, auth wiring, RLS

create extension if not exists btree_gist;
create extension if not exists pgcrypto;

-- ============================================================================
-- profiles
-- ============================================================================

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role text not null default 'member' check (role in ('member', 'admin')),
  status text not null default 'invited' check (status in ('invited', 'active', 'disabled')),
  phone text,
  created_at timestamptz not null default now()
);

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table profiles enable row level security;

create policy "self or admin can select profile" on profiles
  for select using (id = auth.uid() or is_admin());

create policy "self can update own profile" on profiles
  for update using (id = auth.uid()) with check (id = auth.uid());

create policy "admin can update any profile" on profiles
  for update using (is_admin()) with check (is_admin());

-- names-only directory for search/tagging, no contact info leaked
create view member_directory as
  select id, full_name from profiles where status = 'active';

grant select on member_directory to authenticated;

-- auto-create a profile row whenever Supabase Auth creates a user (invite or otherwise)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'member',
    'invited'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- ============================================================================
-- courts / court_durations
-- ============================================================================

create table courts (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order int not null default 0,
  is_active boolean not null default true
);

create table court_durations (
  court_id uuid not null references courts (id) on delete cascade,
  duration_minutes int not null check (duration_minutes in (60, 90, 120)),
  primary key (court_id, duration_minutes)
);

alter table courts enable row level security;
alter table court_durations enable row level security;

create policy "authenticated can read courts" on courts
  for select using (auth.role() = 'authenticated');

create policy "admin manages courts" on courts
  for all using (is_admin()) with check (is_admin());

create policy "authenticated can read court_durations" on court_durations
  for select using (auth.role() = 'authenticated');

create policy "admin manages court_durations" on court_durations
  for all using (is_admin()) with check (is_admin());

-- ============================================================================
-- club_settings (singleton config row)
-- ============================================================================

create table club_settings (
  id boolean primary key default true check (id),
  timezone text not null default 'America/New_York',
  booking_window_days int not null default 7,
  release_hour int not null default 22 check (release_hour between 0 and 23),
  open_hour int not null default 6 check (open_hour between 0 and 23),
  close_hour int not null default 22 check (close_hour between 0 and 23),
  max_active_bookings_per_member int not null default 3,
  updated_at timestamptz not null default now()
);

alter table club_settings enable row level security;

create policy "authenticated can read club_settings" on club_settings
  for select using (auth.role() = 'authenticated');

create policy "admin manages club_settings" on club_settings
  for all using (is_admin()) with check (is_admin());
