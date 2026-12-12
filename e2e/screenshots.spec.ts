import { test, type Page } from '@playwright/test';
import { ADMIN, bookTwoTickets, logIn, USER } from './actions';

/** Regenerates the pictures in the README: `npm run screenshots`. */
const capture = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `docs/screenshots/${name}.png`, animations: 'disabled' });
};

test.use({ viewport: { width: 1280, height: 860 } });

test('the pages a visitor sees', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Log in' }).waitFor();
  await capture(page, 'login');

  await logIn(page, USER);
  await page.getByRole('article').first().waitFor();
  await capture(page, 'events');

  await page.getByText('More filters').click();
  await page.getByLabel('Venue').fill('delhi');
  await page.getByLabel('Highest price').fill('1500');
  await page
    .getByRole('article', { name: 'Open Mic, Closed Doors' })
    .waitFor({ state: 'detached' });
  await capture(page, 'search');

  await page.getByRole('button', { name: 'Book Monsoon Static' }).click();
  await page.getByRole('button', { name: 'One more' }).click();
  await capture(page, 'booking');
  await page.getByRole('button', { name: 'Not now' }).click();

  await page.goto('/');
  await bookTwoTickets(page, 'Open Mic, Closed Doors');
  await bookTwoTickets(page, 'Monsoon Static');
  await page.getByRole('link', { name: 'My bookings' }).click();
  await page.getByRole('button', { name: 'Cancel booking for Open Mic, Closed Doors' }).click();
  await page.getByRole('button', { name: 'Cancel booking', exact: true }).click();
  await page.getByText('Cancelled').waitFor();
  await capture(page, 'my-bookings');
});

test('the box office', async ({ page }) => {
  await logIn(page, ADMIN);
  await page.getByRole('link', { name: 'Box office' }).click();
  await page.getByRole('row', { name: /Monsoon/ }).waitFor();
  await capture(page, 'box-office');
  await page.getByRole('button', { name: 'Edit Monsoon Static' }).click();
  await capture(page, 'edit-event');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });

  test('events', async ({ page }) => {
    await logIn(page, USER);
    await page.getByRole('article').first().waitFor();
    await capture(page, 'events-mobile');
  });
});
