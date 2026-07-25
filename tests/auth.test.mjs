import { chromium } from 'playwright';
import { BASE, MAILPIT, check, summary, login } from './helpers.mjs';

// Exercises the full admin-invite flow end to end:
// admin login -> invite -> Mailpit email -> confirm link -> set password ->
// active member -> role guard on /admin.
const browser = await chromium.launch();
const page = await browser.newPage();

try {
  await login(page, 'admin@club.test', 'testpassword123');
  check('login as admin -> /dashboard', page.url().endsWith('/dashboard'), page.url());

  await page.goto(`${BASE}/admin/roster`);
  await page.waitForSelector('text=Roster');
  check('admin can reach /admin/roster', true);

  const testEmail = `member-${Date.now()}@club.test`;
  await page.fill('#full_name', 'Test Member');
  await page.fill('#email', testEmail);
  await page.click('button:has-text("Send invite")');
  await page.waitForSelector(`text=Invite sent to ${testEmail}`, { timeout: 10000 });
  check('invite sent', true, testEmail);

  await new Promise((r) => setTimeout(r, 1000));
  const searchJson = await (
    await fetch(`${MAILPIT}/api/v1/search?query=to:${encodeURIComponent(testEmail)}`)
  ).json();
  if (!searchJson.messages?.length) throw new Error('no invite email in Mailpit');
  const msgJson = await (await fetch(`${MAILPIT}/api/v1/message/${searchJson.messages[0].ID}`)).json();
  const html = msgJson.HTML || msgJson.Text;
  const match = html.match(/href="([^"]*\/auth\/confirm[^"]*)"/);
  if (!match) throw new Error('no confirm link in email:\n' + html);
  const confirmUrl = match[1].replace(/&amp;/g, '&');
  check('confirm link present in invite email', true);

  await page.goto(`${BASE}/dashboard`);
  await page.click('button:has-text("Sign out")');
  await page.waitForURL(/\/login$/, { timeout: 10000 });
  check('admin signed out', true);

  await page.goto(confirmUrl);
  await page.waitForURL(/\/accept-invite$/, { timeout: 10000 });
  check('confirm link -> /accept-invite', true);

  await page.fill('#password', 'newmemberpass123');
  await page.fill('#confirmPassword', 'newmemberpass123');
  await page.click('button:has-text("Set password")');
  await page.waitForURL(/\/dashboard$/, { timeout: 10000 });
  const memberOrigin = new URL(page.url()).origin;
  check('accept-invite (status->active) -> /dashboard', true);

  await page.goto(`${memberOrigin}/admin`);
  await page.waitForURL(/\/dashboard$/, { timeout: 10000 });
  check('non-admin redirected away from /admin', true);

  // Repeated dashboard reloads must not loop (regression: missing table GRANTs).
  for (let i = 0; i < 4; i++) {
    await page.goto(`${memberOrigin}/dashboard`, { waitUntil: 'load', timeout: 10000 });
  }
  check('no redirect loop on repeated /dashboard loads', true);
} catch (err) {
  check('auth flow', false, err.message);
} finally {
  await browser.close();
  summary();
}
