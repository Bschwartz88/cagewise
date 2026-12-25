import { describe, expect, it } from 'vitest';
import { generatePuzzle } from '../src/generator/generate';
import { newGame, reduce, type Action, type Game } from '../src/game';
import { cheer, clock, gradeMove, summarize, toCsv } from '../src/record';
import { boardOf, gridOf } from './helpers';
import type { Puzzle } from '../src/engine/types';

const p = generatePuzzle(7, 'medium', 3);
const play = (g: Game, ...as: Action[]) => as.reduce(reduce, g);

describe('selecting several cells', () => {
  it('notes go to every empty cell, and leave only when all have them', () => {
    const start: Game = { ...newGame(p), values: p.solution.map((d, i) => (i === 2 ? d : 0)) };
    const g = play(start, { type: 'select', cell: 0 }, { type: 'digit', digit: 5, note: true }, { type: 'select', cell: 1, add: true }, { type: 'select', cell: 2, add: true }, { type: 'digit', digit: 5 });
    expect(g.notes.slice(0, 3)).toEqual([32, 32, 0]);
    expect(g.values[0]).toBe(0);
    expect(play(g, { type: 'digit', digit: 5 }).notes.slice(0, 2)).toEqual([0, 0]);
    expect(play(g, { type: 'undo' }).notes.slice(0, 2)).toEqual([32, 0]); // one press, one undo
    expect(play(g, { type: 'select', cell: 9 }).extra).toEqual([]);
  });
  it('fills and empties all notes', () => {
    const g = play(newGame(p), { type: 'select', cell: 0 }, { type: 'all-notes' });
    expect(g.notes[0]).toBe(254);
    expect(play(g, { type: 'all-notes' }).notes[0]).toBe(0);
  });
});

describe('clearing', () => {
  it('removing a digit brings back the notes that were under it', () => {
    const noted = play({ ...newGame(p), selected: 0 }, { type: 'digit', digit: 2, note: true }, { type: 'digit', digit: 6, note: true });
    for (const remove of [{ type: 'erase' }, { type: 'digit', digit: 6 }] as Action[]) {
      const g = play(noted, { type: 'digit', digit: 5 }, { type: 'digit', digit: 6 }, remove);
      expect([g.values[0], g.notes[0]]).toEqual([0, noted.notes[0]]);
    }
  });
  it('clears the selected cells, all notes, or everything, and undo restores it', () => {
    const [one, two] = p.cages.filter((c) => c.cells.length > 1);
    const start: Game = { ...newGame(p), selected: one.cells[0], notes: p.solution.map(() => 6), values: p.solution.map((d, i) => (i === two.cells[0] ? d : 0)) };
    const emptied = (g: Game) => g.notes.flatMap((m, i) => (m ? [] : [i]));
    const cell = play(start, { type: 'wipe', what: 'cell' });
    expect(emptied(cell)).toEqual([one.cells[0]]);
    const several = play({ ...start, extra: [one.cells[1]] }, { type: 'wipe', what: 'cell' });
    expect(emptied(several)).toEqual([one.cells[0], one.cells[1]].sort((x, y) => x - y));
    const notes = play(cell, { type: 'wipe', what: 'notes' });
    expect([notes.notes.some(Boolean), notes.values.some(Boolean)]).toEqual([false, true]);
    const all = play(start, { type: 'wipe', what: 'all' });
    expect([...all.notes, ...all.values].some(Boolean)).toBe(false);
    expect(play(all, { type: 'undo' })).toMatchObject({ notes: start.notes, values: start.values });
  });
});

describe('the record of a game', () => {
  it('sums up a whole game', () => {
    let g = play(newGame(p), { type: 'tip', technique: 'cage', cell: 3 });
    const wrong = (p.solution[0] % 7) + 1;
    g = play(g, { type: 'select', cell: 0 }, { type: 'digit', digit: wrong, dt: 1000 }, { type: 'undo' });
    p.solution.forEach((d, i) => { g = play(g, { type: 'select', cell: i }, { type: 'digit', digit: d, dt: i === 10 ? 60000 : 1000 }); });
    const r = summarize(g, new Date('2026-12-23T12:00:00Z'));
    expect(r).toMatchObject({ wrong: 1, wrongCells: [`${wrong} in R1C1`], placements: 50, undos: 1, tips: 1, seconds: 109, longestPause: 60, pauseCell: 'R2C4', whole: true });
    expect(r.byCage + r.byNotes + r.open).toBe(50);
    expect(r.hardestStep.length).toBeGreaterThan(10);
    expect(cheer(r).line).toBe('1 slip, found and fixed.');
    const rows = toCsv([r]).trim().split('\r\n');
    expect(rows).toHaveLength(2);
    expect(rows[1]).toContain(`"${wrong} in R1C1"`);
  });
  it('grades a move by what supported it', () => {
    const g = { ...gridOf(7, ['+', 12, [1, 1], [1, 2]]), id: '', level: 'medium', solution: [] } as Puzzle;
    expect(gradeMove(g, boardOf(7, [[5, 1, 5]]), 0, 7)).toBe('cage');
    expect(gradeMove(g, boardOf(7, [], [[1, 1, [7]]]), 0, 7)).toBe('notes');
    expect(gradeMove(g, boardOf(7), 0, 7)).toBe('open');
    const row = boardOf(7, [], [3, 4, 5, 6, 7].map((c) => [1, c, [1, 2, 3]]));
    expect(gradeMove(g, row, 0, 7)).toBe('open'); // R1C2 could be the 7 too
    row.notes[1] = 1 << 5;
    expect(gradeMove(g, row, 0, 7)).toBe('notes');
  });
  it('writes times people can read', () => expect([clock(65), clock(3725)]).toEqual(['1:05', '1:02:05']));
});
