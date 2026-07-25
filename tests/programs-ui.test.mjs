import { chromium } from 'playwright';
import { DateTime } from 'luxon';
import { check, summary, createActiveMember, login } from './helpers.mjs';

const TZ = 'America/New_York';
const stamp = Date.now();
const browser = await chromium.launch();

try {
  // --- Admin creates a program through the UI ---
  const adminPage = await browser.newPage();
  await login(adminPage, 'admin@club.test', 'testpassword123');
  await adminPage.goto('http://localhost:3000/admin/programs');

  const title = `UI Clinic ${stamp}`;
  const date = DateTime.now().setZone(TZ).plus({ days: 4 }).toISODate();
  await adminPage.fill('#title', title);
  await adminPage.fill('#instructor_name', 'Coach Ada');
  await adminPage.fill('#capacity', '1');
  await adminPage.fill('#date', date);
  await adminPage.fill('#start_time', '18:00');
  await adminPage.fill('#end_time', '19:00');
  await adminPage.fill('#price', '25');
  await adminPage.click('button:has-text("Create program")');
  await adminPage.waitForSelector(`text=${title}`, { timeout: 10000 });
  check('admin creates a program via UI', true);

  // --- Member registers ---
  const m1 = await createActiveMember({ email: `pui-a-${stamp}@club.test`, fullName: 'Member A' });
  const page1 = await browser.newPage();
  await login(page1, m1.email, 'testpass12345');
  await page1.goto('http://localhost:3000/programs');
  await page1.click(`text=${title}`);
  await page1.waitForSelector('button:has-text("Register")', { timeout: 10000 });
  await page1.click('button:has-text("Register")');
  await page1.waitForSelector('text=You are', { timeout: 10000 });
  const status1 = await page1.locator('text=You are').first().innerText();
  check('first member is registered (not waitlisted)', status1.includes('registered'), status1);

  // --- Second member gets waitlisted (capacity 1) ---
  const m2 = await createActiveMember({ email: `pui-b-${stamp}@club.test`, fullName: 'Member B' });
  const page2 = await browser.newPage();
  await login(page2, m2.email, 'testpass12345');
  await page2.goto('http://localhost:3000/programs');
  await page2.click(`text=${title}`);
  await page2.waitForSelector('button:has-text("Join waitlist")', { timeout: 10000 });
  await page2.click('button:has-text("Join waitlist")');
  await page2.waitForSelector('text=waitlist', { timeout: 10000 });
  check('second member joins waitlist (capacity full)', true);

  // --- My programs reflects registration ---
  await page1.goto('http://localhost:3000/my-programs');
  await page1.waitForSelector(`text=${title}`, { timeout: 10000 });
  check('registered program appears in My programs', true);

  // --- Admin sees both on the roster and can mark payment ---
  await adminPage.click(`text=${title}`);
  await adminPage.waitForSelector('text=Member A', { timeout: 10000 });
  const rosterHasBoth =
    (await adminPage.getByText('Member A').count()) > 0 && (await adminPage.getByText('Member B').count()) > 0;
  check('admin roster shows registered + waitlisted members', rosterHasBoth);

  await adminPage.locator('tr', { hasText: 'Member A' }).locator('select').selectOption('paid');
  await adminPage.waitForTimeout(500);
  const paidValue = await adminPage.locator('tr', { hasText: 'Member A' }).locator('select').inputValue();
  check('admin can set payment status to paid', paidValue === 'paid', paidValue);
} catch (err) {
  check('programs UI flow', false, err.message);
} finally {
  await browser.close();
  summary();
}
