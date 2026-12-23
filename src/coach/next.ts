import { count, digits, fullMask, only } from '../engine/bits';
import { cageLabel } from '../engine/lines';
import { solveLogic, startMasks, type Technique } from '../engine/logic';
import { liveNotes } from './analyze';
import type { Board, Cage, Cell, Grid } from '../engine/types';

export type Next =
  | { kind: 'step'; technique: Technique; text: string; /** Notes on the board this step rules out. */ crossOff: { cell: Cell; digits: number[] }[]; because: Cell[]; cage?: Cage; removed: { cell: Cell; mask: number }[]; place?: { cell: Cell; digit: number } }
  | { kind: 'done' }
  | { kind: 'broken' };

/**
 * The first proof the player hasn't used yet. It starts from the placed digits only, so a wrong
 * note can't mislead it, and skips anything the notes already show.
 */
export function nextStep(grid: Grid, board: Board): Next {
  if (board.values.every(Boolean)) return { kind: 'done' };
  const { n } = grid;
  const notes = liveNotes(n, board); // notes a placed digit already rules out aren't worth a step
  // Cages with the least freedom come first, which is where a person would look.
  const cages = [...grid.cages].sort((a, b) => a.cells.length - b.cells.length || cageLabel(a).localeCompare(cageLabel(b)));
  const { steps, contradiction } = solveLogic({ n, cages }, startMasks(n, board.values), 3, true);
  if (contradiction) return { kind: 'broken' };
  const masks = startMasks(n, board.values);
  for (const s of steps) {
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
    const crossOff = s.removed
      .map((r) => ({ cell: r.cell, digits: digits(notes[r.cell] & r.mask) }))
      .filter((x) => x.digits.length);
    if (place || fresh) return { kind: 'step', technique: s.technique, text: s.text, crossOff, because: s.because, cage: s.cage, removed: s.removed, place };
  }
  return { kind: 'broken' };
}
