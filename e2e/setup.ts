import type { Page } from '@playwright/test';
import type { GridSize, Level, Puzzle } from '../src/engine/types';
import { newGame, type Game } from '../src/game';
import { generatePuzzle } from '../src/generator/generate';

export const puzzle = (n: GridSize = 9, level: Level = 'medium', seed = 5): Puzzle => generatePuzzle(n, level, seed);

/** Opens the app with a known puzzle already saved. */
export async function open(page: Page, p: Puzzle, change: Partial<Game> = {}, theme = 'light') {
  await page.addInitScript(([g, t]) => {
    if (!sessionStorage.getItem('cagewise.game.v1')) sessionStorage.setItem('cagewise.game.v1', g);
    localStorage.setItem('cagewise.theme', t);
  }, [JSON.stringify({ ...newGame(p), ...change }), theme]);
  await page.goto('./');
  await page.getByRole('grid').waitFor();
}

/** A half-played board: about a third placed, notes elsewhere. */
export function midGame(p: Puzzle): Partial<Game> {
  const values = p.solution.map((d, i) => (i % 3 === 0 ? d : 0));
  const notes = p.solution.map((d, i) => (values[i] ? 0 : (1 << d) | (1 << ((d % p.n) + 1)) | (i % 2 ? 1 << (((d + 3) % p.n) + 1) : 0)));
  return { values, notes, selected: p.n * 4 + 4 };
}
export const cell = (page: Page, i: number) => page.locator(`[data-cell="${i}"]`);
