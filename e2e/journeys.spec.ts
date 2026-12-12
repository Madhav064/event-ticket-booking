import { expect, test } from '@playwright/test';
import { ADMIN, bookTwoTickets, logIn } from './actions';

test('a newcomer registers, finds an event, books it and cancels', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Create an account' }).click();
  await page.getByLabel('Name').fill('Ravi Kumar');
  await page.getByLabel('Email').fill('ravi@example.com');
  await page.getByLabel('Password').fill('a-long-password');
  await page.getByRole('button', { name: 'Create account' }).click();

  await page.getByLabel('Event name').fill('monsoon');
  const ticket = page.getByRole('article', { name: 'Monsoon Static' });
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(ticket).toContainText('180 seats left');

  await bookTwoTickets(page, 'Monsoon Static');
  await expect(ticket).toContainText('178 seats left');

  await page.getByRole('link', { name: 'My bookings' }).click();
  await expect(ticket).toContainText('2 tickets');
  await expect(ticket).toContainText('₹2,998');
  await ticket.getByRole('button').click();
  await page.getByRole('button', { name: 'Cancel booking', exact: true }).click();
  await expect(ticket).toContainText('Cancelled');

  await page.getByRole('link', { name: 'Events' }).click();
  await expect(ticket).toContainText('180 seats left');
});

test('an admin adds an event, adds seats to it, edits it and deletes it', async ({ page }) => {
  await logIn(page, ADMIN);
  await page.getByRole('link', { name: 'Box office' }).click();

  await page.getByRole('button', { name: 'Add event' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Event code').fill('e2e-01');
  await dialog.getByLabel('Category').selectOption('Sports');
  await dialog.getByLabel('Name').fill('Kabaddi Night');
  await dialog.getByLabel('Venue').fill('Thyagaraj Stadium, Delhi');
  await dialog.getByLabel('Date and time').fill('2090-07-01T19:30');
  await dialog.getByLabel('Ticket price (₹)').fill('250');
  await dialog.getByLabel('Seats').fill('40');
  await dialog.getByRole('button', { name: 'Add event' }).click();

  const row = page.getByRole('row', { name: /Kabaddi/ });
  await expect(row).toContainText('E2E-01');
  await expect(row).toContainText('₹250');

  await row.getByRole('button', { name: 'Add seats to Kabaddi Night' }).click();
  await dialog.getByLabel('Seats to add').fill('60');
  await dialog.getByRole('button', { name: 'Add seats' }).click();
  await expect(row.getByRole('cell', { name: '100', exact: true })).toBeVisible();

  await row.getByRole('button', { name: 'Edit Kabaddi Night' }).click();
  await dialog.getByLabel('Name').fill('Kabaddi Final');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('Kabaddi Final');

  await row.getByRole('button', { name: 'Delete Kabaddi Final' }).click();
  await dialog.getByRole('button', { name: 'Delete event' }).click();
  await expect(row).toHaveCount(0);
});
