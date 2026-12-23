import { bit, count, digits, fullMask, has } from '../engine/bits';
import { cageLabel, cellName, colOf, lineCells, lineName, linesOf, peers, rowOf } from '../engine/lines';
import { cagePlace, capital, claimedDigits, joinWords, type Technique } from '../engine/logic';
import { totals, totalText } from '../engine/totals';
import { arrangements, distinctCombos } from '../engine/tuples';
import type { Cage, Cell, Grid } from '../engine/types';

/** A digit an open cell can't hold because of something outside its cage. */
export interface Bar { cell: Cell; digit: number; reason: () => string }

/** Something the cage as a whole must satisfy, such as "one of these cells holds the row's 7". */
export interface Rule { cells: Cell[]; technique: Technique; keep: (a: readonly number[]) => boolean; reason: () => string }

export interface Claimed { cage: Cage; line: number; mask: number; /** What it rules out here that nothing before it did. */ cut: number; at: Cell[] }

/** What hard math says about one cage. Pencil marks and the solution play no part. */
export interface Facts {
  cage: Cage;
  values: readonly number[];
  fits: number[][];
  bars: Bar[];
  rules: Rule[];
  claims: Claimed[];
}

/** "a 7", "an 8". */
const a = (d: number) => `${d === 8 ? 'an' : 'a'} ${d}`;
const braces = (ds: readonly number[]) => `{${ds.join(', ')}}`;
export const unionAt = (fits: readonly (readonly number[])[], k: number) => fits.reduce((m, a) => m | bit(a[k]), 0);

/** Counts only the digits on the board. */
function placedFacts(n: number, values: readonly number[], cage: Cage): Facts {
  const { cells } = cage;
  const bars: Bar[] = [];
  const blocked = cells.map((cell) => {
    if (values[cell]) return ~bit(values[cell]);
    let mask = 0;
    for (const p of peers(n, cell)) {
      const digit = values[p];
      if (!digit || has(mask, digit) || cells.includes(p)) continue;
      mask |= bit(digit);
      bars.push({ cell, digit, reason: () => {
        const shared = linesOf(n, p).find((l) => linesOf(n, cell).includes(l))!;
        return `${lineName(n, shared)} already has ${a(digit)}, at ${cellName(n, p)}.`;
      } });
    }
    return mask;
  });
  return { cage, values, bars, rules: [], claims: [], fits: arrangements(n, cage).filter((a) => a.every((d, k) => !has(blocked[k], d))) };
}

/** Adds the digits other cages are certain to use, judged by what `others` knows about those cages. */
function withClaims(n: number, placed: Facts, claims: { from: Facts; line: number; mask: number }[]): Facts {
  const { cage, values } = placed;
  const open = cage.cells.flatMap((c, k) => (values[c] ? [] : [k]));
  const bars = [...placed.bars];
  const used: Claimed[] = [];
  let fits = placed.fits;
  for (const { from, line, mask } of claims) {
    if (from.cage === cage) continue;
    const at = open.filter((k) => linesOf(n, cage.cells[k]).includes(line));
    if (!at.length) continue;
    // Bars list every reason, also for digits an earlier claim removed, so the shortest one can be told.
    for (const digit of digits(mask)) for (const k of at) bars.push({ cell: cage.cells[k], digit, reason: () => claimReason(n, from, line, digit) });
    const cut = mask & at.reduce((m, k) => m | unionAt(fits, k), 0);
    if (!cut) continue;
    used.push({ cage: from.cage, line, mask, cut, at: at.map((k) => cage.cells[k]) });
    fits = fits.filter((a) => at.every((k) => !has(cut, a[k])));
  }
  return { cage, values, fits, bars, rules: [], claims: used };
}

function claimsOf(n: number, all: Facts[]) {
  return all.flatMap((from) => {
    if (from.cage.cells.every((c) => from.values[c])) return [];
    return claimedDigits(n, from.cage, from.fits).flatMap(({ line, mask }) => {
      // A digit placed on this very line is already barred there. One placed elsewhere in a bent cage isn't.
      const filled = from.cage.cells.reduce((m, c) => (from.values[c] && linesOf(n, c).includes(line) ? m | bit(from.values[c]) : m), 0);
      return mask & ~filled ? [{ from, line, mask: mask & ~filled }] : [];
    });
  }).sort((a, b) => a.from.cage.cells.length - b.from.cage.cells.length);
}

