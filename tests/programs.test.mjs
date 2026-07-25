import { DateTime } from 'luxon';
import { check, summary, createActiveMember, getAccessToken, callRpc } from './helpers.mjs';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const TZ = 'America/New_York';
const stamp = Date.now();

async function svc(path, options = {}) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

// Create a capacity-2 program directly (service role bypasses RLS).
const start = DateTime.now().setZone(TZ).plus({ days: 3 }).set({ hour: 18, minute: 0 });
const [program] = await svc('programs', {
  method: 'POST',
  headers: { Prefer: 'return=representation' },
  body: JSON.stringify({
    title: `Clinic ${stamp}`,
    start_at: start.toISO(),
    end_at: start.plus({ hours: 1 }).toISO(),
    capacity: 2,
    status: 'published',
  }),
});
check('created capacity-2 program', !!program?.id, program?.id);

// Three members register in order.
const members = [];
for (let i = 0; i < 3; i++) {
  const m = await createActiveMember({ email: `prog-${stamp}-${i}@club.test`, fullName: `Prog Member ${i}` });
  m.token = await getAccessToken(m.email, 'testpass12345');
  members.push(m);
}

const regs = [];
for (const m of members) {
  const r = await callRpc(m.token, 'register_for_program', { p_program_id: program.id });
  regs.push(r);
}
check('member 1 registered', regs[0].ok && regs[0].data.status === 'registered', JSON.stringify(regs[0].data ?? regs[0].error));
check('member 2 registered', regs[1].ok && regs[1].data.status === 'registered', JSON.stringify(regs[1].data ?? regs[1].error));
check(
  'member 3 waitlisted at position 1',
  regs[2].ok && regs[2].data.status === 'waitlisted' && regs[2].data.waitlist_position === 1,
  JSON.stringify(regs[2].data ?? regs[2].error)
);

// Duplicate registration rejected.
const dup = await callRpc(members[0].token, 'register_for_program', { p_program_id: program.id });
check('duplicate registration rejected', !dup.ok, JSON.stringify(dup.error));

// Cancel a registered member -> waitlisted member auto-promoted.
const cancel = await callRpc(members[0].token, 'cancel_registration', { p_registration_id: regs[0].data.id });
check('registered member cancels', cancel.ok, JSON.stringify(cancel.error));

const promoted = await svc(`program_registrations?id=eq.${regs[2].data.id}&select=status,waitlist_position`);
check(
  'waitlisted member auto-promoted to registered',
  promoted?.[0]?.status === 'registered' && promoted?.[0]?.waitlist_position === null,
  JSON.stringify(promoted?.[0])
);

// Admin sets payment status -> member sees it.
const pay = await callRpc(
  await getAccessToken('admin@club.test', 'testpassword123'),
  'set_registration_payment_status',
  { p_registration_id: regs[1].data.id, p_status: 'paid' }
);
check('admin sets payment status to paid', pay.ok, JSON.stringify(pay.error));

const memberView = await fetch(`${SUPABASE_URL}/rest/v1/program_registrations?id=eq.${regs[1].data.id}&select=payment_status`, {
  headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${members[1].token}` },
}).then((r) => r.json());
check('member sees updated payment status', memberView?.[0]?.payment_status === 'paid', JSON.stringify(memberView?.[0]));

// Non-admin cannot set payment status.
const badPay = await callRpc(members[1].token, 'set_registration_payment_status', {
  p_registration_id: regs[1].data.id,
  p_status: 'waived',
});
check('non-admin cannot set payment status', !badPay.ok, JSON.stringify(badPay.error));

summary();
