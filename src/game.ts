import { bit } from './engine/bits';
import { lineCells, peers } from './engine/lines';
import { satisfies } from './engine/tuples';
import type { Board, Cell, Puzzle } from './engine/types';

export interface Game extends Board {
  puzzle: Puzzle;
  selected: Cell;
  pencil: boolean;
  past: Board[];
  /** Cells Check found wrong; cleared by the next change. */
  wrong: Cell[];
  checked: boolean;
}

export type Action =
  | { type: 'new'; puzzle: Puzzle }
  | { type: 'select'; cell: Cell }
  | { type: 'move'; dr: number; dc: number }
  | { type: 'digit'; digit: number; note?: boolean }
  | { type: 'erase' }
  | { type: 'undo' }
  | { type: 'pencil' }
  | { type: 'check' };

export function newGame(puzzle: Puzzle): Game {
  const blank = () => Array<number>(puzzle.n ** 2).fill(0);
  return { puzzle, values: blank(), notes: blank(), selected: puzzle.cages.find((c) => c.cells.length > 1)?.cells[0] ?? 0, pencil: false, past: [], wrong: [], checked: false };
}

const UNDO_LIMIT = 300;
const change = (g: Game, values: number[], notes: number[]): Game => ({
  ...g, values, notes, wrong: [], checked: false,
  past: [...g.past.slice(-UNDO_LIMIT + 1), { values: g.values, notes: g.notes }],
});

export function reduce(g: Game, a: Action): Game {
  const { n } = g.puzzle;
  const c = g.selected;
  switch (a.type) {
    case 'new':
      return newGame(a.puzzle);
    case 'select':
      return { ...g, selected: a.cell };
    case 'move': {
      const r = (Math.floor(c / n) + a.dr + n) % n;
      const k = ((c % n) + a.dc + n) % n;
      return { ...g, selected: r * n + k };
    }
    case 'digit': {
      if (a.digit < 1 || a.digit > n) return g;
      if (a.note ?? g.pencil) {
        if (g.values[c]) return g;
        return change(g, g.values, g.notes.with(c, g.notes[c] ^ bit(a.digit)));
      }
      if (g.values[c] === a.digit) return change(g, g.values.with(c, 0), g.notes);
      const notes = [...g.notes];
      notes[c] = 0;
      for (const p of peers(n, c)) notes[p] &= ~bit(a.digit);
      return change(g, g.values.with(c, a.digit), notes);
    }
    case 'erase':
      if (g.values[c]) return change(g, g.values.with(c, 0), g.notes);
      return g.notes[c] ? change(g, g.values, g.notes.with(c, 0)) : g;
    case 'undo': {
      const last = g.past.at(-1);
      return last ? { ...g, ...last, past: g.past.slice(0, -1), wrong: [], checked: false } : g;
    }
    case 'pencil':
      return { ...g, pencil: !g.pencil };
    case 'check':
      return { ...g, checked: true, wrong: g.values.flatMap((v, i) => (v && v !== g.puzzle.solution[i] ? [i] : [])) };
  }
}

/** Repeats in a line, and full cages that miss their target. Needs no knowledge of the solution. */
export function conflicts({ puzzle, values }: Game): { cells: Set<Cell>; cages: Set<number> } {
  const cells = new Set<Cell>();
  for (let l = 0; l < 2 * puzzle.n; l++) {
    const line = lineCells(puzzle.n, l);
    for (const c of line) if (values[c] && line.some((o) => o !== c && values[o] === values[c])) cells.add(c);
  }
  const cages = new Set(
    puzzle.cages.filter((c) => c.cells.every((x) => values[x]) && !satisfies(c.cells.map((x) => values[x]), c.op, c.target)).map((c) => c.id),
  );
  return { cells, cages };
}

export const isComplete = (g: Game) => g.values.every((v, i) => v === g.puzzle.solution[i]);

const KEY = 'cagewise.game.v1';
export function save(g: Game) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...g, past: g.past.slice(-50) }));
  } catch {
    // Storage can be full or blocked; the game still plays.
  }
}
export function load(): Game | null {
  try {
    const g = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Game | null;
    if (!g) return null;
    const size = g.puzzle.n ** 2;
    const digitsOk = (xs: number[]) => xs.length === size && xs.every((v) => Number.isInteger(v) && v >= 0 && v <= g.puzzle.n);
    const cells = g.puzzle.cages.flatMap((c) => c.cells);
    if (![7, 8, 9].includes(g.puzzle.n) || !digitsOk(g.values) || !digitsOk(g.puzzle.solution) || g.notes.length !== size || new Set(cells).size !== size) return null;
    return { ...newGame(g.puzzle), ...g, selected: g.selected in g.values ? g.selected : 0 };
  } catch {
    return null;
  }
}
