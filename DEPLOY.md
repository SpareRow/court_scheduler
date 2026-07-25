# Deploying Club Courts

Production target: **Supabase Cloud** (Postgres + Auth) + **Vercel** (Next.js).
Everything below is a one-time setup plus a repeatable deploy. No live deploy is
performed by this repo — you run these steps when ready.

---

## 1. Create the Supabase Cloud project

1. At [supabase.com](https://supabase.com) → **New project**. Pick a region close to
   the club, set a strong database password, and save it.
2. From **Project Settings → API**, copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` (server-only — never
     expose in client code or `NEXT_PUBLIC_*`)

## 2. Push the schema

Link the local CLI to the cloud project and push all migrations:

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push          # applies supabase/migrations/*.sql
```

This runs `0001`–`0004` (schema, bookings, programs, grants). The seed
(`supabase/seed.sql`) is **local-only** and is NOT pushed. Seed production data
manually (see step 4) or from the SQL editor.

## 3. Configure Auth (dashboard or `config push`)

The `[auth.*]` settings and the invite email template in `supabase/config.toml`
are local-dev config. Apply the equivalents to the cloud project:

- **Auth → URL Configuration**
  - **Site URL**: `https://<your-vercel-domain>`
  - **Redirect URLs**: add `https://<your-vercel-domain>/**`
- **Auth → Email Templates → Invite user**: paste the body from
  `supabase/templates/invite.html`. It must link to
  `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite&next=/accept-invite`
  (the app's server-side confirm flow — not the default implicit link).

Alternatively, if your CLI version supports it: `npx supabase config push`.

### Custom SMTP (required for real invites)

Supabase's built-in email sender is rate-limited and not for production. In
**Auth → SMTP Settings**, configure a transactional provider (Resend, SendGrid,
Postmark, etc.) with a verified sender domain. Without this, invites will
silently throttle.

## 4. Bootstrap the first admin

Admin accounts can only be created by an existing admin, so seed the first one
once, by hand:

1. Have the first admin sign up via an invite, **or** create them in
   **Auth → Users → Add user** (set a password, mark email confirmed).
2. In the **SQL editor**, promote them:
   ```sql
   update profiles set role = 'admin', status = 'active'
   where email = 'you@club.example';
   ```
3. Seed courts + settings (adjust to the club). Minimal version:
   ```sql
   insert into club_settings (id) values (true);
   insert into courts (name, sort_order) values
     ('Court 1',1),('Court 2',2),('Court 3',3),
     ('Court 4',4),('Court 5',5),('Court 6',6);
   insert into court_durations (court_id, duration_minutes)
     select id, d from courts, unnest(array[60,120]) d;
   insert into court_durations (court_id, duration_minutes)
     select id, 90 from courts where name in ('Court 1','Court 2');
   ```
   (Courts/durations/settings are all editable later in the admin UI.)

## 5. Deploy to Vercel

1. Push this repo to GitHub, then **Vercel → Add New → Project** and import it.
   Framework preset **Next.js** is auto-detected.
2. **Environment Variables** (Production + Preview):
   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | from step 1 |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | from step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | from step 1 (server-only) |
3. **Deploy.**
4. After the first deploy you know the domain — go back to **step 3** and set the
   Supabase **Site URL** + **Redirect URLs** to that domain (and re-deploy is not
   needed for that Supabase-side change).

## 6. Smoke-test production

- Sign in as the bootstrap admin → invite yourself a test member → complete the
  invite email → book a court → register for a program.
- Confirm times render in the **club timezone** (set in `club_settings`), not the
  viewer's browser timezone.

---

## Notes & gotchas (also captured in agent memory)

- **Table GRANTs are required.** Newer Supabase doesn't auto-grant API-role
  privileges on new `public` tables; `supabase/migrations/0004_grants.sql` handles
  this. Any new table needs its grants added there or every query 500s with
  `permission denied for table ...`.
- **RLS uses SECURITY DEFINER helpers** (`is_admin`, `is_booking_participant`) to
  avoid mutually-recursive policies. Keep new cross-table checks going through such
  helpers.
- **Business rules live in Postgres**, not the app: the booking window, per-member
  cap, operating hours, no-overlap (an `EXCLUDE` constraint), and program
  waitlisting are enforced in `create_booking` / `register_for_program` RPCs, so
  they hold even under concurrent requests.
- **The service_role key bypasses RLS.** It's used only in
  `app/api/admin/invite/route.ts` and never imported into client components.

## Running the test suite against a throwaway environment

The integration tests in `tests/` target a local stack (`tests/README.md`). Do
**not** run them against production — they create users and bookings. Use
`bash tests/run-all.sh` locally.
