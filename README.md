# Club Courts

A court-scheduling web app for a tennis club: members log in, book courts up to a
week ahead, find other members to play with, and register for lessons/programs.

**Stack:** Next.js (App Router) + Supabase (Postgres + Auth). TypeScript, Tailwind.

## Key rules (all enforced in Postgres, not just the UI)

- **Rolling release window:** a given day's courts open for booking exactly 7 days
  ahead at 10:00 PM club-local time. Computed from `now()` — no cron job.
- **6 courts**, each with admin-configurable durations; all allow 1h/2h, two also
  allow 1.5h.
- **Per-member cap** of 3 active bookings (configurable); tagged players don't
  count against their own cap.
- **No double-booking:** a Postgres `EXCLUDE` constraint guarantees it even under
  concurrent requests.
- **Admin-invite-only** accounts; identity on the booking calendar is hidden from
  non-participants.
- **Programs** with capacity, waitlist auto-promotion, and per-registration
  payment status.

Booking/registration logic lives in `SECURITY DEFINER` RPCs (`create_booking`,
`register_for_program`, …) so validation is atomic and race-safe.

## Local development

Requires Docker (for local Supabase) and Node.

```bash
npm install
npx supabase start          # local Postgres + Auth + Mailpit
npx supabase db reset       # apply migrations + seed
npm run dev                 # http://localhost:3000
```

Bootstrap a local admin (one-time after each `db reset`) — see `tests/README.md`.
Invite emails are captured by Mailpit at http://localhost:54324.

## Project layout

- `app/(auth)/` — login, accept-invite
- `app/(member)/` — dashboard, booking calendar, my-bookings, members, programs
- `app/admin/` — roster, courts, programs, bookings oversight, settings
- `app/api/admin/invite/` — service-role invite endpoint
- `lib/` — Supabase clients, auth guards, booking-window math, server actions
- `supabase/migrations/` — schema, RPCs, RLS, grants
- `tests/` — Playwright + RPC integration tests (`bash tests/run-all.sh`)

## Deployment

See [DEPLOY.md](DEPLOY.md) for Supabase Cloud + Vercel setup.
