import { expect, test } from '@playwright/test';
import { cell, midGame, open, puzzle } from './setup';

const p = puzzle(9);

test('board uses the full width less 16px, and targets are thumb sized', async ({ page }) => {
  await open(page, p);
  const w = page.viewportSize()!.width;
  expect((await page.locator('.board').boundingBox())!.width).toBeCloseTo(w - 16, 0);
  for (const b of await page.locator('.pad button, .top button').all()) {
    const r = (await b.boundingBox())!;
    expect(Math.min(r.width, r.height)).toBeGreaterThanOrEqual(43.5);
  }
});

test('pencil, place and erase by touch', async ({ page }) => {
  await open(page, p);
  await cell(page, 10).tap();
  await page.getByRole('button', { name: 'Pencil' }).tap();
  await page.getByRole('button', { name: 'Note 2' }).tap();
  await page.getByRole('button', { name: 'Note 7' }).tap();
  await expect(cell(page, 10)).toHaveAccessibleName(/notes 2 7/);
  await page.getByRole('button', { name: 'Pencil' }).tap();
  await page.getByRole('button', { name: 'Place 7' }).tap();
  await expect(cell(page, 10)).toHaveAccessibleName(/digit 7/);
  await page.getByRole('button', { name: 'Erase' }).tap();
  await expect(cell(page, 10)).toHaveAccessibleName(/empty/);
});

test('drawer opens by button and double tap, keeps the cage in view and the board its size', async ({ page }) => {
  await open(page, p, midGame(p));
  const before = (await page.locator('.board').boundingBox())!.width;
  const bottom = cell(page, 80);
  await bottom.tap();
  await page.getByRole('button', { name: 'Analyze cage' }).tap();
  const sheet = page.getByRole('dialog', { name: 'Coach' });
  await expect(sheet).toBeVisible();
  await page.waitForTimeout(400);
  const top = (await sheet.boundingBox())!.y;
  const c = (await bottom.boundingBox())!;
  expect(c.y + c.height).toBeLessThanOrEqual(top + 1);
  expect((await page.locator('.board').boundingBox())!.width).toBeCloseTo(before, 0);
  await page.getByRole('button', { name: 'Close coach' }).tap();
  await expect(sheet).toBeHidden();
  await page.waitForTimeout(400);
  await cell(page, 0).tap();
  await cell(page, 0).tap();
  await expect(sheet).toBeVisible();
});

test('nothing in the coach runs off the side', async ({ page }) => {
  for (const big of [p.cages.reduce((a, b) => (b.target > a.target ? b : a)), p.cages.find((c) => c.cells.length === 1) ?? p.cages[0]]) {
    await open(page, p, { ...midGame(p), selected: big.cells[0] });
    await page.getByRole('button', { name: 'Analyze cage' }).tap();
    await page.waitForTimeout(400);
    expect(await page.locator('.coach').evaluate((e) => [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().right > innerWidth + 1).map((x) => x.className))).toEqual([]);
    await page.evaluate(() => sessionStorage.clear());
  }
});

test('the page itself never scrolls', async ({ page }) => {
  await open(page, p);
  expect(await page.evaluate(() => { scrollTo(0, 300); return [scrollY, document.documentElement.scrollHeight <= innerHeight]; })).toEqual([0, true]);
});

test('the game survives a refresh', async ({ page }) => {
  await open(page, p);
  await cell(page, 4).tap();
  await page.getByRole('button', { name: 'Place 6' }).tap();
  await page.reload();
  await expect(cell(page, 4)).toHaveAccessibleName(/digit 6/);
});

test('a tap on the selected cell removes its digit, a double tap only opens the coach', async ({ page }) => {
  await open(page, p);
  await cell(page, 4).tap();
  await page.getByRole('button', { name: 'Place 6' }).tap();
  await cell(page, 20).tap();
  await page.waitForTimeout(400);
  await cell(page, 4).tap();
  await cell(page, 4).tap();
  await expect(page.getByRole('dialog', { name: 'Coach' })).toBeVisible();
  await expect(cell(page, 4)).toHaveAccessibleName(/digit 6/);
  await page.getByRole('button', { name: 'Close coach' }).tap();
  await page.waitForTimeout(400);
  await cell(page, 4).tap();
  await expect(cell(page, 4)).toHaveAccessibleName(/empty/);
});

test('the new puzzle dialog fits without scrolling', async ({ page }) => {
  await open(page, p, { values: p.solution.map((d, i) => (i ? 0 : d)) });
  await page.getByRole('button', { name: 'New puzzle' }).tap();
  await page.getByRole('heading', { name: 'New puzzle' }).waitFor();
  expect(await page.locator('dialog[open]').evaluate((d) => d.scrollHeight - d.clientHeight)).toBeLessThanOrEqual(1);
});
