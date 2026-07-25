// Shared helpers for Playwright integration tests.
// Requires: local Supabase running + `npm run dev` on :3000 + a bootstrap admin
// (see tests/README.md). These are integration tests, not unit tests.

export const BASE = 'http://localhost:3000';
export const MAILPIT = 'http://127.0.0.1:54324';

const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';

let passed = 0;
let failed = 0;

export function check(label, ok, extra = '') {
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${label} ${extra}`);
  if (ok) passed++;
  else failed++;
}

export function summary() {
  console.log(`\n${failed === 0 ? 'ALL CHECKS PASSED' : `${failed} CHECK(S) FAILED`} (${passed} passed)`);
  if (failed > 0) process.exitCode = 1;
}

// Create a confirmed, active member directly via the Auth admin API + a profile
// update, bypassing the invite email. Returns { email, password, id }.
export async function createActiveMember({ email, password = 'testpass12345', fullName = 'Test Member', role = 'member' }) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password, email_confirm: true, user_metadata: { full_name: fullName } }),
  });
  if (!res.ok) throw new Error(`createActiveMember failed: ${res.status} ${await res.text()}`);
  const user = await res.json();

  // Flip profile to active (+role) via a raw SQL call through PostgREST is not
  // possible with RLS; use the admin API's ability to run against the service
  // role via a direct REST update (service role bypasses RLS).
  const upd = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}`, {
    method: 'PATCH',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify({ status: 'active', role }),
  });
  if (!upd.ok) throw new Error(`profile activate failed: ${upd.status} ${await upd.text()}`);

  return { email, password, id: user.id };
}

export async function login(page, email, password) {
  await page.goto(`${BASE}/login`);
  await page.fill('#email', email);
  await page.fill('#password', password);
  await page.click('button[type=submit]');
  await page.waitForURL(/\/dashboard$/, { timeout: 10000 });
}

// Password-grant sign-in against GoTrue directly — for RPC-level tests that
// don't need a browser.
export async function getAccessToken(email, password) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: SERVICE_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`getAccessToken failed: ${res.status} ${await res.text()}`);
  const json = await res.json();
  return json.access_token;
}

// Call a Postgres RPC as a given user (via their access token). Returns
// { ok, status, data, error }.
export async function callRpc(accessToken, fnName, args) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data, error: res.ok ? null : data };
}

export async function getCourtsByName() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/courts?select=id,name&order=sort_order`, {
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}` },
  });
  const courts = await res.json();
  return Object.fromEntries(courts.map((c) => [c.name, c.id]));
}
