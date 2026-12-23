import { bit, count, digits, fullMask, only } from '../engine/bits';
import { cageLabel } from '../engine/lines';
import { ALL, solveLogic, startMasks, type Step, type Technique } from '../engine/logic';
import { liveNotes } from './analyze';
import { elimination, placement } from './facts';
import type { Board, Cage, Cell, Grid } from '../engine/types';

export type Next =
  | { kind: 'step'; technique: Technique; text: string; /** Notes on the board this step rules out. */ crossOff: { cell: Cell; digits: number[] }[]; because: Cell[]; cage?: Cage; removed: { cell: Cell; mask: number }[]; place?: { cell: Cell; digit: number } }
  | { kind: 'done' }
  | { kind: 'broken' };

/**
 * The most useful proof the player hasn't used yet: a digit to place if one follows from the board as it
 * stands, else the next deduction. It starts from the placed digits only, so a wrong note can't mislead
 * it, and skips anything the notes already show.
 */
export function nextStep(grid: Grid, board: Board): Next {
  if (board.values.every(Boolean)) return { kind: 'done' };
  const { n } = grid;
  const notes = liveNotes(n, board); // notes a placed digit already rules out aren't worth a step
  // Cages with the least freedom come first, which is where a person would look.
  const cages = [...grid.cages].sort((a, b) => a.cells.length - b.cells.length || cageLabel(a).localeCompare(cageLabel(b)));
  const { steps, contradiction } = solveLogic({ n, cages }, startMasks(n, board.values), ALL, true);
  if (contradiction) return { kind: 'broken' };
  const crossOff = (removed: Step['removed']) => removed
    .map((r) => ({ cell: r.cell, digits: digits(notes[r.cell] & r.mask) }))
    .filter((x) => x.digits.length);

  const now = placement(grid, board.values);
  if (now) {
    const removed = [{ cell: now.cell, mask: fullMask(n) & ~bit(now.digit) }];
    return { kind: 'step', technique: now.technique, text: now.text, crossOff: crossOff(removed), because: now.because, cage: now.cage, removed, place: { cell: now.cell, digit: now.digit } };
  }

  // Nothing to place yet: show the test that narrows a cage the most.
  const cut = elimination(grid, board.values, (removed) => removed.some((r) => !notes[r.cell] || (notes[r.cell] & r.mask) !== 0));
  if (cut) return { kind: 'step', technique: cut.technique, text: cut.text, crossOff: crossOff(cut.removed), because: cut.cage.cells, cage: cut.cage, removed: cut.removed };

  const masks = startMasks(n, board.values);
  // The first look at each cage rests on the board alone, so those steps can be told in any order.
  // Of these the one that leaves the least open teaches the most.
  let tightest: { step: Step; open: number } | null = null;
  let started = false;
  for (const s of steps) {
    if (s.technique === 'cage') started = true;
    else if (started && tightest) break;
    let place: { cell: Cell; digit: number } | undefined;
    for (const r of s.removed) {
      masks[r.cell] &= ~r.mask;
      if (count(masks[r.cell]) === 1 && !board.values[r.cell]) place ??= { cell: r.cell, digit: only(masks[r.cell]) };
    }
    const fresh = s.removed.some((r) => {
      const noted = notes[r.cell];
      // Crossing a placed digit off an empty note is housekeeping, not a step worth showing.
      if (!noted) return s.technique !== 'placed';
      return (noted & r.mask & fullMask(n)) !== 0;
    });
    if (!place && !fresh) continue;
    if (!place && s.technique === 'cage') {
      const open = s.cage!.cells.reduce((x, c) => x + count(masks[c]), 0) / s.cage!.cells.length;
      if (!tightest || open < tightest.open) tightest = { step: s, open };
      continue;
    }
    return { kind: 'step', technique: s.technique, text: s.text, crossOff: crossOff(s.removed), because: s.because, cage: s.cage, removed: s.removed, place };
  }
  if (!tightest) return { kind: 'broken' };
  const s = tightest.step;
  return { kind: 'step', technique: s.technique, text: s.text, crossOff: crossOff(s.removed), because: s.because, cage: s.cage, removed: s.removed };
}
