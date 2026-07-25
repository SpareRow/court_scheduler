import { DateTime } from 'luxon';
import { check, summary, createActiveMember, getAccessToken, callRpc, getCourtsByName } from './helpers.mjs';

const TZ = 'America/New_York'; // must match club_settings.timezone
// Use "tomorrow" (not today) for every scenario except the window-boundary
// test: today's hours may already be in the past by the time this runs,
// which would silently make the 3-booking-cap / overlap checks meaningless
// (a "future bookings" count query correctly excludes past-dated bookings).
const today = DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate();
const farFuture = DateTime.now().setZone(TZ).plus({ days: 8 }).toISODate();

function isoAt(dateStr, hour, minute = 0) {
  return DateTime.fromISO(dateStr, { zone: TZ }).set({ hour, minute }).toISO();
}

const courts = await getCourtsByName();

async function freshUser(tag) {
  const email = `${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@club.test`;
  await createActiveMember({ email });
  const token = await getAccessToken(email, 'testpass12345');
  return token;
}

// --- Scenario: duration not allowed on a non-designated court -------------
{
  const token = await freshUser('duration');
  const r = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 3'],
    p_start_at: isoAt(today, 9),
    p_duration_minutes: 90,
    p_tagged_profile_ids: [],
  });
  check('90-min rejected on non-designated court', !r.ok && /Duration not allowed/.test(JSON.stringify(r.error)), JSON.stringify(r.error));
}

// --- Scenario: 90 min allowed on a designated court ------------------------
{
  const token = await freshUser('duration-ok');
  const r = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 1'],
    p_start_at: isoAt(today, 10),
    p_duration_minutes: 90,
    p_tagged_profile_ids: [],
  });
  check('90-min accepted on designated court', r.ok, JSON.stringify(r.error ?? r.data?.id));
}

// --- Scenario: overlap rejected --------------------------------------------
{
  const token = await freshUser('overlap');
  const first = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 4'],
    p_start_at: isoAt(today, 8),
    p_duration_minutes: 120,
    p_tagged_profile_ids: [],
  });
  check('first booking on Court 4 8-10am succeeds', first.ok, JSON.stringify(first.error));

  const overlap = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 4'],
    p_start_at: isoAt(today, 9),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [],
  });
  check('overlapping booking on same court rejected', !overlap.ok, JSON.stringify(overlap.error));
}

// --- Scenario: operating hours ---------------------------------------------
{
  const token = await freshUser('hours');
  const tooEarly = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 5'],
    p_start_at: isoAt(today, 5),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [],
  });
  check('booking before open_hour rejected', !tooEarly.ok && /operating hours/.test(JSON.stringify(tooEarly.error)), JSON.stringify(tooEarly.error));

  const tooLate = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 5'],
    p_start_at: isoAt(today, 21),
    p_duration_minutes: 120,
    p_tagged_profile_ids: [],
  });
  check('booking extending past close_hour rejected', !tooLate.ok && /operating hours/.test(JSON.stringify(tooLate.error)), JSON.stringify(tooLate.error));
}

// --- Scenario: booking window (date too far out) --------------------------
{
  const token = await freshUser('window');
  const r = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 6'],
    p_start_at: isoAt(farFuture, 9),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [],
  });
  check('booking beyond release window rejected', !r.ok && /window not yet open/.test(JSON.stringify(r.error)), JSON.stringify(r.error));
}

// --- Scenario: 3-booking cap ------------------------------------------------
{
  const token = await freshUser('cap');
  const times = [12, 13, 14, 15];
  const results = [];
  for (const h of times) {
    results.push(
      await callRpc(token, 'create_booking', {
        p_court_id: courts['Court 6'],
        p_start_at: isoAt(today, h),
        p_duration_minutes: 60,
        p_tagged_profile_ids: [],
      })
    );
  }
  check('bookings 1-3 succeed', results.slice(0, 3).every((r) => r.ok), JSON.stringify(results.slice(0, 3).map((r) => r.error)));
  check('4th booking rejected (cap=3)', !results[3].ok && /limit reached/.test(JSON.stringify(results[3].error)), JSON.stringify(results[3].error));

  const cancel = await callRpc(token, 'cancel_booking', { p_booking_id: results[0].data.id });
  check('cancel frees a slot', cancel.ok, JSON.stringify(cancel.error));

  const afterCancel = await callRpc(token, 'create_booking', {
    p_court_id: courts['Court 6'],
    p_start_at: isoAt(today, 16),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [],
  });
  check('booking succeeds again after cancel frees the cap', afterCancel.ok, JSON.stringify(afterCancel.error));
}

// --- Scenario: double-booking race -----------------------------------------
{
  const [tokenA, tokenB] = await Promise.all([freshUser('race-a'), freshUser('race-b')]);
  const args = {
    p_court_id: courts['Court 2'],
    p_start_at: isoAt(today, 18),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [],
  };
  const [rA, rB] = await Promise.all([callRpc(tokenA, 'create_booking', args), callRpc(tokenB, 'create_booking', args)]);
  const successes = [rA, rB].filter((r) => r.ok).length;
  check('exactly one of two concurrent identical bookings succeeds', successes === 1, `successes=${successes} A=${JSON.stringify(rA.error ?? rA.data?.id)} B=${JSON.stringify(rB.error ?? rB.data?.id)}`);
}

// --- Scenario: tagged participation doesn't count against the tagged member's own cap ---
{
  const [tokenOrganizer, tokenTagged] = await Promise.all([freshUser('tag-organizer'), freshUser('tag-tagged')]);

  // Need the tagged member's profile id to pass as p_tagged_profile_ids.
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
  const whoamiRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: tokenTagged, Authorization: `Bearer ${tokenTagged}` },
  });
  const taggedUser = await whoamiRes.json();

  const tagResult = await callRpc(tokenOrganizer, 'create_booking', {
    p_court_id: courts['Court 3'],
    p_start_at: isoAt(today, 19),
    p_duration_minutes: 60,
    p_tagged_profile_ids: [taggedUser.id],
  });
  check('organizer books and tags another member', tagResult.ok, JSON.stringify(tagResult.error));

  const ownBookingTimes = [11, 12, 13];
  const ownResults = [];
  for (const h of ownBookingTimes) {
    ownResults.push(
      await callRpc(tokenTagged, 'create_booking', {
        p_court_id: courts['Court 5'],
        p_start_at: isoAt(today, h),
        p_duration_minutes: 60,
        p_tagged_profile_ids: [],
      })
    );
  }
  check(
    "tagged member's own 3 bookings all succeed (tag didn't count against cap)",
    ownResults.every((r) => r.ok),
    JSON.stringify(ownResults.map((r) => r.error))
  );
}

summary();
