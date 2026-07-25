import { chromium } from 'playwright';
import { DateTime } from 'luxon';
import { check, summary, createActiveMember, login } from './helpers.mjs';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321';
const SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';
const TZ = 'America/New_York';
const stamp = Date.now();

const browser = await chromium.launch();
const page = await browser.newPage();

try {
  // A booker, a taggable active member, and a disabled member (must NOT appear).
  const booker = await createActiveMember({ email: `dir-booker-${stamp}@club.test`, fullName: 'Booker Person' });
  const partnerName = `Partner McTag ${stamp}`;
  const partner = await createActiveMember({ email: `dir-partner-${stamp}@club.test`, fullName: partnerName });
  const disabled = await createActiveMember({ email: `dir-disabled-${stamp}@club.test`, fullName: `Disabled Person ${stamp}` });
  await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${disabled.id}`, {
    method: 'PATCH',
    headers: { apikey: SERVICE_KEY, Authorization: `Bearer ${SERVICE_KEY}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify({ status: 'disabled' }),
  });

  await login(page, booker.email, 'testpass12345');

  // Directory search
  await page.goto('http://localhost:3000/members');
  await page.fill('input[type=search]', 'Partner McTag');
  await page.waitForSelector(`text=${partnerName}`, { timeout: 5000 });
  check('directory search finds active member', true);

  await page.fill('input[type=search]', `Disabled Person ${stamp}`);
  await page.waitForTimeout(300);
  // Scope to list items — the "No members match ..." message echoes the query
  // text, so a whole-page text search would false-positive on it.
  const disabledInList = await page.locator('li', { hasText: `Disabled Person ${stamp}` }).count();
  check('disabled member NOT in directory', disabledInList === 0);

  // Tag the partner via a future booking, confirm, and see them on My bookings.
  const tomorrow = DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate();
  await page.goto(`http://localhost:3000/book?date=${tomorrow}`);
  const bookLink = page.getByRole('link', { name: 'Book', exact: true }).first();
  await bookLink.click();
  await page.waitForURL(/\/book\/new\?/, { timeout: 10000 });

  await page.fill('input[type=search]', 'Partner McTag');
  await page.getByRole('button', { name: partnerName }).click();
  // Selected chip should now be present.
  await page.waitForSelector(`text=${partnerName}`);
  check('partner added as a tagged player in the form', true);

  await page.click('button:has-text("Confirm booking")');
  await page.waitForURL(/\/my-bookings/, { timeout: 10000 });
  await page.waitForSelector(`text=Players:`, { timeout: 10000 });
  const playersText = await page.locator('text=Players:').first().innerText();
  check('tagged partner shows in My bookings player roster', playersText.includes(partnerName), playersText);

  // The partner, viewing their own bookings, should ALSO see this booking
  // (they're a participant) — verified via a fresh login.
  const page2 = await browser.newPage();
  await login(page2, partner.email, 'testpass12345');
  await page2.goto('http://localhost:3000/my-bookings');
  const partnerSeesIt = await page2.getByText('Booker Person').count();
  check('tagged partner sees the booking in their own My bookings', partnerSeesIt > 0);
  await page2.close();
} catch (err) {
  check('directory/tagging flow', false, err.message);
} finally {
  await browser.close();
  summary();
}
