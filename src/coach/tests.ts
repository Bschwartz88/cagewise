import { bit, count, digits, fullMask } from '../engine/bits';
import { cellName, lineCells, lineName } from '../engine/lines';
import { cagePlace, joinWords } from '../engine/logic';
import type { Cage, Cell } from '../engine/types';

type Fits = readonly (readonly number[])[];
const braces = (mask: number) => (count(mask) === 1 ? `${digits(mask)[0]}` : `{${digits(mask).join(', ')}}`);
const sum = (ds: readonly number[]) => ds.reduce((x, y) => x + y, 0);
const maskAt = (a: readonly number[], at: readonly number[]) => at.reduce((m, k) => m | bit(a[k]), 0);
const maskAny = (fits: Fits, k: number) => fits.reduce((m, a) => m | bit(a[k]), 0);
const some = (k: number) => (k === 2 ? 'neither' : 'none');
const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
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
  /** The opening on its own: what the line adds up to and what is known in it. */
  start: string;
  text: string;
}

/** Every set of `size` digits from `free` that adds up to `left` and leaves the known cages what they need. */
function setsFor(free: number, size: number, left: number, shares: Share[]): number[] {
  const covers = (rest: number, i: number): boolean => (i === shares.length ? rest === 0 : shares[i].sets.some((m) => (m & ~rest) === 0 && covers(rest & ~m, i + 1)));
  const sets: number[] = [];
  for (let m = free; m; m = (m - 1) & free)
    if (count(m) === size && sum(digits(m)) === left && covers(free & ~m, 0)) sets.push(m);
  return sets.sort((a, b) => Number(digits(a).join('')) - Number(digits(b).join('')));
}
const freeIn = (n: number, values: readonly number[], line: number) => lineCells(n, line).reduce((m, c) => (values[c] ? m & ~bit(values[c]) : m), fullMask(n));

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
  const total = (n * (n + 1)) / 2;
  const taken = sum(placed.map((c) => values[c]));
  const left = total - taken - sum(shares.map((s) => s.share));
  const sets = setsFor(freeIn(n, values, line), cells.length, left, shares);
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
  const start = `${lineName(n, line)} adds up to ${total}.${parts.length ? ` In it, ${joinWords(parts)}.` : ''}`;
  const text = `${start} That leaves ${left} for ${joinWords(cells.map((c) => cellName(n, c)))}${cells.length > 1 ? can : ''}.`;
  return { line, left, cells, sets, shares, start, text };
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

export interface Cases {
  /** The cage that is tried, and where its cells are in the line. */
  lead: number;
  at: number[];
  /** The line's other unknown cells, and what they can be for each set the lead can still take. */
  cells: Cell[];
  works: { m: number; sets: number[] }[];
  text: string;
}

/**
 * Tries every set one cage can take in a line, and follows each through the line's total: the other open
 * cells must be able to make what is left. Null unless a case fails, because otherwise nothing is learned.
 */
