import { describe, expect, it } from 'vitest';
import { nextStep } from '../src/coach/next';
import { ALL, solveLogic, startMasks, type Technique } from '../src/engine/logic';
import { generatePuzzle } from '../src/generator/generate';
import { boardOf } from './helpers';

// Kept apart from the other tests because it is slow and files run side by side.
describe('expert puzzles', () => {
  it('every elimination the solver makes keeps the right digit, whatever the technique', () => {
    const seen = new Set<Technique>();
    for (const [n, seeds] of [[7, 6], [8, 4], [9, 3]] as const) for (let seed = 1; seed <= seeds; seed++) {
      const p = generatePuzzle(n, 'expert', seed);
      for (const s of solveLogic(p, startMasks(n, Array(n * n).fill(0)), ALL, true).steps) {
        seen.add(s.technique);
        for (const r of s.removed) if (r.mask & (1 << p.solution[r.cell])) throw new Error(`${p.id}: ${s.text}`);
      }
    }
    expect([...seen]).toEqual(expect.arrayContaining(['total', 'line-claim', 'claim', 'neighbor', 'cell-test']));
  }, 60_000);
});

describe('an expert puzzle can be finished with the coach alone', () => {
  it.each([7, 8, 9] as const)('size %i', (n) => {
    const p = generatePuzzle(n, 'expert', 5);
    const b = boardOf(n);
    const full = 2 ** (n + 1) - 2;
    // Follow every useful step: place what it places, and note what it leaves.
    for (let i = 0; i < 1500; i++) {
      const s = nextStep(p, b);
      if (s.kind === 'done') break;
      if (s.kind === 'broken') throw new Error(`stuck after ${i} steps`);
      for (const x of s.removed) {
        expect(x.mask & (1 << p.solution[x.cell])).toBe(0);
        if (!b.values[x.cell]) b.notes[x.cell] = (b.notes[x.cell] || full) & ~x.mask;
      }
      if (s.place) { expect(s.place.digit).toBe(p.solution[s.place.cell]); b.values[s.place.cell] = s.place.digit; }
    }
    expect(b.values).toEqual(p.solution);
  }, 60_000);
});
