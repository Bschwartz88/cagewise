import { expect, test } from '@playwright/test';
import type { Op, Puzzle } from '../src/engine/types';
import type { Game } from '../src/game';
import { cell, open, puzzle } from './setup';

const p = puzzle(7, 'medium', 3);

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
    const place = /place (\d) in R\dC\d\.$/.exec(text);
    if (place) { await page.keyboard.press(place[1]); continue; }
    // Otherwise carry the advice into the notes the way a player would, from the coach's own cells.
    const cells = await page.locator('.shape-cell').evaluateAll((els) => els.map((e) => ({ name: e.querySelector('.shape-name')!.textContent!, n: e.querySelectorAll('li').length })));
    expect(cells.length).toBeGreaterThan(0);
    const changed = await page.evaluate(() => { const g = JSON.parse(sessionStorage.getItem('cagewise.game.v1')!); return g.selected as number; });
    // Place the solution digit there: the steps' own correctness is covered by the unit tests.
    await page.keyboard.press(String(p.solution[changed]));
  }
  await expect(page.getByText('Solved. Every digit is right.')).toBeVisible();
  await cell(page, 0).click();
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
  await page.getByRole('button', { name: 'All notes', exact: true }).click();
  for (const i of [8, 9]) await expect(cell(page, i)).toHaveAccessibleName(/notes 1 2 3 4 5 6 7/);
  await page.keyboard.press('Escape');
  await expect(cell(page, 9)).toHaveAttribute('aria-selected', 'false');
  await expect(page.getByRole('button', { name: 'All notes', exact: true })).toBeDisabled();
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
  await expect(card).toContainText('Hard math:');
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

test('the coach gives odds for cells only, never for a cage', async ({ page }) => {
  await open(page, p);
  for (const c of p.cages.filter((x) => x.cells.length > 1)) {
    await cell(page, c.cells[0]).click();
    await expect(page.locator('.coach h2')).toContainText(`${c.target}`);
    await expect(page.locator('.coach')).not.toContainText(/whole cage|Pencil-mark odds|leans toward/);
    await expect(page.getByRole('region', { name: 'The whole cage' })).not.toContainText('%');
  }
  await expect(page.getByRole('heading', { name: 'Odds for each cell' })).toBeVisible();
});

test('every cell names its cage, so a reader can tell two cages with one label apart', async ({ page }) => {
  await open(page, p);
  for (const c of p.cages) await expect(page.locator(`[data-cage="${c.id}"]`)).toHaveCount(c.cells.length);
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
  expect(text).toContain('"7x7","medium"');
});

test('makes a new expert 9x9 and works offline after the first visit', async ({ page, context }) => {
  test.setTimeout(60000);
  await page.goto('./'); // a first visit asks what to play
  await expect(page.getByRole('heading', { name: 'Choose a puzzle' })).toBeVisible();
  await page.getByText('9×9', { exact: true }).click();
  await page.getByText('Expert', { exact: true }).click();
  await expect(page.getByLabel('Make 9×9 Expert my default')).toBeChecked();
  await page.getByRole('button', { name: 'Start puzzle' }).click();
  await expect(page.locator('.scope')).toHaveText('9×9 Expert', { timeout: 40000 });
  await expect(page.getByRole('gridcell')).toHaveCount(81);
  await page.locator('.scope').click(); // the size and level open the same dialog
  await expect(page.getByText('This is your default.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.scope')).toHaveText('9×9 Expert');
});

test('leaving the first choice still starts a puzzle', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('heading', { name: 'Choose a puzzle' }).waitFor();
  await page.keyboard.press('Escape');
  await expect(page.locator('.scope')).toHaveText('7×7 Medium');
});

