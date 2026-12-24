import { describe, expect, it } from 'vitest';
import { ALL, solveLogic, startMasks } from '../src/engine/logic';
import { lineCells } from '../src/engine/lines';
import { satisfies } from '../src/engine/tuples';
import { generatePuzzle, NEEDS, tally } from '../src/generator/generate';
import { latinSquare } from '../src/generator/latin';
import { rng } from '../src/generator/random';
import { countSolutions, gridOf } from './helpers';

describe('the test counter itself', () => {
  it('sees more than one solution when there is one', () => {
    const cells = Array.from({ length: 49 }, (_, i) => [Math.floor(i / 7) + 1, (i % 7) + 1] as [number, number]);
    const s = latinSquare(7, rng(1));
    const singles = cells.map((c, i) => ['=', s[i], c] as ['=', number, [number, number]]);
    expect(countSolutions(gridOf(7, ...singles))).toBe(1);
    const loose = gridOf(7, ...singles.slice(14), ...cells.slice(0, 7).map(([, c]) => ['+', s[c - 1] + s[c + 6], [1, c], [2, c]] as ['+', number, [number, number], [number, number]]));
    expect(countSolutions(loose)).toBe(2);
  });
});

for (const n of [7, 8, 9] as const)
  for (const level of ['medium', 'hard', 'expert'] as const)
    describe(`${n}x${n} ${level}`, () => {
      it('is well formed, has one solution, and logic alone finishes it', { timeout: 60000 }, () => {
        for (const seed of level !== 'medium' ? [1, 2] : [1, 2, 3, 4, 5]) {
          const p = generatePuzzle(n, level, seed);
          expect(p.cages.flatMap((c) => c.cells).sort((a, b) => a - b)).toEqual(Array.from({ length: n * n }, (_, i) => i));
          for (let l = 0; l < 2 * n; l++) expect(new Set(lineCells(n, l).map((c) => p.solution[c])).size).toBe(n);
          for (const c of p.cages) {
            expect(c.cells.length).toBeLessThanOrEqual(4);
            expect(satisfies(c.cells.map((x) => p.solution[x]), c.op, c.target)).toBe(true);
            // connected
            const seen = [c.cells[0]];
            for (const x of seen) for (const y of c.cells) if (!seen.includes(y) && (Math.abs(x - y) === n || (Math.abs(x - y) === 1 && Math.floor(x / n) === Math.floor(y / n)))) seen.push(y);
            expect(seen).toHaveLength(c.cells.length);
          }
          const done = solveLogic(p, startMasks(n, Array(n * n).fill(0)), ALL);
          // Each level needs something the one below doesn't have.
          expect(solveLogic(p, startMasks(n, Array(n * n).fill(0)), level === 'medium' ? 2 : level === 'hard' ? 3 : 4).solved).toBe(false);
          expect(done.solved).toBe(true);
          expect(done.masks.map((m) => 31 - Math.clz32(m))).toEqual(p.solution);
          if (level === 'expert') {
            expect(tally(done.uses).top).toBeGreaterThanOrEqual(NEEDS.top);
            expect(tally(done.uses).advanced).toBeGreaterThanOrEqual(NEEDS.advanced);
          }
          expect(countSolutions(p)).toBe(1);
        }
      });
    });

it('the same seed gives the same puzzle', () => {
  expect(generatePuzzle(8, 'medium', 77)).toEqual(generatePuzzle(8, 'medium', 77));
});
