import { describe, expect, it } from 'vitest';
import { analyzeCage, percent } from '../src/coach/analyze';
import { whyNot } from '../src/coach/cannot';
import { cageDetail, cellAnswer } from '../src/coach/cell';
import { nextStep } from '../src/coach/next';
import { elimination, hardFacts, lineBudget, story, whyNoCombo } from '../src/coach/facts';
import { explain } from '../src/coach/why';
import { ALL, solveLogic, startMasks, type Technique } from '../src/engine/logic';
import { totals, totalText } from '../src/engine/totals';
import { arrangements, MAX_CAGE } from '../src/engine/tuples';
import type { Op } from '../src/engine/types';
import { newGame, restore } from '../src/game';
import { generatePuzzle } from '../src/generator/generate';
import { readPrefs } from '../src/prefs';
import { summarize, toCsv } from '../src/record';
import { at, boardOf, gridOf } from './helpers';

const p9 = generatePuzzle(9, 'medium', 2);

type A = ReturnType<typeof analyzeCage>;
/** The chance the coach gives a digit in the cage's k-th cell. */
const odds = (a: A, k: number, d: number) => a.cells[k].odds.find((o) => o.digit === d)?.p ?? 0;
type C = [Op, number, ...[number, number][]];

describe('hard math reaches further, by proof only', () => {
  it('a bent cage claims a digit again on a line where it is not placed yet', () => {
    const g = gridOf(7, ['+', 8, [2, 4], [2, 5]], ['+', 5, [1, 1], [2, 1], [2, 2]]);
    const a = analyzeCage(g, boardOf(7, [[1, 1, 2]]), 0); // the 5+ cage must be 2, 1, 2
    expect(a.hardCombos).toEqual([[3, 5]]);
    expect(whyNot(7, a, at(7, 2, 4), 2)).toContain('must be in Row 2');
  });
  it('sees the only place left for a digit in a row', () => {
    const g = gridOf(7, ['+', 10, [1, 1], [2, 1]]);
    const b = boardOf(7, [2, 3, 4, 5, 6, 7].map((c) => [c === 2 ? 3 : c, c, 7] as [number, number, number]).map(([r, c, d]) => [r === 3 && c === 3 ? 2 : r, c, d]));
    const a = analyzeCage(g, b, 0);
    expect(a.verdict).toBe('forced');
    expect(a.moves).toEqual([{ cell: 0, digit: 7 }, { cell: 7, digit: 3 }]);
    expect(whyNot(7, a, 0, 4)).toBe('R1C1 is the only place left for 7 in Row 1.');
    expect(nextStep(g, b)).toMatchObject({ technique: 'hidden-single', place: { cell: 0, digit: 7 } });
  });
  it('follows a claim that rests on another claim, and explains it', () => {
    // 3+ takes 1 and 2 in Row 1, so the bent 6× cage must put its 1 in Row 2.
    const g = gridOf(7, ['+', 5, [2, 5], [2, 6]], ['+', 3, [1, 6], [1, 7]], ['×', 6, [1, 1], [2, 1]]);
    const a = analyzeCage(g, boardOf(7), 0); // 14 or 23
    expect(a.hardCombos).toEqual([[1, 4], [2, 3]]);
    const h = analyzeCage(gridOf(7, ['+', 5, [2, 5], [2, 6]], ['+', 3, [1, 6], [1, 7]], ['×', 5, [1, 1], [2, 1]]), boardOf(7), 0);
    expect(h.hardCombos).toEqual([[2, 3]]);
    const why = whyNot(7, h, at(7, 2, 5), 1)!;
    expect(why).toContain('The 5× cage at R1C1');
    expect(why).toContain("Its 1 can't be in R1C1: The 3+ cage at R1C6 can only be {1, 2}.");
  });
  const row: C[] = [['+', 12, [1, 1], [1, 2], [1, 3]], ['+', 13, [1, 4], [1, 5], [1, 6]], ['+', 8, [1, 7], [2, 7]]];
  it('subtracts a row from its fixed sum', () => {
    const a = analyzeCage(gridOf(7, ...row), boardOf(7), 2);
    expect(a.moves).toContainEqual({ cell: 6, digit: 3 });
    expect(whyNot(7, a, 6, 5)).toBe('Row 1 adds up to 28. In it, the 12+ cage at R1C1 takes 12 and the 13+ cage at R1C4 takes 13. That leaves 3 for R1C7.');
    const s = solveLogic(gridOf(7, ...row), startMasks(7, Array(49).fill(0)), 4, true);
    expect(s.masks[6]).toBe(1 << 3);
  });
  it('divides a row into its fixed product', () => {
    const g = gridOf(7, ['×', 12, [1, 1], [1, 2], [1, 3]], ['×', 210, [1, 4], [1, 5], [1, 6]], ['+', 5, [1, 7], [2, 7]]);
    expect(analyzeCage(g, boardOf(7), 2).moves).toContainEqual({ cell: 6, digit: 2 });
    const t = [...totals(7, g.cages, g.cages.map((c) => arrangements(7, c)), startMasks(7, Array(49).fill(0)))].find((x) => x.kind === 'product')!;
    expect(totalText(7, t, g.cages)).toBe('Every row holds 1 to 7, which multiplied together makes 5,040.\nIn Row 1, the 12× cage at R1C1 takes 12 and the 210× cage at R1C4 takes 210, 2,520 in all, so R1C7 must be 2.');
  });
  // The owner's Expert board: the coach was right and could not say why.
  it('works a column through case by case, as a person would', () => {
    const g = gridOf(7, ['+', 16, [2, 4], [2, 5], [3, 5], [4, 5]], ['-', 3, [6, 5], [7, 5]], ['=', 1, [1, 5]]);
    const b = boardOf(7, [[1, 5, 1], [3, 6, 3], [4, 7, 2], [5, 5, 4], [5, 7, 1], [6, 6, 1], [6, 7, 4], [7, 6, 4], [7, 7, 6]]);
    const proof = ['In Column 5, 1 and 4 are taken (R1C5 and R5C5), so R2C5, R3C5, R4C5, R6C5 and R7C5 share 2, 3, 5, 6 and 7.',
      'The 3− cage at R6C5 can take only {2, 5} or {3, 6} of those.',
      'If it takes {2, 5}: R2C5, R3C5 and R4C5 get {3, 6, 7}. Those already add up to 16, with nothing left for R2C4. Impossible.',
      'If it takes {3, 6}: R2C5, R3C5 and R4C5 get {2, 5, 7}. Those add up to 14, so R2C4 is 2.',
      'So the 3− cage at R6C5 is {3, 6}.'].join('\n');
    expect(whyNot(7, analyzeCage(g, b, 0), at(7, 2, 4), 5)).toBe(proof);
    const a = analyzeCage(g, b, 1);
    expect(a.moves).toEqual([{ cell: at(7, 6, 5), digit: 6 }, { cell: at(7, 7, 5), digit: 3 }]);
    expect(a.detail).toBe(`Column 5 already has 1 and 4, so the 3− cage at R6C5 can only be {2, 5} or {3, 6}.\n${proof}\n6 can't go in R7C5: Row 7 already has a 6, at R7C7.`);
    expect(nextStep(g, b)).toMatchObject({ place: { cell: at(7, 6, 5), digit: 6 }, text: a.detail });
  });
  // The owner's example: a bent 12+ with a 6 below leaves 6 for the two cells on top.
  it('takes a placed digit off a bent cage and carries the rest into the row, at every size', () => {
    const cases = [[7, 28], [8, 36], [9, 45]] as const;
    for (const [n, sum] of cases) {
      const g = gridOf(n, ['+', 12, [1, 1], [1, 2], [2, 1]]);
      const b = boardOf(n, [[2, 1, 6], [1, n, 3]]);
      const a = analyzeCage(g, b, 0);
      expect(a.hard).toContain('The 12+ cage at R1C1 has 6 in R2C1, so R1C1 and R1C2 must add up to 6.');
      expect(lineBudget(g, b.values, 0)).toMatch(new RegExp(`^Row 1 adds up to ${sum}\\. In it, the placed digits take 3 and the 12\\+ cage at R1C1 has 6 left for R1C1 and R1C2\\. That leaves ${sum - 9} for `));
      // Hand count: 1 and 5 go with 2 and 4, so the other cells hold one pair or the other, plus 6 and up.
      const tail = Array.from({ length: n - 6 }, (_, i) => i + 6 + 1).join(', ');
      expect(lineBudget(g, b.values, 0)).toContain(`{1, 5, 6, ${tail}} or {2, 4, 6, ${tail}}.`);
    }
  });
  // The owner's second board: three cages are open in Row 1, and the coach fell back on a sum of two columns.
  it('tries each option of a cage against the row total', () => {
    const g = gridOf(7, ['÷', 3, [1, 1], [1, 2]], ['+', 10, [1, 3], [1, 4], [1, 5]], ['+', 20, [1, 6], [2, 6], [3, 6], [4, 6]], ['+', 16, [1, 7], [2, 7], [3, 7]],
      ['+', 14, [2, 1], [3, 1], [3, 2], [3, 3]], ['=', 6, [2, 2]], ['+', 10, [4, 1], [4, 2], [5, 2]], ['+', 12, [5, 1], [6, 1], [7, 1]], ['÷', 7, [6, 2], [7, 2]]);
    const b = boardOf(7, [[2, 2, 6], [3, 4, 5], [5, 6, 1], [7, 6, 2], [7, 7, 5]]);
    const proof = ['Row 1 adds up to 28. In it, the 10+ cage at R1C3 takes 10. That leaves 18 for R1C1, R1C2, R1C6 and R1C7.',
      'The 3÷ cage at R1C1 can take only {1, 3} or {2, 6} there.',
      'If it takes {1, 3}: 18 − 4 leaves 14 for R1C6 and R1C7, but the most two of the other digits can make is 13. Impossible.',
      'If it takes {2, 6}: 18 − 8 leaves 10 for R1C6 and R1C7, so they are {3, 7}.',
      'So the 3÷ cage at R1C1 is {2, 6}.'].join('\n');
    const a = analyzeCage(g, b, 0);
    expect(a.moves).toEqual([{ cell: 0, digit: 6 }, { cell: 1, digit: 2 }]);
    expect(a.detail).toBe(`The 3÷ cage at R1C1 can only be {1, 3} or {2, 6}.\n${proof}\n6 can't go in R1C2: Column 2 already has a 6, at R2C2.`);
    expect(whyNot(7, a, 0, 1)).toBe(proof);
    expect(lineBudget(g, b.values, 0)).toBe(proof);
    // The rest of the row learns from it too.
    for (const id of [2, 3]) expect(analyzeCage(g, b, id).cells[0].hardMask & ~((1 << 3) | (1 << 7))).toBe(0);
  });
  // The owner's third board: the row total allowed {1, 2} for two cells that can't be 1, so the coach leaned toward a 7 that can't be there.
  it('tries each digit of a cell against what the other cells in its row can be', () => {
    const g = gridOf(7, ['+', 13, [1, 1], [2, 1], [3, 1]], ['+', 16, [1, 2], [1, 3], [1, 4], [1, 5]], ['×', 6, [1, 6], [2, 6]], ['=', 6, [1, 7]], ['=', 4, [2, 2]],
      ['+', 14, [2, 3], [2, 4], [2, 5]], ['×', 6, [2, 7], [3, 7]], ['=', 6, [3, 2]], ['+', 14, [3, 3], [3, 4], [4, 4]], ['+', 8, [3, 5], [3, 6], [4, 5]],
      ['÷', 2, [4, 1], [4, 2]], ['=', 3, [5, 1]], ['×', 30, [5, 5], [5, 6]]);
    const b = boardOf(7, [[1, 7, 6], [2, 2, 4], [3, 2, 6], [5, 1, 3]], [[1, 6, [1, 2, 3]], [2, 6, [2, 3, 6]], [2, 7, [2, 3]], [3, 7, [2, 3]]]);
    const proof = ['Row 2 adds up to 28. In it, the placed digits take 4 and the 14+ cage at R2C3 takes 14. That leaves 10 for R2C1, R2C6 and R2C7.',
      'R2C1 can only be 1, 2, 6 or 7. R2C6 can only be 3 or 6. R2C7 can only be 2 or 3.',
      'If R2C1 is 1: 10 − 1 leaves 9 for R2C6 and R2C7, so R2C6 is 6 and R2C7 is 3.',
      'If R2C1 is 2: 10 − 2 leaves 8 for R2C6 and R2C7. Without another 2, they can make only 9. Impossible.',
      'If R2C1 is 6: 10 − 6 leaves 4 for R2C6 and R2C7. Without another 6, they can make only 5. Impossible.',
      'If R2C1 is 7: 10 − 7 leaves 3 for R2C6 and R2C7, but they can make only 5, 8 or 9. Impossible.',
      'So R2C1 is 1.'].join('\n');
    const a = analyzeCage(g, b, 0);
    expect(whyNot(7, a, at(7, 2, 1), 7)).toBe(proof);
    expect(a.moves).toEqual([{ cell: at(7, 1, 1), digit: 5 }, { cell: at(7, 2, 1), digit: 1 }, { cell: at(7, 3, 1), digit: 7 }]);
    expect(a.detail).toContain(proof);
    expect(lineBudget(g, b.values, 1, at(7, 2, 1))).toBe(proof);
    // The cell's own panel tells it, and then the cage's text only gives the result.
    expect(cellAnswer(7, a, at(7, 2, 1))).toMatchObject({ tone: 'sure', headline: 'R2C1 (cell): 1', proof });
    expect(cageDetail(a, proof)).toContain('\nSo R2C1 is 1, by the proof above.\n');
    // Nor does the cage's text give any proof twice.
    const told = a.detail.split('\n');
    expect(new Set(told).size).toBe(told.length);
    expect(a.detail.split('Row 1 adds up to 28.')).toHaveLength(2);
    // The coach looks a fixed distance, so the other two cells settle once the 1 is on the board.
    b.values[at(7, 2, 1)] = 1;
    expect(analyzeCage(g, b, 2).moves).toContainEqual({ cell: at(7, 2, 6), digit: 6 });
    expect(analyzeCage(g, b, 6).moves).toContainEqual({ cell: at(7, 2, 7), digit: 3 });
  });
  it('tells what every open cage has left, at every size', () => {
    const values = p9.solution.map((d, c) => (c % 3 ? 0 : d));
    p9.cages.forEach((c, i) => {
      if (c.cells.every((x) => values[x])) return;
      expect(story(9, hardFacts(p9, values, i))).toMatch(/\.$/);
    });
    const step = elimination(p9, values, () => true)!;
    for (const r of step.removed) expect(r.mask & (1 << p9.solution[r.cell])).toBe(0);
  });
  it('tries a neighbouring cage and says what it would leave it', () => {
    // The 4− next door is {1, 5}, {2, 6} or {3, 7}. Three of the four ways to make 10 take one digit from each.
    const g = gridOf(7, ['-', 4, [1, 1], [1, 2]], ['+', 10, [1, 3], [1, 4], [1, 5]]);
    const a = analyzeCage(g, boardOf(7), 1);
    expect(a.allCombos).toHaveLength(4);
    expect(a.hardCombos).toEqual([[1, 4, 5]]);
    expect(whyNoCombo(7, a.facts, [1, 2, 7])).toBe('The 4− cage at R1C1 can take only {1, 5}, {2, 6} or {3, 7} in Row 1.\nIf the 10+ cage at R1C3 used {2, 3, 5}, {1, 3, 6} or {1, 2, 7} there, none would be possible. So it can\'t.');
  });
  it.each([7, 8, 9] as const)('gives a true reason for every crossed-out combination on size %i', (n) => {
    {
      const p = generatePuzzle(n, 'medium', 4);
      const b = { values: p.solution.map((d, c) => (c % 4 ? 0 : d)), notes: Array(n * n).fill(0) };
      p.cages.forEach((c) => {
        const a = analyzeCage(p, b, c.id);
        expect(a.facts.fits.some((f) => f.every((d, k) => d === p.solution[c.cells[k]]))).toBe(true);
        const left = new Set(a.hardCombos.map(String));
        for (const s of a.allCombos) expect(whyNoCombo(n, a.facts, s) === null).toBe(left.has(String(s)));
      });
    }
  }, 30_000);
  it('never uses a total on a row it does not know completely', () => {
    const a = analyzeCage(gridOf(7, row[0], row[2]), boardOf(7), 1);
    expect(a.facts.rules).toEqual([]);
  });
  it('still warns of a guess: the coach is not a solver', () => {
    const p = generatePuzzle(9, 'hard', 1);
    expect(p.cages.some((c) => analyzeCage(p, boardOf(9), c.id).verdict === 'guess')).toBe(true);
  });
});

