-- API-role privileges.
--
-- Newer Supabase does NOT auto-grant privileges on new public tables to the
-- Data API roles (anon/authenticated) — see the auto_expose_new_tables note in
-- config.toml. RLS policies gate *rows*, but the role still needs table-level
-- GRANTs or every query fails with "permission denied for table ...".
--
-- Every user of this app is authenticated (admin-invite only), so `anon` gets
-- nothing. RLS (enabled on all tables) remains the row-level gate; these grants
-- just make the tables reachable. Business-rule writes still go through the
-- SECURITY DEFINER RPCs, which run as the function owner and are unaffected.

grant usage on schema public to authenticated, service_role;

-- Read for all authenticated; self/admin update gated by RLS.
grant select, update on table profiles to authenticated;

-- Read for all authenticated; admin-only writes gated by RLS "admin manages" policies.
grant select, insert, update, delete on table courts to authenticated;
grant select, insert, update, delete on table court_durations to authenticated;
grant select, insert, update, delete on table club_settings to authenticated;
grant select, insert, update, delete on table programs to authenticated;

-- Reads gated by RLS (participant/admin); organizer/admin cancel via update RLS.
-- Inserts happen only through create_booking() (SECURITY DEFINER).
grant select, update on table bookings to authenticated;
grant select on table booking_players to authenticated;

-- Reads gated by RLS (self/admin). All writes go through the registration RPCs.
grant select on table program_registrations to authenticated;

-- service_role has BYPASSRLS, but PostgREST still requires a base table GRANT
-- to touch a table at all. Full access here is safe: it's the server-only key
-- (SUPABASE_SERVICE_ROLE_KEY), never shipped to the browser.
grant all on all tables in schema public to service_role;
