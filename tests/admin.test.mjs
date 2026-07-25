import { chromium } from 'playwright';
import { DateTime } from 'luxon';
import { check, summary, createActiveMember, getAccessToken, callRpc, getCourtsByName, login } from './helpers.mjs';

const TZ = 'America/New_York';
const stamp = Date.now();
const courts = await getCourtsByName();

function isoAt(dateStr, hour) {
  return DateTime.fromISO(dateStr, { zone: TZ }).set({ hour, minute: 0 }).toISO();
}
const tomorrow = DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate();

const browser = await chromium.launch();
const page = await browser.newPage();

try {
  await login(page, 'admin@club.test', 'testpassword123');

  // --- Court creation ---
  await page.goto('http://localhost:3000/admin/courts');
  await page.fill('#name', `Court X ${stamp}`);
  await page.click('button:has-text("Add court")');
  await page.waitForSelector(`text=Court X ${stamp}`, { timeout: 10000 });
  check('admin can add a court', true);

  // --- Toggle OFF 1.5h on Court 1 (a designated 90-min court) ---
  const row = page.locator('tr', { hasText: 'Court 1' });
  const ninety = row.locator('label', { hasText: '1.5h' }).locator('input');
  check('Court 1 starts with 1.5h enabled', await ninety.isChecked());
  await ninety.uncheck();
  await page.waitForTimeout(1000); // let the server action + revalidate settle

  // The RPC must now reject a 90-min booking on Court 1.
  const m1 = await createActiveMember({ email: `admin-dur-${stamp}@club.test` });
  const t1 = await getAccessToken(m1.email, 'testpass12345');
  const rej = await callRpc(t1, 'create_booking', {
    p_court_id: courts['Court 1'],
    p_start_at: isoAt(tomorrow, 9),
    p_duration_minutes: 90,
    p_tagged_profile_ids: [],
  });
  check('90-min rejected after admin disabled it on Court 1', !rej.ok && /Duration not allowed/.test(JSON.stringify(rej.error)), JSON.stringify(rej.error));

  // --- Lower the booking cap to 2 via settings, verify it takes effect live ---
  await page.goto('http://localhost:3000/admin/settings');
  await page.fill('#max_active_bookings_per_member', '2');
  await page.click('button:has-text("Save settings")');
  await page.waitForSelector('text=Settings saved', { timeout: 10000 });
  check('admin saves settings (cap=2)', true);

  const m2 = await createActiveMember({ email: `admin-cap-${stamp}@club.test` });
  const t2 = await getAccessToken(m2.email, 'testpass12345');
  const b1 = await callRpc(t2, 'create_booking', { p_court_id: courts['Court 4'], p_start_at: isoAt(tomorrow, 8), p_duration_minutes: 60, p_tagged_profile_ids: [] });
  const b2 = await callRpc(t2, 'create_booking', { p_court_id: courts['Court 4'], p_start_at: isoAt(tomorrow, 9), p_duration_minutes: 60, p_tagged_profile_ids: [] });
  const b3 = await callRpc(t2, 'create_booking', { p_court_id: courts['Court 4'], p_start_at: isoAt(tomorrow, 10), p_duration_minutes: 60, p_tagged_profile_ids: [] });
  check('first 2 bookings succeed under new cap', b1.ok && b2.ok, JSON.stringify([b1.error, b2.error]));
  check('3rd booking rejected by live cap=2', !b3.ok && /limit reached/.test(JSON.stringify(b3.error)), JSON.stringify(b3.error));

  // --- Bookings oversight shows the bookings and admin can cancel ---
  await page.goto('http://localhost:3000/admin/bookings');
  await page.waitForSelector('text=Bookings');
  const rows = await page.locator('tbody tr').count();
  check('admin bookings oversight lists bookings', rows >= 2, `rows=${rows}`);
} catch (err) {
  check('admin polish flow', false, err.message);
} finally {
  await browser.close();
  summary();
}
