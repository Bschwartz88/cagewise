import { describe, expect, it } from 'vitest';
import { analyzeCage, liveNotes, percent } from '../src/coach/analyze';
import { cellAnswer } from '../src/coach/cell';
import { explain } from '../src/coach/why';
import { whyNot, wrongNotes } from '../src/coach/cannot';
import { nextStep } from '../src/coach/next';
import { generatePuzzle } from '../src/generator/generate';
import { boardOf, gridOf } from './helpers';

const odds = (a: ReturnType<typeof analyzeCage>, d: number) => a.odds.find((o) => o.digit === d)!;
const says = (a: ReturnType<typeof analyzeCage>) =>
  [a.headline, a.detail, ...a.hard, ...a.fromNotes, ...a.leans].join('\n');

describe('hard math', () => {
  it('explains a cage with one combination', () => {
    const a = analyzeCage(gridOf(7, ['+', 12, [1, 1], [1, 2]]), boardOf(7), 0);
    expect(a.verdict).toBe('digits');
    expect(a.hardCombos).toEqual([[5, 7]]);
    expect(says(a)).toContain('In a 7×7 grid, a 2-cell 12+ cage has only one valid combination: {5, 7}.');
  });
  it('a placed digit removes combinations and is named with its line', () => {
    const g = gridOf(9, ['×', 24, [1, 2], [2, 2]]); // {3,8} {4,6}
    const a = analyzeCage(g, boardOf(9, [[7, 2, 6]]), 0);
    expect(a.hardCombos).toEqual([[3, 8]]);
    expect(says(a)).toContain('Blocked by placed digits: 6 anywhere in this cage (Column 2).');
    expect(odds(a, 3).hard).toBe(1);
    expect(odds(a, 4).hard).toBe(0);
  });
  it('odds are the share of remaining arrangements', () => {
    const a = analyzeCage(gridOf(7, ['+', 7, [1, 1], [1, 2]]), boardOf(7), 0); // 16 25 34
    expect(odds(a, 1)).toMatchObject({ hits: 2, hard: 1 / 3 });
    expect(a.verdict).toBe('guess');
    expect(says(a)).toMatch(/3 combinations remain with no clear favorite/);
    expect(a.detail).toMatch(/Try (Row|Column) \d or (Row|Column) \d first/);
  });
  it('finds a cell that is forced', () => {
    const g = gridOf(7, ['+', 12, [1, 1], [1, 2]]);
    const a = analyzeCage(g, boardOf(7, [[5, 1, 5]]), 0);
    expect(a.verdict).toBe('forced');
    expect(a.moves).toEqual([{ cell: 0, digit: 7 }, { cell: 1, digit: 5 }]);
  });
  it("uses another cage's certain digits without any notes", () => {
    const g = gridOf(7, ['+', 6, [1, 1], [1, 2]], ['+', 3, [1, 5], [1, 6]]); // {1,5}{2,4} vs {1,2}
    const a = analyzeCage(g, boardOf(7), 0);
    expect(a.verdict).toBe('broken'); // both combinations need a 1 or a 2
    const h = analyzeCage(gridOf(7, ['+', 7, [1, 1], [1, 2]], ['+', 3, [1, 5], [1, 6]]), boardOf(7), 0);
    expect(h.hardCombos).toEqual([[3, 4]]);
    expect(says(h)).toContain("The 3+ cage at R1C5 must use 1 and 2 in Row 1, so 1 and 2 are out of this cage.");
  });
  it('counts only the open cells once part of the cage is filled', () => {
    const g = gridOf(9, ['+', 15, [1, 1], [1, 2], [1, 3]]);
    const a = analyzeCage(g, boardOf(9, [[1, 1, 9]]), 0); // 6 left: 15 24
    expect(a.hardCombos).toEqual([[1, 5, 9], [2, 4, 9]]);
    expect(a.verdict).toBe('guess');
    expect(odds(a, 9).hard).toBe(0);
    expect(says(a)).toContain('2 of 8 combinations survive hard math.\nThe 15+ cage at R1C1 has 9 in R1C1, so R1C2 and R1C3 must add up to 6.');
  });
  it('reports a finished cage and an impossible one', () => {
    const g = gridOf(7, ['+', 12, [1, 1], [1, 2]]);
    expect(analyzeCage(g, boardOf(7, [[1, 1, 5], [1, 2, 7]]), 0).verdict).toBe('solved');
    expect(analyzeCage(g, boardOf(7, [[1, 1, 3]]), 0).verdict).toBe('broken');
    expect(analyzeCage(g, boardOf(7, [[1, 1, 5], [1, 2, 5]]), 0).verdict).toBe('broken');
  });
});

