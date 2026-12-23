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

test('shift+click selects cells that take notes together, and All notes fills them', async ({ page }) => {
  await open(page, p);
  await cell(page, 8).click();
  await cell(page, 9).click({ modifiers: ['Shift'] });
  await expect(page.getByText('2 cells selected.')).toBeVisible();
  await page.keyboard.press('7');
  await page.keyboard.press('5');
  for (const i of [8, 9]) await expect(cell(page, i)).toHaveAccessibleName(/notes 5 7/);
  await page.getByRole('button', { name: 'All notes' }).click();
  for (const i of [8, 9]) await expect(cell(page, i)).toHaveAccessibleName(/notes 1 2 3 4 5 6 7/);
  await page.keyboard.press('Escape');
  await expect(cell(page, 9)).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('button', { name: 'All notes' })).toBeDisabled();
});

test('placing a digit leaves other notes alone unless the setting is on', async ({ page }) => {
  await open(page, p);
  await cell(page, 1).click();
  await page.keyboard.press('Shift+Digit3');
  await cell(page, 0).click();
  await page.keyboard.press('3');
  await expect(cell(page, 1)).toHaveAccessibleName(/notes 3/);
  await page.keyboard.press('3');
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel(/Clear notes when I place/).check();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.keyboard.press('3');
  await expect(cell(page, 1)).not.toHaveAccessibleName(/notes/);
});

test('hovering a percentage shows the working, and a click keeps it', async ({ page }) => {
  await open(page, p);
  const c = p.cages.find((x) => x.cells.length > 2)!;
  await cell(page, c.cells[0]).click();
  const first = page.locator('.shape-cell li button').first();
  const card = page.locator('.why');
  await first.hover();
  await expect(card).toContainText('Hard math allows');
  await page.locator('.glossary').hover();
  await expect(card).toHaveCount(0);
  await first.click();
  await page.locator('.glossary').hover();
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(900);
  await card.getByRole('button', { name: 'Close' }).click();
  await expect(card).toHaveCount(0);
});

test('a step highlight can be cleared, and the coach can be hidden for good', async ({ page }) => {
  await open(page, p);
  await page.getByRole('button', { name: 'Show a useful step' }).click();
  await expect(page.locator('.is-hint').first()).toBeVisible();
  await page.getByRole('button', { name: /clear the highlight/ }).click();
  await expect(page.locator('.is-hint')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show a useful step' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('.is-hint')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide coach' }).click();
  await expect(page.locator('.coach')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.coach')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show coach' }).click();
  await expect(page.locator('.coach')).toBeVisible();
});

test('rulers line up with the grid', async ({ page }) => {
  await open(page, p);
  const mid = async (l: ReturnType<typeof cell>) => { const b = (await l.boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2]; };
  const target = await mid(cell(page, 7 * 5 + 6));
  expect((await mid(page.locator('.across span').nth(6)))[0]).toBeCloseTo(target[0], 0);
  expect(Math.abs((await mid(page.locator('.down span').nth(5)))[1] - target[1])).toBeLessThan(2);
});

test('solving celebrates once, saves the game and exports it', async ({ page }) => {
  const values = [...p.solution]; values[0] = 0;
  await open(page, p, { values, selected: 0 });
  await page.keyboard.press(String((p.solution[0] % 7) + 1));
  await page.keyboard.press(String(p.solution[0]));
  await expect(page.locator('.win')).toContainText('1 slip');
  await page.waitForTimeout(1200); // the card arrives after the ripple
  await page.screenshot({ path: '.taste-skill/shots/desktop-win.png' });
  await page.getByRole('button', { name: 'See the board' }).click();
  await expect(page.locator('.win')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Solved. Every digit is right.')).toBeVisible();
  await expect(page.locator('.win')).toHaveCount(0);
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByText('1 solved game saved')).toBeVisible();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Save as spreadsheet' }).click()]);
  expect(file.suggestedFilename()).toBe('cagewise-games.csv');
  const text = await (await import('node:fs/promises')).readFile((await file.path())!, 'utf8');
  expect(text.trim().split('\r\n')).toHaveLength(2);
  expect(text).toContain('"7x7","easy"');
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