/** Spells out why another cage is certain to use a digit in a line. */
function claimReason(n: number, from: Facts, line: number, d: number): string {
  const { cage, values, fits } = from;
  if (cage.cells.length === 1) return `${cellName(n, cage.cells[0])} is a single-cell cage worth ${d}, which uses up the ${d} in ${lineName(n, line)}.`;
  const place = cagePlace(n, cage);
  const combos = distinctCombos(fits);
  const open = combos.length === 1 ? `${capital(place)} can only be ${braces(combos[0])}.`
    : combos.length <= 3 ? `${capital(place)} can only be ${joinWords(combos.map(braces), 'or')}, so it needs ${a(d)}.`
    : `Every combination left for ${place} has ${a(d)}.`;
  const elsewhere = cage.cells.flatMap((c, k) => {
    if (values[c] || linesOf(n, c).includes(line) || !arrangements(n, cage).some((a) => a[k] === d)) return [];
    const by = peers(n, c).find((p) => values[p] === d);
    if (by !== undefined) {
      const shared = linesOf(n, by).find((l) => linesOf(n, c).includes(l))!;
      return [`Its ${d} can't be in ${cellName(n, c)}, because ${lineName(n, shared)} already has ${a(d)} at ${cellName(n, by)}.`];
    }
    const why = ruling(n, from, c, d);
    return why ? [`Its ${d} can't be in ${cellName(n, c)}: ${why.short ?? why.text}`] : [];
  });
  return [open, ...elsewhere, `So its ${d} must be in ${lineName(n, line)}, and no other cell there can be ${d}.`].join(' ');
}

interface Level { key: string; placed: Facts[]; near: Facts[]; full: (Facts | undefined)[]; claims: ReturnType<typeof claimsOf>; masks: number[] }
const memo = new WeakMap<readonly Cage[], Level>();

function level({ n, cages }: Grid, values: readonly number[]): Level {
  const key = values.join('');
  const hit = memo.get(cages);
  if (hit?.key === key) return hit;
  const own = [...values];
  const placed = cages.map((c) => placedFacts(n, own, c));
  const first = claimsOf(n, placed);
  // A cage left with nothing keeps its claims, so the contradiction shows in the cages it clashes with.
  const near = placed.map((f) => { const x = withClaims(n, f, first); return x.fits.length ? x : f; });
  const masks = own.map((v, c) => (v ? bit(v) : peers(n, c).reduce((m, p) => m & ~bit(own[p]), fullMask(n))));
  // An impossible cage means a mistake somewhere. It says nothing about its cells, so they stay open.
  for (const f of near) if (f.fits.length) f.cage.cells.forEach((c, k) => { masks[c] = unionAt(f.fits, k); });
  const out: Level = { key, placed, near, masks, claims: claimsOf(n, near), full: [] };
  memo.set(cages, out);
  return out;
}

/** What each cell can hold by hard math one step out, before its row and column are looked at as a whole. */
export const hardMasks = (grid: Grid, values: readonly number[]): readonly number[] => level(grid, values).masks;
/** How many arrangements each cage has left, one step out. */
export const waysLeft = (grid: Grid, values: readonly number[]): number[] => level(grid, values).near.map((f) => f.fits.length);

/**
 * Hard math for one cage. It looks a fixed distance: the claims of other cages, the claims behind those,
 * and then the cage's own rows and columns. It must not run until nothing changes. Every puzzle here can be
 * finished by logic, so that would hand over each cell's answer on the first move and never warn of a guess.
 */
export function hardFacts(grid: Grid, values: readonly number[], index: number): Facts {
  const { n, cages } = grid;
  const lv = level(grid, values);
  const done = lv.full[index];
  if (done) return done;
  const facts = withClaims(n, lv.placed[index], lv.claims);
  const { cage } = facts;
  const { cells } = cage;
  const add = (rule: Rule) => {
    const next = facts.fits.filter(rule.keep);
    if (next.length === facts.fits.length) return;
    facts.fits = next;
    facts.rules.push(rule);
  };
  const lines = [...new Set(cells.filter((c) => !values[c]).flatMap((c) => linesOf(n, c)))].sort((a, b) => a - b);
  for (const line of lines) {
    const row = lineCells(n, line);
    for (let d = 1; d <= n && facts.fits.length; d++) {
      if (row.some((c) => values[c] === d)) continue;
      const spots = row.filter((c) => { const k = cells.indexOf(c); return has(k < 0 ? lv.masks[c] : unionAt(facts.fits, k), d); });
      if (!spots.length || !spots.every((c) => cells.includes(c))) continue;
      const at = spots.map((c) => cells.indexOf(c));
      const one = spots.length === 1;
      add({ cells: spots, technique: one ? 'hidden-single' : 'line-claim', keep: (a) => at.some((k) => a[k] === d), reason: () => (one
        ? `${cellName(n, spots[0])} is the only place left for ${d} in ${lineName(n, line)}.`
        : `${lineName(n, line)} has room for ${d} only in ${joinWords(spots.map((c) => cellName(n, c)))}, so this cage must use ${d} there.`) });
    }
  }
  if (facts.fits.length && lines.length) {
    const options = lv.near.map((f, i) => (i === index ? facts.fits : f.fits));
    for (const t of totals(n, cages, options, lv.masks, index)) {
      add({ cells: t.cells, technique: 'total', keep: t.parts.find((p) => p.cage === index)!.keep, reason: () => totalText(n, t) });
      options[index] = facts.fits;
      if (!facts.fits.length) break;
    }
  }
  lv.full[index] = facts;
  return facts;
}

