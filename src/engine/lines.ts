import type { Cage, Cell } from './types';

/** Lines are numbered 0..n-1 for rows and n..2n-1 for columns. */
export const rowOf = (n: number, c: Cell) => Math.floor(c / n);
export const colOf = (n: number, c: Cell) => c % n;
export const linesOf = (n: number, c: Cell): [number, number] => [rowOf(n, c), n + colOf(n, c)];
export const aligned = (n: number, a: Cell, b: Cell) => rowOf(n, a) === rowOf(n, b) || colOf(n, a) === colOf(n, b);
export const lineCells = (n: number, line: number): Cell[] =>
  Array.from({ length: n }, (_, i) => (line < n ? line * n + i : i * n + (line - n)));
export const lineName = (n: number, line: number) => (line < n ? `Row ${line + 1}` : `Column ${line - n + 1}`);
export const cellName = (n: number, c: Cell) => `R${rowOf(n, c) + 1}C${colOf(n, c) + 1}`;
export const cageLabel = (cage: Pick<Cage, 'op' | 'target'>) =>
  cage.op === '=' ? `${cage.target}` : `${cage.target}${cage.op === '-' ? '−' : cage.op}`;

const peerCache = new Map<number, Cell[][]>();
/** Every other cell in the same row or column. */
export function peers(n: number, c: Cell): Cell[] {
  let all = peerCache.get(n);
  if (!all) {
    all = Array.from({ length: n * n }, (_, a) =>
      Array.from({ length: n * n }, (_, b) => b).filter((b) => b !== a && aligned(n, a, b)),
    );
    peerCache.set(n, all);
  }
  return all[c];
}