describe('each solver technique on its own', () => {
  const run = (keep: (r: number, c: number) => number[], want: Technique) => {
    const masks = Array.from({ length: 49 }, (_, i) => keep(Math.floor(i / 7) + 1, (i % 7) + 1).reduce((m, d) => m | (1 << d), 0));
    return solveLogic({ n: 7, cages: [] }, masks, ALL, true).steps.find((s) => s.technique === want);
  };
  const all = [1, 2, 3, 4, 5, 6, 7];
  it('X-wing', () => {
    const s = run((r, c) => ((r === 2 || r === 5) && c !== 3 && c !== 6 ? all.filter((d) => d !== 4) : all), 'x-wing')!;
    expect(s.removed.map((x) => x.cell).sort((a, b) => a - b)).toEqual([1, 3, 4, 6, 7].flatMap((r) => [at(7, r, 3), at(7, r, 6)]));
    expect(s.removed.every((x) => x.mask === 16)).toBe(true);
    const t = run((r, c) => ((c === 2 || c === 5) && r !== 3 && r !== 6 ? all.filter((d) => d !== 4) : all), 'x-wing')!;
    expect(t.text).toBe('In Column 2 and Column 5, 4 fits only in Row 3 and Row 6, so no other cell in Row 3 and Row 6 can be 4.');
  });
  it('swordfish', () => {
    const s = run((r, c) => ([1, 4, 6].includes(r) && ![2, 3, 7].includes(c) ? all.filter((d) => d !== 5) : all), 'swordfish')!;
    expect(s.removed.map((x) => x.cell).sort((a, b) => a - b)).toEqual([2, 3, 5, 7].flatMap((r) => [2, 3, 7].map((c) => at(7, r, c))));
    expect(s.removed.every((x) => x.mask === 1 << 5)).toBe(true);
    expect(s.text).toBe('In Row 1, Row 4 and Row 6, 5 fits only in Column 2, Column 3 and Column 7. Those three take one 5 each, so no other cell in Column 2, Column 3 and Column 7 can be 5.');
  });
  it('group of four', () => {
    const s = run((r, c) => (r === 1 && c > 3 ? [4, 5, 6, 7] : all), 'quad')!;
    expect(s.removed.map((x) => x.cell)).toEqual([0, 1, 2]);
  });
  it('hidden triple', () => {
    // On 9 wide, three hidden digits leave six other cells, too many for a group of four.
    const masks = Array.from({ length: 81 }, (_, i) => (i > 2 && i < 9 ? 0b1111110000 : 0b1111111110));
    const s = solveLogic({ n: 9, cages: [] }, masks, 4, true).steps.find((x) => x.technique === 'hidden-triple')!;
    expect(s.removed).toEqual([0, 1, 2].map((cell) => ({ cell, mask: 0b1111110000 })));
  });
});

