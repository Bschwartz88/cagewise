import { gradeMove, isMove, type Move } from './record';
import { bit, fullMask, has } from './engine/bits';
import type { Technique } from './engine/logic';
import { lineCells, peers } from './engine/lines';
import { MAX_CAGE, satisfies } from './engine/tuples';
import { type Board, type Cell, levelOf, type Puzzle } from './engine/types';

export interface Game extends Board {
  puzzle: Puzzle;
  selected: Cell;
  /** Cells picked with Shift besides `selected`. While there are any, digits go in as notes. */
  extra: Cell[];
  pencil: boolean;
  past: Board[];
  /** Cells Check found wrong; cleared by the next change. */
  wrong: Cell[];
  checked: boolean;
  /** What the player did, for the after-game record. */
  log: Move[];
  /** Milliseconds of play; long pauses are capped by the caller. */
  played: number;
  /** True when recording began part-way through the puzzle. */
  partial: boolean;
}

export type Action = { /** Play time since the last action, in ms. */ dt?: number } & (
  | { type: 'new'; puzzle: Puzzle }
  | { type: 'select'; cell: Cell; add?: boolean }
  | { type: 'single' }
  | { type: 'move'; dr: number; dc: number }
  | { type: 'digit'; digit: number; note?: boolean; /** Placing also clears the digit from notes on its lines. */ tidy?: boolean }
  | { type: 'all-notes' }
  | { type: 'wipe'; /** Notes in the selected cage, all notes, or every digit and note. */ what: 'cage' | 'notes' | 'all' }
  | { type: 'erase' }
  | { type: 'undo' }
  | { type: 'pencil' }
  | { type: 'check' }
  | { type: 'tip'; technique: Technique; cell: Cell });

export const picked = (g: Game): Cell[] => [g.selected, ...g.extra];
/** True when a digit would go in as a note. */
export const noting = (g: Game) => g.pencil || g.extra.length > 0;

export function newGame(puzzle: Puzzle): Game {
  const blank = () => Array<number>(puzzle.n ** 2).fill(0);
  return { puzzle, values: blank(), notes: blank(), selected: puzzle.cages.find((c) => c.cells.length > 1)?.cells[0] ?? 0, extra: [], pencil: false, past: [], wrong: [], checked: false, log: [], played: 0, partial: false };
}

const UNDO_LIMIT = 300;
const change = (g: Game, values: number[], notes: number[]): Game => ({
  ...g, values, notes, wrong: [], checked: false,
  past: [...g.past.slice(-UNDO_LIMIT + 1), { values: g.values, notes: g.notes }],
});

export function reduce(g: Game, a: Action): Game {
  if (a.type === 'new') return newGame(a.puzzle);
  const out = step(g, a);
  const played = g.played + (a.dt ?? 0);
  // Every logged move is stamped with the time it happened.
  const log = out.log === g.log ? out.log : [...out.log.slice(0, -1), { ...out.log[out.log.length - 1], at: Math.round(played) }];
  return { ...out, log, played };
}

const note = (g: Game, m: Omit<Move, 'at'>): Game => ({ ...g, log: [...g.log, { at: 0, ...m }] });

