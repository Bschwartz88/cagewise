import { bit, count, digits, fullMask } from '../engine/bits';
import { cellName, lineCells, lineName } from '../engine/lines';
import { cagePlace, joinWords } from '../engine/logic';
import type { Cage, Cell } from '../engine/types';

type Fits = readonly (readonly number[])[];
const braces = (mask: number) => (count(mask) === 1 ? `${digits(mask)[0]}` : `{${digits(mask).join(', ')}}`);
const sum = (ds: readonly number[]) => ds.reduce((x, y) => x + y, 0);
const maskAt = (a: readonly number[], at: readonly number[]) => at.reduce((m, k) => m | bit(a[k]), 0);
const some = (k: number) => (k === 2 ? 'neither' : 'none');
/** More cases than this can't be followed, so no test may rest on them. */
const MAX_SETS = 4;

/** What the digits in a cage leave for its open cells: 12+ with a 6 placed leaves 6. Null when nothing is placed or it can't be put as one number. */
export function remainder(n: number, cage: Cage, values: readonly number[]): { left: number; text: string } | null {
  const filled = cage.cells.filter((c) => values[c]);
  const open = cage.cells.filter((c) => !values[c]);
  if (!filled.length || !open.length || (cage.op !== '+' && cage.op !== '×')) return null;
  const left = cage.op === '+' ? cage.target - sum(filled.map((c) => values[c])) : cage.target / filled.reduce((x, c) => x * values[c], 1);
  if (left <= 0 || !Number.isInteger(left)) return null;
  const has = joinWords(filled.map((c) => `${values[c]} in ${cellName(n, c)}`));
  return { left, text: `${cagePlace(n, cage).replace(/^t/, 'T')} has ${has}, so ${joinWords(open.map((c) => cellName(n, c)))} must ${open.length === 1 ? 'be' : cage.op === '+' ? 'add up to' : 'multiply to'} ${left}.` };
}

interface Share { cage: number; at: number[]; share: number; sets: number[] }
export interface Budget {
  line: number;
  left: number;
  /** The cells whose share isn't known, and every set of digits that could fill them. */
  cells: Cell[];
  sets: number[];
  /** Cages that take a known amount here although their digits aren't settled. */
  shares: Share[];
  text: string;
}

/**
 * A row or column holds 1 to n, so it adds up to 28, 36 or 45. Takes off the placed digits and every cage
 * whose share is known, and lists what the other cells can be.
 */
export function budget(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number): Budget | null {
  const row = lineCells(n, line);
  const placed = row.filter((c) => values[c]);
  const shares: Share[] = [];
  cages.forEach((cage, i) => {
    const at = cage.cells.flatMap((c, k) => (!values[c] && row.includes(c) ? [k] : []));
    if (!at.length || !options[i].length) return;
    const share = sum(at.map((k) => options[i][0][k]));
    if (options[i].every((a) => sum(at.map((k) => a[k])) === share)) shares.push({ cage: i, at, share, sets: [...new Set(options[i].map((a) => maskAt(a, at)))] });
  });
  const known = new Set(shares.flatMap((s) => s.at.map((k) => cages[s.cage].cells[k])));
  const cells = row.filter((c) => !values[c] && !known.has(c));
  if (!cells.length || (!placed.length && !shares.length)) return null;
  const free = placed.reduce((m, c) => m & ~bit(values[c]), fullMask(n));
  const total = (n * (n + 1)) / 2;
  const taken = sum(placed.map((c) => values[c]));
  const left = total - taken - sum(shares.map((s) => s.share));
  // The known cages must be able to use up exactly what the other cells leave.
  const covers = (rest: number, i: number): boolean => (i === shares.length ? rest === 0 : shares[i].sets.some((m) => (m & ~rest) === 0 && covers(rest & ~m, i + 1)));
  const sets: number[] = [];
  for (let m = free; m; m = (m - 1) & free)
    if (count(m) === cells.length && sum(digits(m)) === left && covers(free & ~m, 0)) sets.push(m);
  sets.sort((a, b) => Number(digits(a).join('')) - Number(digits(b).join('')));
  const parts = [...(placed.length ? [`the placed digits take ${taken}`] : []), ...shares.map((s) => {
    const cage = cages[s.cage];
    const open = cage.cells.filter((c) => !values[c]);
    const here = joinWords(s.at.map((k) => cellName(n, cage.cells[k])));
    if (cage.cells.length === 1) return `${here} is ${s.share}`;
    const whole = open.length === s.at.length && cage.op === '+';
    return whole ? (open.length < cage.cells.length ? `${cagePlace(n, cage)} has ${s.share} left for ${here}` : `${cagePlace(n, cage)} takes ${s.share}`)
      : `${cagePlace(n, cage)} always puts ${s.share} in ${here}`;
  })];
  const can = !sets.length ? '' : sets.length === 1 ? `: ${braces(sets[0])}` : sets.length <= MAX_SETS ? `: ${joinWords(sets.map(braces), 'or')}` : '';
  const text = `${lineName(n, line)} adds up to ${total}.${parts.length ? ` In it, ${joinWords(parts)}.` : ''} That leaves ${left} for ${joinWords(cells.map((c) => cellName(n, c)))}${cells.length > 1 ? can : ''}.`;
  return { line, left, cells, sets, shares, text };
}