describe('pencil marks', () => {
  it('two digits that would empty one noted cell cannot both be used', () => {
    const g = gridOf(9, ['+', 9, [1, 1], [1, 2]]); // 18 27 36 45
    const a = analyzeCage(g, boardOf(9, [], [[1, 5, [2, 7]]]), 0);
    expect(a.notesCombos).toEqual([[1, 8], [3, 6], [4, 5]]);
    expect([odds(a, 0, 2), odds(a, 1, 2)]).toEqual([0, 0]);
    expect(a.fromNotes.join()).toContain('R1C5 is noted {2, 7} and must keep a digit');
  });
  it('one noted cell counts once, for the share of its digits left free', () => {
    const a = analyzeCage(gridOf(9, ['+', 9, [1, 1], [1, 2]]), boardOf(9, [], [[1, 5, [2, 7, 8]]]), 0);
    expect(odds(a, 0, 2)).toBeCloseTo((1 / 3) / (2 * (2 / 3 + 1 / 3 + 1 + 1))); // {2, 7} leaves 1 of 3, {1, 8} leaves 2 of 3
    const why = explain(9, a, 2, 0);
    expect(why.lines[0]).toBe(`Hard math: 1/8 (12.5%) → Weighted: 0.333 / 6.000 = ${percent(odds(a, 0, 2))}.`);
    expect(why.lines[1]).toContain('×1/3 (R1C5 {2, 7, 8}) = 0.333.');
  });
  it('a pair with one cell in the cage and one outside clears the other cage cells', () => {
    const g = gridOf(9, ['+', 14, [1, 1], [1, 2], [1, 3]]);
    const a = analyzeCage(g, boardOf(9, [], [[1, 1, [2, 8]], [1, 5, [2, 8]]]), 0);
    for (const x of a.cells.slice(1)) for (const o of x.odds) expect([2, 8]).not.toContain(o.digit);
  });
  it('finds the only noted place for a digit', () => {
    const g = gridOf(7, ['+', 8, [1, 1], [2, 1]]);
    const a = analyzeCage(g, boardOf(7, [], [[1, 2, [1, 2]], [1, 3, [2, 3]], [1, 4, [3, 4]], [1, 5, [4, 5]], [1, 6, [5, 6]], [1, 7, [1, 6]]]), 0);
    expect(a).toMatchObject({ verdict: 'forced-notes', moves: [{ cell: 0, digit: 7 }, { cell: 7, digit: 1 }] });
  });
  it('says when notes contradict each other', () => {
    const g = gridOf(7, ['+', 9, [1, 1], [2, 1]]);
    const a = analyzeCage(g, boardOf(7, [], [[1, 3, [1, 2]], [1, 4, [1, 2]], [1, 5, [1, 2]]]), 0);
    expect(a.verdict).toBe('notes-clash');
    expect(a.detail).toBe("R1C3, R1C4 and R1C5 (Row 1) are noted with only {1, 2}: 3 cells can't share 2 digits.");
  });
});