describe('pencil marks', () => {
  const g = gridOf(9, ['+', 8, [3, 1], [3, 2]], ['+', 12, [3, 5], [4, 5]], ['+', 12, [3, 8], [4, 8]]);
  it("matches the brief's pencil pair example", () => {
    const six = gridOf(9, ['+', 10, [3, 1], [3, 2]], ['+', 12, [3, 5], [4, 5]], ['+', 12, [3, 8], [4, 8]]);
    const a = analyzeCage(six, boardOf(9, [], [[3, 5, [1, 3]], [3, 8, [1, 3]]]), 0); // 19 28 37 46
    expect(a.notesCombos).toEqual([[2, 8], [4, 6]]);
    expect(says(a)).toContain('Pencil pair {1, 3} in R3C5 and R3C8 (Row 3) eliminates 1 and 3 in R3C1 and R3C2.');
    expect(a.hardCombos).toHaveLength(4); // hard math is untouched
  });
  it('marks a forced move from notes as conditional', () => {
    const a = analyzeCage(g, boardOf(9, [], [[3, 1, [2, 3]], [3, 2, [5]]]), 0);
    expect(a.verdict).toBe('forced-notes');
    expect(a.detail).toMatch(/rests on your pencil marks/);
    expect(a.moves).toEqual([{ cell: 18, digit: 3 }, { cell: 19, digit: 5 }]);
  });
  it('adds what the notes settle to a hard move', () => {
    const l = gridOf(9, ['×', 126, [1, 2], [2, 1], [2, 2], [2, 3]], ['+', 3, [2, 7], [2, 8]]);
    const a = analyzeCage(l, boardOf(9, [[2, 2, 6], [5, 2, 1], [5, 3, 1]], [[2, 3, [3]]]), 0); // 1367, row 2 can't hold 1
    expect(a.verdict).toBe('broken'); // 1 has nowhere to go: the coach must say so, not guess
    const b = analyzeCage(gridOf(9, ['×', 126, [1, 2], [2, 1], [2, 2], [2, 3]]), boardOf(9, [[2, 2, 6], [5, 2, 1], [5, 3, 1]], [[2, 3, [3]]]), 0);
    expect(b.verdict).toBe('forced');
    expect(b.headline).toBe('126× cage (4 cells): place 1 in R2C1');
    expect(b.detail).toBe("The 126× cage at R1C2 has 6 in R2C2, so R1C2, R2C1 and R2C3 must multiply to 21.\nThey can only be {1, 3, 7}.\n1 can't go in R1C2: Column 2 already has a 1, at R5C2.\n1 can't go in R2C3: Column 3 already has a 1, at R5C3.\nIf your notes are right, also 7 in R1C2 and 3 in R2C3.");
  });
  it('says when notes leave nothing', () => {
    const a = analyzeCage(g, boardOf(9, [], [[3, 1, [9]]]), 0);
    expect(a.verdict).toBe('notes-clash');
  });
  it('contention lowers the odds but never proves anything', () => {
    const a = analyzeCage(g, boardOf(9, [], [[3, 5, [2, 9]]]), 0); // 17 26 35
    expect(odds(a, 2).hard).toBeCloseTo(1 / 3);
    expect(odds(a, 2).leaning).toBeCloseTo(0.2);
    expect(odds(a, 1).leaning).toBeCloseTo(0.4);
    expect(says(a)).toContain('2 (cage): 33.3% → 20%, contested by R3C5 {2, 9}.');
    expect(a.verdict).toBe('guess');
  });
  it('with no notes anywhere, leaning odds equal hard odds', () => {
    for (const o of analyzeCage(g, boardOf(9), 0).odds) expect(o.leaning).toBeCloseTo(o.hard);
  });
});

describe('verdicts', () => {
  it('calls a clear favourite a lean and says it is not proof', () => {
    const g = gridOf(9, ['+', 23, [1, 1], [1, 2], [1, 3]]); // only 6 8 9
    expect(analyzeCage(g, boardOf(9), 0).verdict).toBe('digits');
    const lean = analyzeCage(gridOf(9, ['×', 72, [1, 1], [1, 2], [1, 3]]), boardOf(9), 0); // 189 249 346
    expect(lean.hardCombos).toEqual([[1, 8, 9], [2, 4, 9], [3, 4, 6]]);
    expect(lean.verdict).toBe('lean');
    expect(lean.headline).toBe('72× cage (3 cells): leans toward 4 and 9');
    expect(says(lean)).toContain('Out of 18 valid arrangements, 4 appears in 12 (66.7%) and 9 appears in 12 (66.7%).');
    expect(says(lean)).toMatch(/placing one now is still a guess/);
  });
});