export function lineCases(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, lead: number): Cases | null {
  const b = budget(n, cages, options, values, line);
  if (!b || !b.shares.length || b.shares.some((s) => s.cage === lead)) return null;
  const cage = cages[lead];
  const at = cage.cells.flatMap((c, k) => (b.cells.includes(c) ? [k] : []));
  const cells = b.cells.filter((c) => !cage.cells.includes(c));
  if (!at.length || !cells.length) return null;
  const tries = [...new Set(options[lead].map((a) => maskAt(a, at)))].sort((x, y) => Number(digits(x).join('')) - Number(digits(y).join('')));
  if (tries.length < 2 || tries.length > MAX_SETS) return null;
  const free = freeIn(n, values, line);
  const names = joinWords(cells.map((c) => cellName(n, c)));
  const cases = tries.map((m) => {
    const left = b.left - sum(digits(m));
    const rest = free & ~m;
    const sets = setsFor(rest, cells.length, left, b.shares);
    // Digits a known cage is sure to use aren't free for these cells.
    const pool = b.shares.reduce((x, s) => x & ~s.sets.reduce((p, q) => p & q), rest);
    const others = digits(pool);
    const most = sum(others.slice(-cells.length));
    const least = sum(others.slice(0, cells.length));
    const size = words[cells.length] ?? cells.length;
    const raw = setsFor(pool, cells.length, left, []);
    const starved = b.shares.find((s) => raw.every((x) => s.sets.every((y) => (y & ~(rest & ~x)) !== 0)));
    const why = cells.length === 1 && !raw.length ? (left > n ? `which is no digit from 1 to ${n}` : `but ${left} is already used in ${lineName(n, line)}`)
      : left > most ? `but the most ${size} of the other digits can make is ${most}`
      : left < least ? `but the least ${size} of the other digits can make is ${least}`
      : !raw.length ? `but no ${size} of ${joinWords(others)} make that`
      : raw.length <= MAX_SETS && starved ? `but ${joinWords(raw.map(braces), 'or')} would leave ${cagePlace(n, cages[starved.cage])} no way to make its ${starved.share}`
      : 'but the known cages need the digits that would make it';
    const found = sets.length <= MAX_SETS ? `, so ${cells.length === 1 ? 'it is' : 'they are'} ${joinWords(sets.map(braces), 'or')}` : '';
    if (left < 1) return { m, sets, text: `If it takes ${braces(m)}: that uses ${sum(digits(m))} of the ${b.left}, which leaves nothing for ${names}. Impossible.` };
    return { m, sets, text: `If it takes ${braces(m)}: ${b.left} − ${sum(digits(m))} leaves ${left} for ${names}${sets.length ? `${found}.` : `, ${why}. Impossible.`}` };
  });
  const works = cases.filter((x) => x.sets.length);
  if (!works.length || works.length === cases.length) return null;
  const place = cagePlace(n, cage);
  const all = at.length === cage.cells.length;
  const both = [...at.map((k) => cage.cells[k]), ...cells].sort((x, y) => x - y);
  const text = [`${b.start} That leaves ${b.left} for ${joinWords(both.map((c) => cellName(n, c)))}.`,
    `${place.replace(/^t/, 'T')} can take only ${joinWords(tries.map(braces), 'or')} there.`,
    ...cases.map((x) => x.text),
    `So ${place} ${all ? 'is' : 'has'} ${joinWords(works.map((x) => braces(x.m)), 'or')}${all ? '' : ` in ${lineName(n, line)}`}.`].join('\n');
  return { lead, at, cells, works, text };
}

/** What trying `lead` in a line rules out in one cage: the lead itself, or one with cells among the rest. */
export function caseRule(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, index: number, lead: number) {
  const row = lineCells(n, line);
  if (!cages[index].cells.some((c) => row.includes(c) && !values[c]) || !cages[lead].cells.some((c) => row.includes(c) && !values[c])) return null;
  const t = lineCases(n, cages, options, values, line, lead);
  if (!t) return null;
  if (index === lead) return { cells: t.cells, text: t.text, keep: (a: readonly number[]) => t.works.some((x) => x.m === maskAt(a, t.at)) };
  const at = cages[index].cells.flatMap((c, k) => (t.cells.includes(c) ? [k] : []));
  // The rest is only an argument when its sets are few enough to be named.
  if (!at.length || t.works.some((x) => x.sets.length > MAX_SETS)) return null;
  return { cells: t.cells, text: t.text, keep: (a: readonly number[]) => t.works.some((x) => x.sets.some((s) => (maskAt(a, at) & ~s) === 0)) };
}

export interface CellCases {
  /** The cell that is tried, and the line's other unknown cells. */
  lead: Cell;
  cells: Cell[];
  /** What each of these cells, the lead first, could be before the test. */
  masks: number[];
  /** Every way to fill them, the lead first, that makes the line's total. */
  fills: number[][];
  /** Whether the text names every fill, so that other cells may rest on it too. */
  told: boolean;
  text: string;
}

/**
 * Tries every digit one cell can take in a line, and asks whether the other unknown cells can make the rest
 * with the digits they can really hold. Null unless a digit fails. Only for few cells with few digits each.
 */
