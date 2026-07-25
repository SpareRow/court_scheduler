import { DateTime } from 'luxon';
import { check, summary, createActiveMember, getAccessToken, callRpc, getCourtsByName } from './helpers.mjs';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const TZ = 'America/New_York';
const courts = await getCourtsByName();

// Query bookings as a given user (their access token, RLS applies).
async function readBookings(token) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/bookings?select=id,created_by`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  return res.json();
}
async function readAvailability(token) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/court_availability?select=court_id,start_at`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${token}` },
  });
  return res.json();
}

const organizerEmail = `id-org-${Date.now()}@club.test`;
const outsiderEmail = `id-out-${Date.now()}@club.test`;
await createActiveMember({ email: organizerEmail });
await createActiveMember({ email: outsiderEmail });
const orgToken = await getAccessToken(organizerEmail, 'testpass12345');
const outToken = await getAccessToken(outsiderEmail, 'testpass12345');

const startAt = DateTime.now().setZone(TZ).plus({ days: 1 }).set({ hour: 20, minute: 0 }).toISO();
const created = await callRpc(orgToken, 'create_booking', {
  p_court_id: courts['Court 3'],
  p_start_at: startAt,
  p_duration_minutes: 60,
  p_tagged_profile_ids: [],
});
check('organizer creates a booking', created.ok, JSON.stringify(created.error));
const bookingId = created.data?.id;

// Organizer sees their own booking with identity.
const orgView = await readBookings(orgToken);
check('organizer sees their own booking row', orgView.some((b) => b.id === bookingId));

// Outsider: sees the slot as busy on the identity-free availability view...
const outAvail = await readAvailability(outToken);
check(
  'non-participant sees the slot as busy (court_availability)',
  outAvail.some((b) => b.court_id === courts['Court 3']),
  `rows=${outAvail.length}`
);

// ...but CANNOT see the booking row (organizer identity hidden).
const outView = await readBookings(outToken);
check(
  'non-participant cannot read the booking row (identity hidden)',
  Array.isArray(outView) && !outView.some((b) => b.id === bookingId),
  JSON.stringify(outView)
);

summary();