function step(g: Game, a: Exclude<Action, { type: 'new' }>): Game {
  const { n } = g.puzzle;
  const c = g.selected;
  const blanks = picked(g).filter((x) => !g.values[x]);
  switch (a.type) {
    case 'select': {
      if (!a.add) return { ...g, selected: a.cell, extra: [] };
      if (a.cell === c) return g.extra.length ? { ...g, selected: g.extra[0], extra: g.extra.slice(1) } : g;
      return { ...g, extra: g.extra.includes(a.cell) ? g.extra.filter((x) => x !== a.cell) : [...g.extra, a.cell] };
    }
    case 'single':
      return { ...g, extra: [] };
    case 'move': {
      const r = (Math.floor(c / n) + a.dr + n) % n;
      const k = ((c % n) + a.dc + n) % n;
      return { ...g, selected: r * n + k, extra: [] };
    }
    case 'digit': {
      if (a.digit < 1 || a.digit > n) return g;
      if (a.note || noting(g)) {
        if (!blanks.length) return g;
        // A group moves together: the digit leaves only when every cell already has it.
        const off = blanks.every((x) => has(g.notes[x], a.digit));
        const notes = [...g.notes];
        for (const x of blanks) notes[x] = off ? notes[x] & ~bit(a.digit) : notes[x] | bit(a.digit);
        return note(change(g, g.values, notes), { kind: 'note', cells: blanks, digit: a.digit });
      }
      if (g.values[c] === a.digit) return note(change(g, g.values.with(c, 0), g.notes), { kind: 'clear', cells: [c] });
      const grade = gradeMove(g.puzzle, g, c, a.digit);
      // The cell's own notes stay under the digit, so removing it brings them back.
      const notes = [...g.notes];
      if (a.tidy) for (const p of peers(n, c)) notes[p] &= ~bit(a.digit);
      return note(change(g, g.values.with(c, a.digit), notes), { kind: 'place', cells: [c], digit: a.digit, grade });
    }
    case 'all-notes': {
      if (!blanks.length) return g;
      const full = fullMask(n);
      const off = blanks.every((x) => g.notes[x] === full);
      const notes = [...g.notes];
      for (const x of blanks) notes[x] = off ? 0 : full;
      return note(change(g, g.values, notes), { kind: 'note', cells: blanks });
    }
    case 'erase': {
      const cells = picked(g).filter((x) => g.values[x] || g.notes[x]);
      if (!cells.length) return g;
      const values = [...g.values];
      const notes = [...g.notes];
      // A digit goes first; a second press clears the notes under it.
      for (const x of cells) { if (values[x]) values[x] = 0; else notes[x] = 0; }
      return note(change(g, values, notes), { kind: 'clear', cells });
    }
    case 'wipe': {
      const cages = g.puzzle.cages.filter((x) => a.what !== 'cage' || picked(g).some((p) => x.cells.includes(p)));
      const cells = cages.flatMap((x) => x.cells).filter((x) => g.notes[x] || (a.what === 'all' && g.values[x]));
      if (!cells.length) return g;
      const gone = new Set(cells);
      return note(change(g, a.what === 'all' ? g.values.map(() => 0) : g.values, g.notes.map((m, x) => (gone.has(x) ? 0 : m))), { kind: 'clear', cells });
    }
    case 'undo': {
      const last = g.past.at(-1);
      return last ? note({ ...g, ...last, past: g.past.slice(0, -1), wrong: [], checked: false }, { kind: 'undo' }) : g;
    }
    case 'pencil':
      return { ...g, pencil: !g.pencil };
    case 'check':
      return note({ ...g, checked: true, wrong: g.values.flatMap((v, i) => (v && v !== g.puzzle.solution[i] ? [i] : [])) }, { kind: 'check' });
    case 'tip':
      return note(g, { kind: 'tip', technique: a.technique, cells: [a.cell] });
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

// Kept per tab: a refresh brings the game back, closing the window ends it.
const KEY = 'cagewise.game.v1';
export function save(g: Game) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ ...g, past: g.past.slice(-50) }));
  } catch {
    // Storage can be full or blocked; the game still plays.
  }
}
const isDigits = (x: unknown, size: number, low: number, high: number): x is number[] =>
  Array.isArray(x) && x.length === size && x.every((v) => Number.isInteger(v) && v >= low && v <= high);
const isBoard = (b: Board, n: number) =>
  isDigits(b.values, n * n, 0, n) && isDigits(b.notes, n * n, 0, fullMask(n)) && b.notes.every((m) => (m & ~fullMask(n)) === 0);

/** Checks a puzzle's shape: every cell in exactly one cage, and cages numbered as the board expects. */
export function isPuzzle(p: Puzzle): boolean {
  if (![7, 8, 9].includes(p.n) || levelOf(p.level) !== p.level || typeof p.id !== 'string' || !isDigits(p.solution, p.n ** 2, 1, p.n)) return false;
  const size = p.n ** 2;
  const cells = p.cages.flatMap((c) => c.cells);
  return cells.length === size && new Set(cells).size === size && cells.every((c) => Number.isInteger(c) && c >= 0 && c < size)
    && p.cages.every((c, i) => c.id === i && c.cells.length >= 1 && c.cells.length <= MAX_CAGE && ['+', '-', '×', '÷', '='].includes(c.op) && Number.isInteger(c.target) && c.target > 0);
}

/**
 * Rebuilds a game from storage, or null when it can't be trusted. Any site on the same web address can
 * write to this storage, so nothing unchecked is passed on.
 */
export function restore(text: string | null): Game | null {
  try {
    const g = JSON.parse(text ?? 'null') as Game | null;
    const level = levelOf(g?.puzzle?.level);
    if (g && level) g.puzzle.level = level;
    if (!g || !isPuzzle(g.puzzle) || !isBoard(g, g.puzzle.n)) return null;
    const { puzzle } = g;
    const { n } = puzzle;
    const isCell = (c: unknown): c is Cell => Number.isInteger(c) && (c as number) >= 0 && (c as number) < n * n;
    const whole = Array.isArray(g.log) && g.log.every((m) => isMove(m, n));
    const past = Array.isArray(g.past) ? g.past : [];
    return {
      ...newGame(puzzle), values: g.values, notes: g.notes,
      past: past.every((b) => b && isBoard(b, n)) ? past.map(({ values, notes }) => ({ values, notes })) : [],
      selected: isCell(g.selected) ? g.selected : 0,
      pencil: g.pencil === true, checked: g.checked === true,
      wrong: Array.isArray(g.wrong) ? g.wrong.filter(isCell) : [],
      log: whole ? g.log : [], partial: whole ? g.partial === true : g.values.some(Boolean),
      played: Number.isFinite(g.played) && g.played >= 0 ? g.played : 0,
    };
  } catch {
    return null;
  }
}
export function load(): Game | null {
  try {
    localStorage.removeItem(KEY); // older versions kept the game here for good
    return restore(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}
