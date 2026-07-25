import { chromium } from 'playwright';
import { DateTime } from 'luxon';
import { check, summary, createActiveMember, login } from './helpers.mjs';

const TZ = 'America/New_York';
const browser = await chromium.launch();
const page = await browser.newPage();

try {
  const email = `ui-book-${Date.now()}@club.test`;
  await createActiveMember({ email });
  await login(page, email, 'testpass12345');

  // Book on a future date tab (tomorrow) so the slot is genuinely "upcoming"
  // rather than a past morning slot on today's tab.
  const tomorrow = DateTime.now().setZone(TZ).plus({ days: 1 }).toISODate();
  await page.goto(`http://localhost:3000/book?date=${tomorrow}`);
  await page.waitForSelector('text=Book a court');
  check('book page loads with day tabs', true);

  const bookLink = page.getByRole('link', { name: 'Book', exact: true }).first();
  await bookLink.waitFor({ timeout: 5000 });
  const href = await bookLink.getAttribute('href');
  check('at least one open slot rendered', !!href, href);

  await bookLink.click();
  await page.waitForURL(/\/book\/new\?/, { timeout: 10000 });
  check('clicking a slot navigates to /book/new', true);

  await page.waitForSelector('text=Confirm booking');
  await page.click('button:has-text("Confirm booking")');
  await page.waitForURL(/\/my-bookings/, { timeout: 10000 });
  check('confirming booking redirects to /my-bookings', true);

  const organized = page.getByText('You organized this').first();
  const appeared = await organized
    .waitFor({ timeout: 10000 })
    .then(() => true)
    .catch(() => false);
  if (!appeared) {
    console.log('--- /my-bookings main text ---\n' + (await page.locator('main').innerText()));
  }
  check('new booking appears in My bookings', appeared);

  page.once('dialog', (d) => d.accept());
  await page.click('button:has-text("Cancel")');
  await page.waitForSelector('text=Cancelled', { timeout: 10000 });
  check('cancelling moves booking to Past & cancelled', true);
} catch (err) {
  check('booking UI flow', false, err.message);
} finally {
  await browser.close();
  summary();
}
