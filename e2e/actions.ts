import type { Page } from '@playwright/test';

/** The demo logins created by `npm run db:seed`. */
export const ADMIN = { email: 'admin@matinee.example', password: 'matinee-admin' };
export const USER = { email: 'asha@matinee.example', password: 'matinee-demo' };

export async function logIn(page: Page, { email, password }: typeof USER) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.getByRole('button', { name: 'Log out' }).waitFor();
}

export async function bookTwoTickets(page: Page, eventName: string) {
  await page.getByRole('button', { name: `Book ${eventName}` }).click();
  await page.getByRole('button', { name: 'One more' }).click();
  await page.getByRole('button', { name: 'Book 2 tickets' }).click();
  await page.getByText('Booked. Enjoy the show!').waitFor();
  await page.getByRole('button', { name: 'Done' }).click();
}
