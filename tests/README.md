# Integration tests

Playwright-driven end-to-end tests against the real app + local Supabase.

## Prerequisites

1. Local Supabase running: `npx supabase start` (needs Docker)
2. Migrations applied: `npx supabase db reset`
3. Dev server running: `npm run dev`
4. A bootstrap admin exists. After a `db reset`, recreate it:

   ```bash
   # create the auth user
   curl -s -X POST http://127.0.0.1:54321/auth/v1/admin/users \
     -H "apikey: $SERVICE_ROLE_KEY" -H "Authorization: Bearer $SERVICE_ROLE_KEY" \
     -H "Content-Type: application/json" \
     -d '{"email":"admin@club.test","password":"testpassword123","email_confirm":true,"user_metadata":{"full_name":"Admin User"}}'

   # promote to admin + active (the very first admin is a one-time manual step)
   docker exec supabase_db_tennis_scheduler psql -U postgres -d postgres \
     -c "update profiles set role='admin', status='active' where email='admin@club.test';"
   ```

   (`SERVICE_ROLE_KEY` comes from `npx supabase status`.)

## Running

```bash
node tests/auth.test.mjs
node tests/booking.test.mjs   # added in Phase 2
```

Each file prints `OK`/`FAIL` per check and a final summary; exit code is non-zero
on any failure.