describe('stored data is checked before use', () => {
  const p = generatePuzzle(7, 'medium', 3);
  const saved = (change: object = {}) => restore(JSON.stringify({ ...newGame(p), ...change }));
  it('takes a good game and refuses a damaged one', () => {
    expect(saved()).toEqual(newGame(p));
    const cages = (f: (c: (typeof p.cages)[number], i: number) => object) => ({ puzzle: { ...p, cages: p.cages.map((c, i) => ({ ...c, ...f(c, i) })) } });
    for (const bad of [
      { puzzle: { ...p, n: 12 } }, { puzzle: { ...p, level: 'x' } }, { values: [1] }, { values: p.solution.map(() => 8) }, { notes: p.solution.map(() => 1) },
      { notes: p.solution.map(() => -2) }, cages((_, i) => ({ id: i + 1 })), cages(() => ({ op: 'eval' })), cages((c, i) => (i ? {} : { cells: [...c.cells.slice(1), 99] })), cages(() => ({ target: '5' })),
    ]) expect(saved(bad)).toBeNull();
    for (const text of [null, '', '5', '[]', '{"puzzle":null}', 'oops']) expect(restore(text)).toBeNull();
  });
  it('opens a game begun on the old Easy level as Medium', () => {
    expect(saved({ puzzle: { ...p, level: 'easy' } })).toEqual(newGame(p));
  });
  it('drops damaged extras but keeps the game', () => {
    expect(saved({ log: [{ kind: 'place' }], past: [{}], selected: 400, wrong: ['x'], played: 'long' })).toMatchObject({ log: [], past: [], selected: 0, wrong: [], played: 0 });
  });
  it('settings fall back to the defaults', () => {
    expect(readPrefs('{"usual":{"n":70,"level":"easy"},"sound":"yes","tidy":true}')).toEqual({ tidy: true, sound: true, coach: true, glossary: true, usual: null });
    expect(readPrefs('{"usual":{"n":8,"level":"easy"}}').usual).toEqual({ n: 8, level: 'medium' }); // Easy is gone
    expect(readPrefs('nope').usual).toBeNull();
    expect(readPrefs('{"usual":{"n":9,"level":"hard"}}').usual).toEqual({ n: 9, level: 'hard' });
  });
  it('a spreadsheet never gets a formula', () => {
    const r = summarize({ puzzle: p, log: [], played: 0, partial: false }, new Date(0));
    for (const text of ['=1+1', '+1', '-1', '@x', '\tx', '\r=1']) expect(toCsv([{ ...r, hardestStep: text }])).toContain(`"'${text}"`);
  });
  it('refuses cages too big to work out', () => {
    expect(() => arrangements(9, { cells: Array.from({ length: MAX_CAGE + 1 }, (_, i) => i), op: '+', target: 30 })).toThrow(RangeError);
    expect(() => solveLogic(gridOf(7, ['+', 12, [1, 1], [1, 2]]), startMasks(7, Array(49).fill(0)), 3)).not.toThrow();
  });
});
