#!/usr/bin/env bash
# Full integration suite. Each test file gets a freshly reset DB so runs are
# deterministic (booking tests use fixed courts/times that would otherwise
# collide with data from a previous file). Requires local Supabase + `npm run
# dev` already running. Run from the project root: bash tests/run-all.sh
set -uo pipefail

SERVICE_KEY="${SUPABASE_SERVICE_ROLE_KEY:-eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU}"
SUPABASE_URL="${NEXT_PUBLIC_SUPABASE_URL:-http://127.0.0.1:54321}"
DOCKER="sg docker -c"

reset_and_seed() {
  $DOCKER "npx supabase db reset" >/dev/null 2>&1
  # After a reset the auth container gets a new IP; Kong caches the old one and
  # 502s until restarted.
  $DOCKER "docker restart supabase_kong_tennis_scheduler" >/dev/null 2>&1
  for _ in $(seq 1 20); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "$SUPABASE_URL/auth/v1/health")" = "200" ] && break
    sleep 1
  done
  # Bootstrap admin (the one-time manual promotion, scripted for tests).
  curl -s -X POST "$SUPABASE_URL/auth/v1/admin/users" \
    -H "apikey: $SERVICE_KEY" -H "Authorization: Bearer $SERVICE_KEY" -H "Content-Type: application/json" \
    -d '{"email":"admin@club.test","password":"testpassword123","email_confirm":true,"user_metadata":{"full_name":"Admin User"}}' >/dev/null
  $DOCKER "docker exec supabase_db_tennis_scheduler psql -U postgres -d postgres -c \"update profiles set role='admin', status='active' where email='admin@club.test';\"" >/dev/null 2>&1
}

TESTS="${*:-auth booking booking-ui identity directory programs programs-ui admin}"
failed=0
for t in $TESTS; do
  echo "════════════════════════════════════════ $t"
  reset_and_seed
  node "tests/$t.test.mjs" || failed=1
done

echo "════════════════════════════════════════"
[ "$failed" = "0" ] && echo "SUITE PASSED" || { echo "SUITE HAD FAILURES"; exit 1; }