// The owner's board of 23 Dec 2026: the coach's advice about the bent 28× cage was misread.
describe('the bent 28× cage', () => {
  const g = gridOf(7, ['×', 28, [6, 6], [6, 7], [7, 7]]);
  const b = boardOf(7, [[3, 2, 4], [3, 3, 3], [4, 2, 5], [4, 3, 7], [4, 4, 6], [5, 3, 4], [7, 1, 3], [7, 2, 1]],
    [[7, 7, [2, 4, 7]], [6, 1, [1, 4, 5]], [6, 2, [3, 6]], [6, 3, [2, 5]], [7, 3, [2, 5]]]);
  const a = analyzeCage(g, b, 0);
  const [r6c6, r6c7, r7c7] = g.cages[0].cells;
  it('answers for the selected cell, so each cell reads differently', () => {
    expect(cellAnswer(7, a, r7c7)).toMatchObject({ tag: 'Not settled', headline: 'R7C7 (cell): 2, 4 or 7' });
    expect(cellAnswer(7, a, r6c6).headline).toBe('R6C6 (cell): 1, 2, 4 or 7');
    expect(cellAnswer(7, a, r6c7).headline).toBe('R6C7 (cell): 1, 4 or 7');
    expect(a.headline).toBe('28× cage (3 cells): needs 7');
    expect(a.detail).toBe("Certain for the cage, not a specific cell: where the 7 goes isn't settled yet.");
  });
  it('gives a digit the same odds in both panels', () => {
    const inCell = (c: number, d: number) => a.cells.find((x) => x.cell === c)!.odds.find((o) => o.digit === d)?.p ?? 0;
    expect(a.fits).toHaveLength(5);
    expect(odds(a, 2).hard).toBeCloseTo(0.2);
    expect(odds(a, 2).leaning).toBeCloseTo(inCell(r7c7, 2)); // a 2 here always comes as a pair
    expect(odds(a, 1).leaning).toBeCloseTo(inCell(r6c6, 1) + inCell(r6c7, 1));
  });
  it('shows working that ends in the number on screen', () => {
    for (const c of a.cells) for (const o of c.odds) {
      const w = explain(7, a, o.digit, c.cell);
      expect(w.answer).toBe(percent(o.p));
      expect(w.lines[0].endsWith(w.weighted ? `= ${percent(o.p)}.` : `(${percent(o.p)}).`)).toBe(true);
    }
    for (const o of a.odds) expect(explain(7, a, o.digit).answer).toBe(percent(o.leaning));
    const why = explain(7, a, 2, r7c7);
    expect(why.lines[0]).toContain('Hard math: 1/5 (20%)');
    expect(why.lines.join('\n')).toContain('×1/2 (R7C3 {2, 5})');
  });
});

// The owner's second board: the advice was right, but nothing on screen explained it.
describe('why a digit is not on offer', () => {
  const g = gridOf(7, ['-', 4, [3, 5], [4, 5]], ['×', 56, [3, 3], [4, 3], [4, 4]]);
  const b = boardOf(7, [[1, 6, 6], [1, 7, 7], [2, 7, 4], [3, 6, 2], [3, 7, 5], [4, 6, 3], [7, 6, 5], [7, 7, 2]],
    [[3, 5, [1, 3, 6]], [4, 5, [2, 5, 7]], [3, 3, [4, 7]], [4, 3, [2, 4, 7]], [4, 4, [2, 4, 7]]]);
  const a = analyzeCage(g, b, 0);
  const [r3c5, r4c5] = g.cages[0].cells;
  const two = "The 56× cage at R3C3 can only be {2, 4, 7}. Its 2 can't be in R3C3, because Row 3 already has a 2 at R3C6. So its 2 must be in Row 4, and no other cell there can be 2.";
  it('follows the whole chain', () => {
    expect(whyNot(7, a, r4c5, 2)).toBe(two);
    expect(whyNot(7, a, r3c5, 6)).toBe(`A 6 in R3C5 needs a 2 in R4C5, but R4C5 can't be 2. ${two}`);
    expect(whyNot(7, a, r3c5, 7)).toBe("A 7 in R3C5 needs a 3 in R4C5, but R4C5 can't be 3. Row 4 already has a 3, at R4C6.");
    expect(whyNot(7, a, r3c5, 4)).toBe('No combination that makes 4− has a 4.');
    expect(whyNot(7, a, r3c5, 1)).toBeNull();
  });
  it('lists the notes to cross off, telling a shared reason once', () => {
    for (const from of [r4c5, r3c5]) expect(wrongNotes(7, a, b.notes, from)).toEqual([
      { cell: r4c5, digit: 2, reason: two }, { cell: r3c5, digit: 6, reason: 'Needs 2 in R4C5 (ruled out above).' }]);
  });
});

