import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { cageLabel, cellName } from '../src/engine/lines';
import { cell, open, puzzle } from './setup';

// The cagewise-coach skill reads the board with this script, so a change to the page must not break it.
const script = readFileSync('.agents/skills/cagewise-coach/read-board.js', 'utf8');

test('the skill reads the whole board, and only what the player can see', async ({ page }) => {
  const p = puzzle(9, 'hard', 2);
  const values = p.solution.map((d, i) => (i === 3 ? d : 0));
  const notes = p.solution.map((_, i) => (i === 0 ? (1 << 2) | (1 << 9) : i === 3 ? 1 << 5 : 0));
  await open(page, p, { values, notes, selected: 10 });
  const text = await page.evaluate<string>(script);
  const got = JSON.parse(text);
  expect(got).toMatchObject({ puzzle: '9×9 Hard', status: '1 of 81 placed', selected: 'R2C2' });
  expect(got.placed).toEqual({ R1C4: p.solution[3] });
  expect(got.notes).toEqual({ R1C1: [2, 9] }); // notes under a placed digit don't show
  const sorted = (cells: string[]) => [...cells].sort().join(' ');
  expect(got.cages.map((c: string) => { const [target, cells] = c.split(': '); return `${target}: ${sorted(cells.split(' '))}`; }).sort())
    .toEqual(p.cages.map((c) => `${cageLabel(c)}: ${sorted(c.cells.map((x) => cellName(9, x)))}`).sort());
  expect(got.coach).toContain('R2C2');
  expect(text).not.toContain('solution');
  expect(script.replace(/^\/\/.*$/gm, '')).not.toMatch(/Storage/);
  await expect(cell(page, 10)).toHaveAttribute('aria-selected', 'true'); // reading moves nothing
  await page.getByRole('button', { name: 'Hide coach' }).click();
  expect(JSON.parse(await page.evaluate<string>(script)).coach).toContain('The coach is hidden');
});
