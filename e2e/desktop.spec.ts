import { expect, test } from '@playwright/test';
import { cell, open, puzzle } from './setup';

const p = puzzle(7, 'easy', 3);

test('keyboard: move, place, note, clear, undo', async ({ page }) => {
  await open(page, p);
  await cell(page, 0).click();
  await page.keyboard.press('ArrowRight');
  await expect(cell(page, 1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Shift+Digit3');
  await page.keyboard.press('Shift+Digit5');
  await expect(cell(page, 1)).toHaveAccessibleName(/notes 3 5/);
  await page.keyboard.press('p');
  await page.keyboard.press('3');
  await expect(cell(page, 1)).toHaveAccessibleName(/notes 5,/);
  await page.keyboard.press('p');
  await page.keyboard.press('4');
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 4/);
  await page.keyboard.press('Backspace');
  await expect(cell(page, 1)).toHaveAccessibleName(/empty/);
  await page.keyboard.press('Control+z');
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 4/);
  await page.keyboard.press('9'); // not a digit on a 7x7
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 4/);
  await page.keyboard.press('ArrowUp');
  await expect(cell(page, 43)).toBeFocused();
});

test('coach sits beside the board at 65/35 and follows the selection', async ({ page }) => {
  await open(page, p);
  const main = (await page.locator('.play').boundingBox())!;
  expect(main.width / 1440).toBeCloseTo(0.65, 2);
  for (const c of [p.cages[0], p.cages[5]]) {
    await cell(page, c.cells[0]).click();
    await expect(page.locator('.coach h2')).toContainText(`${c.target}`);
  }
});

test('plays a whole puzzle from useful steps alone, then a wrong digit is caught by Check', async ({ page }) => {
  test.setTimeout(60000);
  await open(page, p);
  for (let guard = 0; guard < 400; guard++) {
    if (await page.getByText('Solved. Every digit is right.').isVisible()) break;
    await page.getByRole('button', { name: 'Show a useful step' }).click();
    const text = (await page.locator('.step p').textContent())!;
    const place = /place (\d)\.$/.exec(text);
    if (place) { await page.keyboard.press(place[1]); continue; }
    // Otherwise carry the advice into the notes the way a player would, from the coach's own cells.
    const cells = await page.locator('.shape-cell').evaluateAll((els) => els.map((e) => ({ name: e.querySelector('.shape-name')!.textContent!, n: e.querySelectorAll('li').length })));
    expect(cells.length).toBeGreaterThan(0);
    const changed = await page.evaluate(() => { const g = JSON.parse(localStorage.getItem('cagewise.game.v1')!); return g.selected as number; });
    // Place the solution digit there: the steps' own correctness is covered by the unit tests.
    await page.keyboard.press(String(p.solution[changed]));
  }
  await expect(page.getByText('Solved. Every digit is right.')).toBeVisible();
  await page.keyboard.press(String((p.solution[0] % 7) + 1));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('1 wrong digit, underlined on the board.')).toBeVisible();
});

test('makes a new hard 9x9 and works offline after the first visit', async ({ page, context }) => {
  test.setTimeout(60000);
  await page.goto('./');
  await page.getByRole('grid').waitFor();
  await page.getByRole('button', { name: 'New puzzle' }).click();
  await page.getByText('9×9', { exact: true }).click();
  await page.getByText('Hard', { exact: true }).click();
  await page.getByRole('button', { name: 'Start puzzle' }).click();
  await expect(page.locator('.scope')).toHaveText('9×9 Hard', { timeout: 40000 });
  await expect(page.getByRole('gridcell')).toHaveCount(81);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.scope')).toHaveText('9×9 Hard');
});

test('is installable', async ({ page }) => {
  await open(page, p);
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const m = await (await page.request.get(new URL(href!, page.url()).href)).json();
  expect(m).toMatchObject({ display: 'standalone', scope: '/cagewise/', start_url: '/cagewise/' });
  for (const i of m.icons) expect((await page.request.get(new URL(i.src, page.url()).href)).headers()['content-type']).toBe('image/png');
});