describe('cell answers', () => {
  const g = gridOf(7, ['+', 12, [1, 1], [1, 2]]);
  const say = (b: ReturnType<typeof boardOf>) => cellAnswer(7, analyzeCage(g, b, 0), 0);
  it('separates proof from notes', () => {
    expect(say(boardOf(7, [[5, 1, 5]]))).toMatchObject({ tone: 'sure', headline: 'R1C1 (cell): 7' });
    expect(say(boardOf(7, [], [[1, 1, [7]]]))).toMatchObject({ tone: 'if', headline: 'R1C1 (cell): 7' });
    expect(say(boardOf(7, [], [[1, 1, [3]]])).tone).toBe('bad');
    expect(say(boardOf(7, [[1, 1, 5]])).headline).toBe('R1C1 (cell): 5');
  });
});

describe('outdated notes', () => {
  it('ignores notes under a placed digit', () => {
    const q = gridOf(7, ['+', 12, [1, 1], [1, 2]]);
    const b = boardOf(7, [[1, 1, 5]], [[1, 1, [1, 2]]]);
    expect(wrongNotes(7, analyzeCage(q, b, 0), b.notes, 0)).toEqual([]);
  });
  it('are ignored by the coach and never become a step', () => {
    const b = boardOf(7, [[1, 5, 5]], [[1, 1, [5, 7]], [3, 5, [1, 5]]]);
    expect(liveNotes(7, b)[0]).toBe(1 << 7);
    expect(liveNotes(7, b)[18]).toBe(1 << 1);
    for (const p of [generatePuzzle(7, 'medium', 41)]) {
      const full = p.solution.map(() => 254); // every note in every cell
      const values = p.solution.map((d, i) => (i < 7 ? d : 0));
      const step = nextStep(p, { values, notes: full });
      expect(step.kind === 'step' && step.technique).not.toBe('placed');
    }
  });
});

describe('on real puzzles', () => {
  const puzzles = ([7, 8, 9] as const).map((n, i) => generatePuzzle(n, 'medium', 40 + i));
  it('hard certainty is always right along a full solve, and the next step always exists', () => {
    for (const p of puzzles) {
      const b = boardOf(p.n);
      for (let guard = 0; b.values.includes(0); guard++) {
        expect(guard).toBeLessThan(2000);
        for (const c of p.cages) {
          const a = analyzeCage(p, b, c.id);
          expect(a.verdict).not.toBe('broken');
          for (const x of a.cells) if (!x.placed) for (let d = 1; d <= p.n; d++) {
            const why = whyNot(p.n, a, x.cell, d);
            // Every digit ruled out has a reason, and the right one is never ruled out.
            if ((why === null) !== ((x.hardMask & (1 << d)) !== 0) || (why && d === p.solution[x.cell])) throw new Error(`${p.id}: ${d} in cell ${x.cell}: ${why}`);
          }
          if (a.verdict === 'forced') for (const m of a.moves) expect(m.digit).toBe(p.solution[m.cell]);
        }
        const step = nextStep(p, b);
        expect(step.kind).toBe('step');
        if (step.kind !== 'step') return;
        for (const r of step.removed) {
          const keep = (b.notes[r.cell] || (1 << (p.n + 1)) - 2) & ~r.mask;
          expect(keep & (1 << p.solution[r.cell])).not.toBe(0);
          b.notes[r.cell] = keep;
        }
        if (step.place) {
          expect(step.place.digit).toBe(p.solution[step.place.cell]);
          b.values[step.place.cell] = step.place.digit;
        }
      }
    }
  }, 30_000);
  it('analyses any cage in under 5 ms once warm', () => {
    const p = puzzles[2];
    const b = boardOf(9, [], [[1, 1, [1, 2]], [1, 2, [1, 2]], [5, 5, [3, 4, 5]]]);
    p.cages.forEach((c) => analyzeCage(p, b, c.id));
    const times = p.cages.map((c) => { const t = performance.now(); analyzeCage(p, b, c.id); return performance.now() - t; }).sort((x, y) => x - y);
    expect(times[times.length >> 1]).toBeLessThan(5);
  });
});
