import { analyzeCage } from './coach/analyze';
import { count, has } from './engine/bits';
import { cellName } from './engine/lines';
import { ALL, solveLogic, startMasks, type Technique } from './engine/logic';
import type { Board, Cell, GridSize, Level, Puzzle } from './engine/types';

/**
 * What supported a digit when it was placed.
 * cage: hard math on its cage. notes: the notes left nothing else. open: neither of those, so it was
 * a guess or reasoning the notes don't show.
 */
export type Grade = 'cage' | 'notes' | 'open';

export interface Move {
  /** Play time in ms. */
  at: number;
  kind: 'place' | 'note' | 'clear' | 'undo' | 'check' | 'tip';
  cells?: Cell[];
  digit?: number;
  grade?: Grade;
  technique?: Technique;
}

/** Checks a stored move, so a damaged log can't break the record. */
export const isMove = (m: Move | null, n: number): m is Move =>
  !!m && typeof m === 'object' && Number.isFinite(m.at) && ['place', 'note', 'clear', 'undo', 'check', 'tip'].includes(m.kind)
  && (m.cells === undefined ? m.kind !== 'place' : Array.isArray(m.cells) && m.cells.length > 0 && m.cells.every((c) => Number.isInteger(c) && c >= 0 && c < n * n))
  && (m.digit === undefined ? m.kind !== 'place' : Number.isInteger(m.digit) && m.digit >= 1 && m.digit <= n);

/** Judges a move from the board alone. It never looks at the solution. */
export function gradeMove(puzzle: Puzzle, board: Board, cell: Cell, digit: number): Grade {
  const values = board.values.with(cell, 0);
  const cage = puzzle.cages.find((c) => c.cells.includes(cell))!;
  const mine = analyzeCage(puzzle, { values, notes: board.notes }, cage.id).cells.find((c) => c.cell === cell)!;
  if (count(mine.hardMask) === 1 && has(mine.hardMask, digit)) return 'cage';
  return mine.odds.length === 1 && mine.odds[0].digit === digit ? 'notes' : 'open';
}

export const techniqueNames: Record<Technique, string> = {
  placed: 'Placed digit', cage: 'Cage combinations', 'hidden-single': 'Only place in a line', claim: 'Cage claims a line',
  pair: 'Pair', triple: 'Triple', 'hidden-pair': 'Hidden pair', 'line-claim': 'Line claims a cage',
  quad: 'Group of four', 'hidden-triple': 'Hidden triple', 'x-wing': 'X-wing', total: 'Row or column total',
  neighbor: 'Neighboring cage', 'line-test': 'Cage options tried in a line', 'cell-test': 'Cell digits tried in a line', swordfish: 'Swordfish',
};
const order = Object.keys(techniqueNames) as Technique[];

export interface GameRecord {
  id: string;
  /** ISO date and time of the finish. */
  finished: string;
  n: GridSize;
  level: Level;
  /** False when recording began part-way through. */
  whole: boolean;
  seconds: number;
  placements: number;
  wrong: number;
  wrongCells: string[];
  byCage: number;
  byNotes: number;
  open: number;
  tips: number;
  checks: number;
  undos: number;
  /** The longest wait before a digit went in, and which cell ended it. */
  longestPause: number;
  pauseCell: string;
  hardestTechnique: string;
  hardestStep: string;
  puzzle: Puzzle;
  log: Move[];
}

