import { count, digits, has } from '../engine/bits';
import { cageLabel, cellName } from '../engine/lines';
import { joinWords } from '../engine/logic';
import { arrangements } from '../engine/tuples';
import type { Cell } from '../engine/types';
import type { Analysis, Bar } from './analyze';

/** Why hard math rules a digit out of an open cell, or null when it doesn't. */
export function whyNot(n: number, a: Analysis, cell: Cell, digit: number): string | null {
  const k = a.cage.cells.indexOf(cell);
  const me = a.cells[k];
  if (!me || me.placed || !me.hardMask || has(me.hardMask, digit)) return null;
  const label = cageLabel(a.cage);
  const name = cellName(n, cell);
  if (!a.allCombos.some((c) => c.includes(digit))) return `No combination that makes ${label} has a ${digit}.`;
  const bar = (c: Cell, d: number) => a.bars.find((b) => b.cell === c && b.digit === d);
  const own = bar(cell, digit);
  if (own) return own.reason;

  const ways = arrangements(n, a.cage).filter((x) => x[k] === digit && x.every((d, i) => !a.cells[i].placed || a.cells[i].placed === d));
  if (!ways.length) {
    const filled = a.cells.some((c) => c.placed);
    return `Nothing that makes ${label}${filled ? ' with the digits already in this cage' : ''} has a ${digit} in ${name}.`;
  }
  // The digit itself is free here, but whatever it needs in the cage's other cells is not.
  const blocks = ways.map((x) => x.flatMap((d, i) => bar(a.cage.cells[i], d) ?? []));
  if (blocks.some((b) => !b.length)) return null;
  const cover: Bar[] = [];
  for (let left = blocks; left.length; ) {
    const tally = new Map<Bar, number>();
    for (const b of left.flat()) tally.set(b, (tally.get(b) ?? 0) + 1);
    const best = [...tally].reduce((x, y) => (y[1] > x[1] ? y : x))[0];
    cover.push(best);
    left = left.filter((b) => !b.includes(best));
  }
  const spot = (b: Bar) => `${b.digit} in ${cellName(n, b.cell)}`;
  if (cover.length === 1) {
    const [b] = cover;
    return `A ${digit} in ${name} needs a ${spot(b)}, but ${cellName(n, b.cell)} can't be ${b.digit}. ${b.reason}`;
  }
  const start = `Every way to put ${digit} in ${name} needs ${joinWords(cover.map((b) => `a ${spot(b)}`), 'or')}, and none of those is possible.`;
  return cover.length > 3 ? start : `${start} ${[...new Set(cover.map((b) => b.reason))].join(' ')}`;
}

export interface Ruled { cell: Cell; digit: number; reason: string }

/** Notes in this cage that hard math rules out, the selected cell's first. */
export function wrongNotes(n: number, a: Analysis, notes: readonly number[], cell: Cell): Ruled[] {
  const cells = [cell, ...a.cage.cells.filter((c) => c !== cell)];
  return cells.flatMap((c) => (count(notes[c]) ? digits(notes[c]) : []).flatMap((digit) => {
    const reason = whyNot(n, a, c, digit);
    return reason ? [{ cell: c, digit, reason }] : [];
  }));
}
