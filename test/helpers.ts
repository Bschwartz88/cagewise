import { maskOf } from '../src/engine/bits';
import { peers } from '../src/engine/lines';
import { arrangements } from '../src/engine/tuples';
import type { Board, Cage, Grid, GridSize, Op } from '../src/engine/types';

/** Counts solutions by brute force, up to `max`. Lives in the tests only; the app never searches. */
export function countSolutions({ n, cages }: Grid, max = 2): number {
  const values: number[] = Array(n * n).fill(0);
  const fits = (cage: Cage) =>
    arrangements(n, cage).filter((a) =>
      a.every((d, k) => peers(n, cage.cells[k]).every((p) => values[p] !== d)));
  const go = (left: Cage[]): number => {
    if (!left.length) return 1;
    const options = left.map((c) => [c, fits(c)] as const);
    const [cage, list] = options.reduce((a, b) => (b[1].length < a[1].length ? b : a));
    let found = 0;
    for (const a of list) {
      cage.cells.forEach((c, k) => (values[c] = a[k]));
      found += go(left.filter((c) => c !== cage));
      cage.cells.forEach((c) => (values[c] = 0));
      if (found >= max) break;
    }
    return found;
  };
  return go(cages);
}

export const at = (n: number, r: number, c: number) => (r - 1) * n + (c - 1);

/** A grid with the given cages and nothing else; cells are [row, column] from 1. */
export function gridOf(n: GridSize, ...cages: [Op, number, ...[number, number][]][]): Grid {
  return {
    n,
    cages: cages.map(([op, target, ...cells], id) => ({ id, op, target, cells: cells.map(([r, c]) => at(n, r, c)) })),
  };
}

export function boardOf(n: number, placed: [number, number, number][] = [], notes: [number, number, number[]][] = []): Board {
  const b: Board = { values: Array(n * n).fill(0), notes: Array(n * n).fill(0) };
  for (const [r, c, d] of placed) b.values[at(n, r, c)] = d;
  for (const [r, c, ds] of notes) b.notes[at(n, r, c)] = maskOf(ds);
  return b;
}