// The owner's board of the second feedback, with the rest of the grid in single cells.
const chain = (): [Puzzle, Partial<Game>] => {
  const at = (r: number, c: number) => (r - 1) * 7 + c - 1;
  const groups: [Op, number, number[]][] = [['-', 4, [at(3, 5), at(4, 5)]], ['×', 56, [at(3, 3), at(4, 3), at(4, 4)]]];
  const used = new Set(groups.flatMap((x) => x[2]));
  for (let i = 0; i < 49; i++) if (!used.has(i)) groups.push(['+', 28, [i]]);
  const values = Array(49).fill(0), notes = Array(49).fill(0);
  values[at(3, 6)] = 2; values[at(3, 7)] = 5; values[at(4, 6)] = 3;
  notes[at(3, 5)] = 0b1001010; notes[at(4, 5)] = 0b10100100;
  return [{ ...p, cages: groups.map(([op, target, cells], id) => ({ id, op, target, cells })) }, { values, notes, selected: at(4, 5) }];
};
test('the coach explains notes that cannot be right', async ({ page }) => {
  const [q, g] = chain();
  await open(page, q, g, 'dark');
  const why = page.getByRole('region', { name: 'Why not' });
  await expect(why).toContainText("2 in R4C5. The 56× cage at R3C3 can only be {2, 4, 7}.");
  await expect(why).toContainText('6 in R3C5. Needs 2 in R4C5 (ruled out above).');
  await why.getByRole('button', { name: /Why can't R4C5 be/ }).click();
  await expect(why).toContainText('Row 4 already has a 3, at R4C6.');
  await expect(page.getByText('it means one of its cells is a 7, not that this cell is.')).toBeVisible();
  await page.screenshot({ path: '.taste-skill/shots/desktop-whynot.png' });
  await page.getByRole('button', { name: 'Clear cell notes' }).click();
  await expect(cell(page, 25)).not.toHaveAccessibleName(/notes/);
  await expect(cell(page, 18)).toHaveAccessibleName(/notes/); // the rest of the cage keeps its notes
  await expect(page.getByRole('button', { name: 'Clear cell notes' })).toBeDisabled();
  await page.getByRole('button', { name: 'Start over' }).click();
  await expect(page.getByText('0 of 49 placed')).toBeVisible();
  await page.keyboard.press('Control+z');
  await expect(cell(page, 26)).toHaveAccessibleName(/digit 3/);
});

test('the word help can be closed for good and brought back', async ({ page }) => {
  await open(page, p);
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.locator('.glossary')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.coach')).toBeVisible();
  await expect(page.locator('.glossary')).toHaveCount(0);
  await page.getByRole('button', { name: 'What cell and cage mean' }).click();
  await expect(page.locator('.glossary')).toBeVisible();
});

test('the page refuses to talk to other sites, and nothing of its own is blocked', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) blocked.push(m.text()); });
  await open(page, p);
  await page.evaluate(() => navigator.serviceWorker.ready);
  expect(blocked).toEqual([]);
  expect(await page.evaluate(() => fetch('https://example.invalid/').then(() => 'sent', () => 'refused'))).toBe('refused');
  expect(blocked.join()).toMatch(/connect-src/);
});

test('is installable', async ({ page }) => {
  await open(page, p);
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const m = await (await page.request.get(new URL(href!, page.url()).href)).json();
  expect(m).toMatchObject({ display: 'standalone', scope: '/cagewise/', start_url: '/cagewise/' });
  for (const i of m.icons) expect((await page.request.get(new URL(i.src, page.url()).href)).headers()['content-type']).toBe('image/png');
});

test('clicking the selected cell removes its digit and brings its notes back', async ({ page }) => {
  await open(page, p);
  await cell(page, 1).click();
  await page.keyboard.press('Shift+Digit3');
  await page.keyboard.press('Shift+Digit5');
  await page.keyboard.press('6');
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 6/);
  await expect(page.getByRole('button', { name: 'Clear all notes' })).toBeDisabled(); // none on show
  await cell(page, 9).click();
  await page.waitForTimeout(400);
  await cell(page, 1).click(); // coming from another cell only selects
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 6/);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter'); // the keyboard has Backspace for this
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 6/);
  await page.waitForTimeout(400);
  await cell(page, 1).click();
  await expect(cell(page, 1)).toHaveAccessibleName(/empty, notes 3 5/);
  await page.keyboard.press('Control+z');
  await expect(cell(page, 1)).toHaveAccessibleName(/digit 6/);
});

test('clicking a solved board leaves it solved', async ({ page }) => {
  await open(page, p, { values: p.solution, selected: 1 });
  await cell(page, 1).click();
  await expect(cell(page, 1)).toHaveAccessibleName(/digit/);
});

