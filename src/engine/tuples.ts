import { aligned, colOf, rowOf } from './lines';
import type { Cage, Cell, Op } from './types';

export function satisfies(ds: readonly number[], op: Op, target: number): boolean {
  const sum = () => ds.reduce((a, b) => a + b, 0);
  const product = () => ds.reduce((a, b) => a * b, 1);
  const max = Math.max(...ds);
  switch (op) {
    case '=':
      return ds.length === 1 && ds[0] === target;
    case '+':
      return sum() === target;
    case '×':
      return product() === target;
    case '-': // the largest digit minus all the others, in any order
      return ds.length > 1 && 2 * max - sum() === target;
    case '÷': // the largest digit divided by all the others, in any order
      return ds.length > 1 && max * max === target * product();
  }
}

/** The largest cage the app takes. The number of ways to fill one grows very fast with its size. */
export const MAX_CAGE = 6;
const CACHE_LIMIT = 5000;
/** Caches forget their oldest entry when full, so imported puzzles can't grow them without end. */
function remember<T>(cache: Map<string, T>, key: string, value: T): T {
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(key, value);
  return value;
}

const comboCache = new Map<string, number[][]>();
/** Digit sets (sorted, repeats allowed) that meet the target, ignoring the cage's shape. */
export function baseCombos(n: number, size: number, op: Op, target: number): number[][] {
  const key = `${n}|${size}|${op}|${target}`;
  const hit = comboCache.get(key);
  if (hit) return hit;
  if (!(size >= 1 && size <= MAX_CAGE)) throw new RangeError(`A cage has 1 to ${MAX_CAGE} cells, not ${size}.`);
  let sets: number[][] = [[]];
  for (let i = 0; i < size; i++) {
    sets = sets.flatMap((s) => {
      const from = s.length ? s[s.length - 1] : 1;
      return Array.from({ length: n - from + 1 }, (_, k) => [...s, from + k]);
    });
  }
  return remember(comboCache, key, sets.filter((s) => satisfies(s, op, target)));
}

function orderings(sorted: number[]): number[][] {
  if (sorted.length <= 1) return [sorted];
  const out: number[][] = [];
  sorted.forEach((d, i) => {
    if (i && sorted[i - 1] === d) return;
    const rest = [...sorted.slice(0, i), ...sorted.slice(i + 1)];
    for (const o of orderings(rest)) out.push([d, ...o]);
  });
  return out;
}

const arrangementCache = new Map<string, number[][]>();
/** Every way to write the cage's digits, in the order of `cage.cells`, with no repeat along a line. */
export function arrangements(n: number, cage: Pick<Cage, 'cells' | 'op' | 'target'>): number[][] {
  const { cells, op, target } = cage;
  if (!cells.length) throw new RangeError('A cage needs at least one cell.');
  const r0 = rowOf(n, cells[0]);
  const c0 = colOf(n, cells[0]);
  const shape = cells.map((c: Cell) => `${rowOf(n, c) - r0},${colOf(n, c) - c0}`).join(';');
  const key = `${n}|${op}|${target}|${shape}`;
  const hit = arrangementCache.get(key);
  if (hit) return hit;
  const clashes: [number, number][] = [];
  for (let i = 0; i < cells.length; i++)
    for (let j = i + 1; j < cells.length; j++) if (aligned(n, cells[i], cells[j])) clashes.push([i, j]);
  const out = baseCombos(n, cells.length, op, target)
    .flatMap(orderings)
    .filter((a) => clashes.every(([i, j]) => a[i] !== a[j]));
  return remember(arrangementCache, key, out);
}

export const comboKey = (ds: readonly number[]) => [...ds].sort((a, b) => a - b).join('');

/** The distinct digit sets behind a list of arrangements, smallest first. */
export function distinctCombos(list: readonly (readonly number[])[]): number[][] {
  const seen = new Map<string, number[]>();
  for (const a of list) {
    const k = comboKey(a);
    if (!seen.has(k)) seen.set(k, [...a].sort((x, y) => x - y));
  }
  return [...seen.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, v]) => v);
}