export function cellCases(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, b: Budget, lead: Cell): CellCases | null {
  if (!b.cells.includes(lead) || b.cells.length < 2 || b.cells.length > MAX_SETS) return null;
  const cells = b.cells.filter((c) => c !== lead);
  const free = freeIn(n, values, line);
  const masks = [lead, ...cells].map((c) => {
    const i = cages.findIndex((x) => x.cells.includes(c));
    return i < 0 ? free : maskAny(options[i], cages[i].cells.indexOf(c)) & free;
  });
  if (count(masks[0]) < 2 || masks.some((m) => !m || count(m) > MAX_SETS)) return null;
  // Every way to give these cells different digits; the total and the known cages come after.
  let ways: number[][] = [[]];
  for (const m of masks) ways = ways.flatMap((w) => digits(m).filter((d) => !w.includes(d)).map((d) => [...w, d]));
  const covers = (rest: number, i: number): boolean => (i === b.shares.length ? rest === 0 : b.shares[i].sets.some((m) => (m & ~rest) === 0 && covers(rest & ~m, i + 1)));
  const sums = ways.filter((w) => sum(w) === b.left);
  const fills = sums.filter((w) => covers(free & ~w.reduce((m, d) => m | bit(d), 0), 0));
  const works = digits(masks[0]).filter((d) => fills.some((w) => w[0] === d));
  if (!works.length || works.length === count(masks[0])) return null;

  const [name, ...rest] = [lead, ...cells].map((c) => cellName(n, c));
  const names = joinWords(rest);
  const one = cells.length === 1;
  let told = true;
  const cases = digits(masks[0]).map((d) => {
    const start = `If ${name} is ${d}: ${b.left} − ${d} leaves ${Math.max(0, b.left - d)} for ${names}`;
    const good = fills.filter((w) => w[0] === d);
    if (good.length) {
      if (good.length > MAX_SETS) { told = false; return `${start}, which works.`; }
      return `${start}, so ${good.length === 1 ? joinWords(rest.map((r, k) => `${r} is ${good[0][k + 1]}`)) : `${one ? 'it is' : 'they are'} ${joinWords(good.map((w) => w.slice(1).join(' and ')), 'or')}`}.`;
    }
    if (b.left - d < 1) return `${start}. Impossible.`;
    if (sums.some((w) => w[0] === d)) return `${start}, but the known cages need the digits that would make it. Impossible.`;
    const without = masks.slice(1).some((m) => m & bit(d)) ? `. Without another ${d}, ` : ', but ';
    const make = [...new Set(ways.filter((w) => w[0] === d).map((w) => sum(w) - d))].sort((x, y) => x - y);
    const they = one ? 'it' : 'they';
    const can = !make.length ? `${they} have no digits left`
      : make.length <= MAX_SETS ? `${they} can ${one ? 'be' : 'make'} only ${joinWords(make, 'or')}`
      : b.left - d < make[0] ? `the least they can make is ${make[0]}`
      : b.left - d > make.at(-1)! ? `the most they can make is ${make.at(-1)}`
      : `no digits they can hold make that`;
    return `${start}${without}${can}. Impossible.`;
  });
  const text = [`${b.start} That leaves ${b.left} for ${joinWords([...b.cells].map((c) => cellName(n, c)))}.`,
    [name, ...rest].map((c, k) => `${c} can only be ${joinWords(digits(masks[k]), 'or')}.`).join(' '),
    ...cases, `So ${name} is ${joinWords(works, 'or')}.`].join('\n');
  return { lead, cells, masks, fills, told, text };
}

/** What trying the digits of `lead` in a line rules out in one cage. It leaves digits alone that were out before the test. */
export function cellRule(n: number, cages: readonly Cage[], options: readonly Fits[], values: readonly number[], line: number, b: Budget, index: number, lead: Cell) {
  const own = cages[index].cells.indexOf(lead);
  if (own < 0 && !b.cells.some((c) => cages[index].cells.includes(c))) return null;
  const t = cellCases(n, cages, options, values, line, b, lead);
  if (!t || (own < 0 && !t.told)) return null;
  const at = [t.lead, ...t.cells].flatMap((c, i) => { const k = cages[index].cells.indexOf(c); return k < 0 || (i > 0 && !t.told) ? [] : [{ i, k }]; });
  return { cells: [t.lead, ...t.cells], text: t.text, about: lead,
    keep: (a: readonly number[]) => at.some(({ i, k }) => (t.masks[i] & bit(a[k])) === 0) || t.fills.some((w) => at.every(({ i, k }) => w[i] === a[k])) };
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