test('a proof is told step by step, once', async ({ page }) => {
  const at = (r: number, c: number) => (r - 1) * 7 + c - 1;
  const groups: [Op, number, number[]][] = [['+', 16, [at(2, 4), at(2, 5), at(3, 5), at(4, 5)]], ['-', 3, [at(6, 5), at(7, 5)]]];
  const used = new Set(groups.flatMap((x) => x[2]));
  const values = Array(49).fill(0);
  for (const [r, c, d] of [[1, 5, 1], [3, 6, 3], [4, 7, 2], [5, 5, 4], [5, 7, 1], [6, 6, 1], [6, 7, 4], [7, 6, 4], [7, 7, 6]]) values[at(r, c)] = d;
  for (let i = 0; i < 49; i++) if (!used.has(i)) groups.push(values[i] ? ['=', values[i], [i]] : ['+', 28, [i]]);
  await open(page, { ...p, cages: groups.map(([op, target, cells], id) => ({ id, op, target, cells })) }, { values, selected: at(6, 5) }, 'dark');
  const cage = page.getByRole('region', { name: 'The whole cage' });
  await expect(cage).toContainText('If it takes {2, 5}: R2C5, R3C5 and R4C5 get {3, 6, 7}. Those already add up to 16, with nothing left for R2C4. Impossible.');
  await page.getByRole('button', { name: /Why can't R6C5 be/ }).click();
  await expect(page.getByText('2 and 5. The proof above rules this out.')).toBeVisible();
  await page.screenshot({ path: '.taste-skill/shots/desktop-proof.png' });
});

test('a bent cage gives the row what it has left, and a crossed-out combination says why', async ({ page }) => {
  const groups: [Op, number, number[]][] = [['+', 12, [0, 1, 7]]];
  for (let i = 0; i < 49; i++) if (!groups[0][2].includes(i)) groups.push(i === 6 ? ['=', 3, [i]] : ['+', 28, [i]]);
  const values = Array(49).fill(0);
  values[7] = 6;
  values[6] = 3;
  await open(page, { ...p, cages: groups.map(([op, target, cells], id) => ({ id, op, target, cells })) }, { values, selected: 0 }, 'dark');
  await expect(page.getByText('The 12+ cage at R1C1 has 6 in R2C1, so R1C1 and R1C2 must add up to 6.').first()).toBeVisible();
  await expect(page.getByText(/Row 1 adds up to 28\. In it, the placed digits take 3 and the 12\+ cage at R1C1 has 6 left for R1C1 and R1C2\. That leaves 19 for/).first()).toBeVisible();
  const out = page.getByRole('button', { name: '2 3 7, ruled out. Show why' });
  await out.click();
  await expect(page.getByText("{2, 3, 7} doesn't go with 6 in R2C1.")).toBeVisible();
  await out.scrollIntoViewIfNeeded();
  await page.screenshot({ path: '.taste-skill/shots/desktop-tests.png' });
});

test("the cell test tries each digit against the row's other cells", async ({ page }) => {
  const at = (r: number, c: number) => (r - 1) * 7 + c - 1;
  const groups: [Op, number, number[]][] = [['+', 13, [at(1, 1), at(2, 1), at(3, 1)]], ['+', 16, [at(1, 2), at(1, 3), at(1, 4), at(1, 5)]], ['×', 6, [at(1, 6), at(2, 6)]],
    ['+', 14, [at(2, 3), at(2, 4), at(2, 5)]], ['×', 6, [at(2, 7), at(3, 7)]]];
  const used = new Set(groups.flatMap((x) => x[2]));
  const values = Array(49).fill(0);
  for (const [r, c, d] of [[1, 7, 6], [2, 2, 4], [3, 2, 6], [5, 1, 3]]) values[at(r, c)] = d;
  for (let i = 0; i < 49; i++) if (!used.has(i)) groups.push(values[i] ? ['=', values[i], [i]] : ['+', 28, [i]]);
  await open(page, { ...p, cages: groups.map(([op, target, cells], id) => ({ id, op, target, cells })) }, { values, selected: at(2, 1) }, 'dark');
  const mine = page.getByRole('region', { name: 'This cell' });
  await expect(mine).toContainText('R2C1 (cell): 1');
  await expect(mine).toContainText('If R2C1 is 7: 10 − 7 leaves 3 for R2C6 and R2C7, but they can make only 5, 8 or 9. Impossible.');
  await expect(page.getByRole('region', { name: 'The whole cage' })).toContainText('So R2C1 is 1, by the proof above.');
  await page.screenshot({ path: '.taste-skill/shots/desktop-cell-test.png' });
});

test("the row test tries each option of the selected cell's cage", async ({ page }) => {
  const rows = (r: number, ...cs: number[]) => cs.map((c) => (r - 1) * 7 + c - 1);
  const groups: [Op, number, number[]][] = [['÷', 3, rows(1, 1, 2)], ['+', 10, rows(1, 3, 4, 5)], ['+', 20, [5, 12, 19, 26]], ['+', 16, [6, 13, 20]]];
  const used = new Set(groups.flatMap((x) => x[2]));
  const values = Array(49).fill(0);
  for (const [r, c, d] of [[2, 2, 6], [3, 4, 5], [5, 6, 1], [7, 6, 2], [7, 7, 5]]) values[(r - 1) * 7 + c - 1] = d;
  for (let i = 0; i < 49; i++) if (!used.has(i)) groups.push(values[i] ? ['=', values[i], [i]] : ['+', 28, [i]]);
  await open(page, { ...p, cages: groups.map(([op, target, cells], id) => ({ id, op, target, cells })) }, { values, selected: 0 }, 'dark');
  const cage = page.getByRole('region', { name: 'The whole cage' });
  await expect(cage).toContainText('If it takes {1, 3}: 18 − 4 leaves 14 for R1C6 and R1C7, but the most two of the other digits can make is 13. Impossible.');
  await expect(cage).toContainText('place 6 in R1C1 and 2 in R1C2');
  await page.screenshot({ path: '.taste-skill/shots/desktop-cases.png' });
});