/** Sums up a finished game. It reads the solution, so it must only run once the puzzle is solved. */
export function summarize(g: { puzzle: Puzzle; log: Move[]; played: number; partial: boolean }, finished: Date): GameRecord {
  const { puzzle, log } = g;
  const { n } = puzzle;
  const places = log.filter((m) => m.kind === 'place');
  const wrong = places.filter((m) => m.digit !== puzzle.solution[m.cells![0]]);
  const of = (k: Grade) => places.filter((m) => m.grade === k).length;
  const kinds = (k: Move['kind']) => log.filter((m) => m.kind === k).length;
  const waits = places.map((m, i) => ({ ms: m.at - (i ? places[i - 1].at : 0), cell: m.cells![0] }));
  const slow = waits.reduce((a, b) => (b.ms > a.ms ? b : a), { ms: 0, cell: -1 });
  const { steps } = solveLogic(puzzle, startMasks(n, Array(n * n).fill(0)), ALL, true);
  const hardest = steps.reduce((a, b) => (order.indexOf(b.technique) > order.indexOf(a.technique) ? b : a));
  return {
    id: puzzle.id, finished: finished.toISOString(), n, level: puzzle.level, whole: !g.partial,
    seconds: Math.round(g.played / 1000), placements: places.length,
    wrong: wrong.length, wrongCells: wrong.map((m) => `${m.digit} in ${cellName(n, m.cells![0])}`),
    byCage: of('cage'), byNotes: of('notes'), open: of('open'),
    tips: kinds('tip'), checks: kinds('check'), undos: kinds('undo'),
    longestPause: Math.round(slow.ms / 1000), pauseCell: slow.cell < 0 ? '' : cellName(n, slow.cell),
    hardestTechnique: techniqueNames[hardest.technique], hardestStep: hardest.text, puzzle, log,
  };
}

export const clock = (s: number) => {
  const [h, m, x] = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60];
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${String(x).padStart(2, '0')}`;
};

const columns: [string, (r: GameRecord) => string | number][] = [
  ['Finished', (r) => r.finished], ['Size', (r) => `${r.n}x${r.n}`], ['Level', (r) => r.level], ['Seconds', (r) => r.seconds],
  ['Digits placed', (r) => r.placements], ['Wrong digits', (r) => r.wrong], ['Which were wrong', (r) => r.wrongCells.join('; ')],
  ['Proved by cage', (r) => r.byCage], ['Followed from notes', (r) => r.byNotes], ['Not shown by cage or notes', (r) => r.open],
  ['Tips used', (r) => r.tips], ['Checks', (r) => r.checks], ['Undos', (r) => r.undos],
  ['Longest pause (seconds)', (r) => r.longestPause], ['Pause ended at', (r) => r.pauseCell],
  ['Hardest technique', (r) => r.hardestTechnique], ['Hardest step', (r) => r.hardestStep],
  ['Recorded from the start', (r) => (r.whole ? 'yes' : 'no')],
];

/** A spreadsheet of finished games. Text that a spreadsheet would run as a formula gets a leading apostrophe. The byte order mark makes Excel read × and − correctly. */
export function toCsv(records: GameRecord[]): string {
  const quote = (v: string | number) => (typeof v === 'number' ? String(v) : `"${v.replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"', '""')}"`);
  return `\uFEFF${[columns.map(([h]) => quote(h)), ...records.map((r) => columns.map(([, f]) => quote(f(r))))].map((r) => r.join(',')).join('\r\n')}\r\n`;
}

/** The line under "Solved", chosen by what happened in the game. */
export function cheer(r: GameRecord): { title: string; line: string } {
  const board = `${r.n}×${r.n}`;
  if (!r.whole) return { title: 'Every cage is shut!', line: `That ${board} is solved.` };
  if (!r.wrong && !r.tips && !r.open) return { title: 'Airtight!', line: 'No wrong digits, no tips, and every one backed by your cages or notes.' };
  if (!r.wrong && !r.tips) return { title: 'Flawless!', line: 'Not one wrong digit, and no tips.' };
  if (!r.wrong) return { title: 'Clean sweep!', line: `Not one wrong digit, with ${r.tips} tip${r.tips === 1 ? '' : 's'} along the way.` };
  if (r.wrong >= 5) return { title: 'What a comeback!', line: `${r.wrong} wrong turns, and you still untangled it.` };
  return { title: 'Cage match won!', line: `${r.wrong} slip${r.wrong === 1 ? '' : 's'}, found and fixed.` };
}