/** What a line's budget rules out in one cage. Only budgets with few sets count, because those can be told. */
export function budgetRule(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, index: number) {
  const b = budget(n, cages, options, values, line);
  // Without a cage of known share it only says which digits are missing, which is no news.
  if (!b || !b.shares.length || !b.sets.length || b.sets.length > MAX_SETS) return null;
  const { cells } = cages[index];
  const at = cells.flatMap((c, k) => (b.cells.includes(c) ? [k] : []));
  const own = b.shares.find((s) => s.cage === index);
  if (!at.length && !own) return null;
  const keep = (a: readonly number[]) => (own ? b.sets.some((s) => (s & maskAt(a, own.at)) === 0) : b.sets.some((s) => (maskAt(a, at) & ~s) === 0));
  return { cells: b.cells, keep, text: b.text };
}

/**
 * Tries this cage's digits in a line against a neighbouring cage with few options there. If the neighbour is
 * {1, 5} or {2, 4}, a cage that uses 1 and 2 in that line leaves it nothing.
 */
export function neighborRule(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, index: number, other: number) {
  const row = lineCells(n, line);
  const places = (i: number) => cages[i].cells.flatMap((c, k) => (!values[c] && row.includes(c) ? [k] : []));
  const [mine, theirs] = [places(index), places(other)];
  if (mine.length < 2 || !theirs.length) return null;
  const sets = [...new Set(options[other].map((a) => maskAt(a, theirs)))].sort((a, b) => a - b);
  if (sets.length < 2 || sets.length > MAX_SETS) return null;
  const clash = (m: number) => sets.every((s) => (s & m) !== 0);
  const bad = [...new Set(options[index].map((a) => maskAt(a, mine)))].filter(clash);
  if (!bad.length) return null;
  // Name only the digits that do the damage.
  const least = [...new Set(bad.map((m) => digits(m).reduce((x, d) => (clash(x & ~bit(d)) ? x & ~bit(d) : x), m)))].sort((a, b) => a - b);
  if (least.length > MAX_SETS) return null;
  const text = `${cagePlace(n, cages[other]).replace(/^t/, 'T')} can take only ${joinWords(sets.map(braces), 'or')} in ${lineName(n, line)}.\n`
    + `If ${cagePlace(n, cages[index])} used ${joinWords(least.map(braces), 'or')} there, ${some(sets.length)} would be possible. So it can't.`;
  return { cells: theirs.map((k) => cages[other].cells[k]), keep: (a: readonly number[]) => !clash(maskAt(a, mine)), text };
}

