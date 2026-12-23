import { digits } from '../engine/bits';
import { cellName } from '../engine/lines';
import type { Cell } from '../engine/types';
import type { Analysis } from './analyze';
import { ruling } from './facts';

/** Why hard math rules a digit out of an open cell, or null when it doesn't. */
export const whyNot = (n: number, a: Analysis, cell: Cell, digit: number): string | null => ruling(n, a.facts, cell, digit)?.text ?? null;

export interface Ruled { cell: Cell; digit: number; reason: string }

/** Notes in this cage that hard math rules out, the selected cell's first, each after the note it depends on. */
export function wrongNotes(n: number, a: Analysis, notes: readonly number[], cell: Cell): Ruled[] {
  const cells = [cell, ...a.cage.cells.filter((c) => c !== cell)];
  const all = cells.flatMap((c) => digits(notes[c]).flatMap((digit) => {
    const why = ruling(n, a.facts, c, digit);
    return why ? [{ cell: c, digit, why }] : [];
  }));
  // The full reason is told once. A note that only fails because of another one points to it.
  const root = (x: (typeof all)[number]) => all.find((y) => !y.why.needs && y.cell === x.why.needs?.cell && y.digit === x.why.needs.digit);
  return [...all.filter((x) => !root(x)), ...all.filter(root)].map((x) => ({
    cell: x.cell, digit: x.digit,
    reason: root(x) ? `Needs ${x.why.needs!.digit} in ${cellName(n, x.why.needs!.cell)} (ruled out above).` : x.why.text,
  }));
}