export interface Ruling { text: string; /** The gist, for use inside another cage's reason. */ short?: string; /** The one digit elsewhere in the cage this digit depends on. */ needs?: { cell: Cell; digit: number } }

/** Why hard math rules a digit out of an open cell, or null when it doesn't. */
export function ruling(n: number, f: Facts, cell: Cell, digit: number): Ruling | null {
  const { cage, values, fits } = f;
  const k = cage.cells.indexOf(cell);
  if (k < 0 || values[cell] || !fits.length || fits.some((a) => a[k] === digit)) return null;
  const label = cageLabel(cage);
  const name = cellName(n, cell);
  const all = arrangements(n, cage);
  if (!all.some((a) => a.includes(digit))) return { text: `No combination that makes ${label} has ${a(digit)}.` };
  const bars = new Map<string, Bar>();
  for (const b of f.bars) if (!bars.has(`${b.cell}:${b.digit}`)) bars.set(`${b.cell}:${b.digit}`, b); // digits on the board come first
  const own = bars.get(`${cell}:${digit}`);
  if (own) return { text: own.reason() };

  const ways = all.filter((a) => a[k] === digit && a.every((d, i) => !values[cage.cells[i]] || values[cage.cells[i]] === d));
  if (!ways.length) return { text: `Nothing that makes ${label}${cage.cells.some((c) => values[c]) ? ' with the digits already in this cage' : ''} has ${a(digit)} in ${name}.` };
  // The digit itself is free here, but whatever it needs in the cage's other cells is not.
  const blocks = ways.map((a): (Bar | Rule)[] => [
    ...a.flatMap((d, i) => bars.get(`${cage.cells[i]}:${d}`) ?? []), ...f.rules.filter((r) => !r.keep(a))]);
  const cover: (Bar | Rule)[] = [];
  for (let left = blocks; left.length; ) {
    const tally = new Map<Bar | Rule, number>();
    for (const b of left.flat()) tally.set(b, (tally.get(b) ?? 0) + 1);
    if (!tally.size) return null;
    const best = [...tally].reduce((x, y) => (y[1] > x[1] ? y : x))[0];
    cover.push(best);
    left = left.filter((b) => !b.includes(best));
  }
  const isRule = (b: Bar | Rule): b is Rule => 'keep' in b;
  if (cover.length === 1) {
    const [b] = cover;
    if (isRule(b)) return { text: b.reason() };
    return { needs: { cell: b.cell, digit: b.digit }, text: `A ${digit} in ${name} needs ${a(b.digit)} in ${cellName(n, b.cell)}, but ${cellName(n, b.cell)} can't be ${b.digit}. ${b.reason()}` };
  }
  const start = cover.some(isRule) ? `Nothing that puts ${digit} in ${name} works.`
    : `Every way to put ${digit} in ${name} needs ${joinWords((cover as Bar[]).map((b) => `${a(b.digit)} in ${cellName(n, b.cell)}`), 'or')}, and none of those is possible.`;
  const bars3 = cover.length > 3 ? cover.filter(isRule) : cover;
  return { short: cover.length > 3 ? "the cage's other cells can't hold what would go with it." : start, text: [start, ...new Set(bars3.map((b) => b.reason()))].join(' ') };
}

/** A cell hard math settles, with the reason in one sentence. The easiest one to see comes first. */
export function placement(grid: Grid, values: readonly number[]): { cell: Cell; digit: number; cage: Cage; technique: Technique; text: string; because: Cell[] } | null {
  const { n, cages } = grid;
  const ways = waysLeft(grid, values);
  const order = cages.map((c, i) => [i, c.cells.length, ways[i]]).sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  for (const [i] of order) {
    const f = hardFacts(grid, values, i);
    const { cage } = f;
    if (!f.fits.length) continue;
    for (const [k, cell] of cage.cells.entries()) {
      const mask = unionAt(f.fits, k);
      if (values[cell] || count(mask) !== 1) continue;
      const digit = digits(mask)[0];
      if (cage.cells.length === 1) return { cell, digit, cage, technique: 'cage', text: 'Single-cell cage', because: [cell] };
      const settled = f.rules.find((r) => r.cells.length === 1 && r.cells[0] === cell);
      if (settled) return { cell, digit, cage, technique: settled.technique, text: settled.reason(), because: [cell] };
      const others = digits(arrangements(n, cage).reduce((m, a) => m | bit(a[k]), 0) & ~bit(digit));
      const why = others.length <= 2 ? others.map((d) => ` Not ${d}: ${ruling(n, f, cell, d)!.text}`).join('') : ' See why below.';
      return { cell, digit, cage, technique: f.rules[0]?.technique ?? (f.claims.length ? 'claim' : 'cage'), because: cage.cells,
        text: `Only ${digit} fits ${cellName(n, cell)} in ${cagePlace(n, cage)}.${why}` };
    }
  }
  return null;
}

export const isBent = (n: number, cells: Cell[]) =>
  !cells.every((c) => rowOf(n, c) === rowOf(n, cells[0])) && !cells.every((c) => colOf(n, c) === colOf(n, cells[0]));
