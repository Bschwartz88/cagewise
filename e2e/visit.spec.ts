import { expect, test } from '@playwright/test';
import { cell, open, puzzle } from './setup';

const p = puzzle(7, 'medium', 3);

test('a refresh keeps the game, a new window starts an empty default puzzle', async ({ page, context }) => {
  // The game an older version left behind must not come back either.
  await page.addInitScript(() => {
    localStorage.setItem('cagewise.prefs.v1', JSON.stringify({ usual: { n: 8, level: 'easy' } }));
  });
  await open(page, p);
  await cell(page, 4).click();
  await page.keyboard.press('6');
  await page.reload();
  await expect(cell(page, 4)).toHaveAccessibleName(/digit 6/);
  await page.evaluate(() => localStorage.setItem('cagewise.game.v1', sessionStorage.getItem('cagewise.game.v1')!));
  await page.close();

  const next = await context.newPage();
  await next.goto('./');
  await expect(next.locator('.scope')).toHaveText('8×8 Medium', { timeout: 20000 });
  await expect(next.getByText('0 of 64 placed')).toBeVisible();
  await expect(next.getByRole('dialog')).toHaveCount(0);
  expect(await next.evaluate(() => localStorage.getItem('cagewise.game.v1'))).toBeNull();
});

test('without a default, a new window asks for size and level', async ({ page, context }) => {
  await open(page, p);
  await page.close();
  const next = await context.newPage();
  await next.goto('./');
  await expect(next.getByRole('heading', { name: 'Choose a puzzle' })).toBeVisible();
});
