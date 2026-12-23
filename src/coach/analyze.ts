import { bit, count, digits, has } from '../engine/bits';
import { aligned, cageLabel, cellName, lineCells, lineName, linesOf, peers } from '../engine/lines';
import { cagePlace, capital, joinWords, nakedSubsets } from '../engine/logic';
import { arrangements, distinctCombos } from '../engine/tuples';
import type { Board, Cage, Cell, Grid } from '../engine/types';
import { type Facts, hardFacts, hardMasks, isBent, unionAt, waysLeft } from './facts';

export type Verdict =
  | 'solved' // filled in and correct for this cage
  | 'broken' // no combination fits what is on the board
  | 'forced' // a cell has one possible digit
  | 'digits' // certain digits, order open
  | 'forced-notes' | 'digits-notes' // the same, if the notes are right
  | 'notes-clash' // the notes can't all be right
  | 'lean' // a clear favourite, not proof
  | 'guess';

export interface DigitOdds {
  digit: number;
  /** Arrangements that fit hard math and use the digit in an open cell. */
  hits: number;
  hard: number;
  /** The same count among the arrangements the notes allow. */
  liveHits: number;
  /** The share once pencil marks are counted. */
  leaning: number;
}

export interface CellOdds {
  cell: Cell;
  placed: number;
  hardMask: number;
  /** Digits still possible with the notes, most likely first. */
  odds: { digit: number; p: number }[];
}

/** One way to fill the cage that hard math allows, in the order of `cage.cells`. */
export interface Fit {
  digits: number[];
  /** False when the notes rule it out. */
  live: boolean;
  /** 1, or less when other cells' notes compete for its digits. 0 when ruled out. */
  weight: number;
}

/** A noted cell outside the cage that shares a line with some of its open cells (`at`, as places in the cage). */
export interface Rival { cell: Cell; mask: number; at: number[] }

/** The rival's noted digits that an arrangement would use up. The rival keeps the rest, and needs at least one. */
export const taken = (r: Rival, a: readonly number[]) => r.at.reduce((m, k) => m | bit(a[k]), 0) & r.mask;

export interface Analysis {
  cage: Cage;
  verdict: Verdict;
  headline: string;
  detail: string;
  /** What hard math found, with the reasons behind it. */
  facts: Facts;
  /** Every combination the target and shape allow on an empty board. */
  allCombos: number[][];
  hardCombos: number[][];
  notesCombos: number[][];
  /** Every arrangement hard math allows. Both odds panels are counted from this one list. */
  fits: Fit[];
  rivals: Rival[];
  /** Set when notes contradict each other, whatever this cage holds. */
  clash: string | null;
  odds: DigitOdds[];
  cells: CellOdds[];
  moves: { cell: Cell; digit: number }[];
  hard: string[];
  fromNotes: string[];
  leans: string[];
  usesNotes: boolean;
}

/** A digit needs this share, and this gap over the rest, before the coach calls it a lean. */
const LEAN_SHARE = 0.65;
const LEAN_GAP = 0.15;

export const braces = (ds: readonly number[]) => `{${ds.join(', ')}}`;
export const percent = (p: number) => {
  const x = Math.round(p * 1000) / 10;
  return `${Number.isInteger(x) ? x : x.toFixed(1)}%`;
};
const plural = (k: number, word: string) => `${k} ${word}${k === 1 ? '' : 's'}`;

/** Notes less the digits already placed on the same lines, so an outdated note can't mislead the coach. */
export const liveNotes = (n: number, { values, notes }: Board): number[] =>
  notes.map((m, c) => (m && !values[c] ? peers(n, c).reduce((x, p) => (values[p] ? x & ~bit(values[p]) : x), m) : 0));

/** The hard-math bullets: one line for the count, one for placed digits, one for each cage or line that helps. */
function hardLines(n: number, f: Facts, allCombos: number[][], hardCombos: number[][]): string[] {
  const { cage, values } = f;
  const { cells } = cage;
  const label = cageLabel(cage);
  const names = (cs: Cell[]) => joinWords(cs.map((c) => cellName(n, c)));
  const open = cells.filter((c) => !values[c]);
  const out: string[] = [];
  const [all, left] = [allCombos.length, hardCombos.length];
  if (all === 1) out.push(`In a ${n}×${n} grid, a ${cells.length}-cell ${label} cage has only one valid combination: ${braces(allCombos[0])}.`);
  else if (left === 1) out.push(`1 of ${all} combinations survives hard math: ${braces(hardCombos[0])}.`);
  else out.push(left === all ? `All ${all} combinations survive hard math.` : `${left} of ${all} combinations survive hard math.`);
  if (cells.length > 2 && isBent(n, cells) && allCombos.some((s) => new Set(s).size < s.length)) out.push('The cage bends, so a digit may repeat in cells that share no row or column.');

  const inside = cells.filter((c) => values[c]).map((c) => values[c]);
  if (inside.length && open.length) out.push(`Already in this cage: ${joinWords(inside)}.`);
  const base = arrangements(n, cage);
  const blocked: string[] = [];
  for (let d = 1; d <= n; d++) {
    const at = open.filter((c) => base.some((a) => a[cells.indexOf(c)] === d));
    const by = at.map((c) => peers(n, c).find((p) => values[p] === d && !cells.includes(p)));
    const hit = at.filter((_, i) => by[i] !== undefined);
    if (!hit.length) continue;
    const lines = [...new Set(hit.map((c) => linesOf(n, by[at.indexOf(c)]!).find((l) => linesOf(n, c).includes(l))!))];
    blocked.push(`${d} ${hit.length === at.length ? 'anywhere in this cage' : `in ${names(hit)}`} (${lines.map((l) => lineName(n, l)).join(', ')})`);
  }
  if (blocked.length) out.push(`Blocked by placed digits: ${blocked.join('; ')}.`);
  for (const c of f.claims) {
    const ds = joinWords(digits(c.cut));
    const many = count(c.cut) > 1;
    const result = c.at.length === open.length ? `${ds} ${many ? 'are' : 'is'} out of this cage` : `${ds} can't go in ${names(c.at)}`;
    out.push(c.cage.cells.length === 1 ? `${cellName(n, c.cage.cells[0])} is a single-cell cage worth ${ds}, so ${result}.`
      : `${capital(cagePlace(n, c.cage))} must use ${joinWords(digits(c.mask))} in ${lineName(n, c.line)}, so ${result}.`);
  }
  return [...out, ...f.rules.map((r) => r.reason())];
}

/** Two cells noted {4}, or three noted {1, 2} between them, can't all be right. Finds the smallest such group. */
function overfull(cells: (readonly [Cell, number])[]): { cells: Cell[]; mask: number } | null {
  for (let size = 2; size <= 4; size++) {
    const usable = cells.filter(([, m]) => m && count(m) < size);
    const pick = (from: number, chosen: Cell[], mask: number): { cells: Cell[]; mask: number } | null => {
      if (count(mask) >= size) return null;
      if (chosen.length === size) return { cells: chosen, mask };
      for (let i = from; i < usable.length; i++) {
        const found = pick(i + 1, [...chosen, usable[i][0]], mask | usable[i][1]);
        if (found) return found;
      }
      return null;
    };
    const found = pick(0, [], 0);
    if (found) return found;
  }
  return null;
}

export function analyzeCage(grid: Grid, board: Board, cageId: number): Analysis {
  const { n, cages } = grid;
  const { values } = board;
  const notes = liveNotes(n, board);
  const index = cages.findIndex((c) => c.id === cageId);
  const cage = cages[index];
  const { cells } = cage;
  const open = cells.flatMap((c, k) => (values[c] ? [] : [k]));
  const label = cageLabel(cage);
  const names = (cs: Cell[]) => joinWords(cs.map((c) => cellName(n, c)));

  // Layers 1 and 2: the target and shape, digits on the board, and what other cages and lines prove.
  const base = arrangements(n, cage);
  const allCombos = distinctCombos(base);
  const facts = hardFacts(grid, values, index);
  const hardFits = facts.fits;
  const hardCombos = distinctCombos(hardFits);
  const hard = hardLines(n, facts, allCombos, hardCombos);

  // Layer 3: pencil marks. Everything here is only as good as the notes.
  const fromNotes: string[] = [];
  let clash: string | null = null;
  let noteFits = hardFits;
  const narrow = (keep: (a: number[]) => boolean) => {
    const next = noteFits.filter(keep);
    const changed = next.length < noteFits.length;
    noteFits = next;
    return changed;
  };
  const limits = open.flatMap((k) => {
    const own = notes[cells[k]];
    return own && narrow((a) => has(own, a[k])) ? [`${cellName(n, cells[k])} ${braces(digits(own))}`] : [];
  });
  if (limits.length) fromNotes.push(`Notes limit ${limits.join(', ')}.`);
  const lines = [...new Set(open.flatMap((k) => linesOf(n, cells[k])))].sort((a, b) => a - b);
  for (const line of lines) {
    const at = open.filter((k) => linesOf(n, cells[k]).includes(line));
    // The whole line counts, this cage's own noted cells too.
    const noted = lineCells(n, line).filter((c) => !values[c] && notes[c]).map((c) => [c, notes[c]] as const);
    const over = overfull(noted);
    if (over) clash ??= `${names(over.cells)} (${lineName(n, line)}) are noted with only ${braces(digits(over.mask))}: ${over.cells.length} cells can't share ${plural(count(over.mask), 'digit')}.`;
    let spoken = 0;
    for (let size = 1; size <= 4; size++) {
      for (const s of nakedSubsets(noted, size)) {
        if ((s.mask & ~spoken) === 0) continue;
        spoken |= s.mask;
        const hit = at.filter((k) => !s.cells.includes(cells[k]));
        const useful = digits(s.mask).filter((d) => hit.some((k) => noteFits.some((a) => a[k] === d)));
        if (!useful.length) continue;
        narrow((a) => hit.every((k) => !has(s.mask, a[k])));
        const left = distinctCombos(noteFits);
        const group = size === 1 ? `Pencil single ${braces(digits(s.mask))}` : `Pencil ${['pair', 'triple', 'group of four'][size - 2]} ${braces(digits(s.mask))}`;
        fromNotes.push(`${group} in ${names(s.cells)} (${lineName(n, line)}) eliminates ${joinWords(useful)} in ${names(hit.map((k) => cells[k]))}${left.length === 1 ? ` → only ${braces(left[0])} left` : ''}.`);
      }
    }
  }
  // A digit that the notes leave no other place for on a line belongs here.
  const masks = hardMasks(grid, values);
  for (const line of lines) {
    const row = lineCells(n, line);
    for (let d = 1; d <= n && noteFits.length; d++) {
      if (row.some((c) => values[c] === d)) continue;
      const spots = row.filter((c) => {
        const k = cells.indexOf(c);
        return k < 0 ? has(masks[c], d) && (!notes[c] || has(notes[c], d)) : noteFits.some((a) => a[k] === d);
      });
      if (!spots.length) { clash ??= `By your notes, ${d} has no place left in ${lineName(n, line)}.`; continue; }
      if (!spots.every((c) => cells.includes(c))) continue;
      const at = spots.map((c) => cells.indexOf(c));
      if (narrow((a) => at.some((k) => a[k] === d))) fromNotes.push(`By your notes, ${d} fits only in ${names(spots)} in ${lineName(n, line)}.`);
    }
  }
  // Each noted cell on these lines must keep a digit of its own.
  const rivals: Rival[] = [...new Set(open.flatMap((k) => peers(n, cells[k])))].filter((p) => !cells.includes(p) && !values[p] && notes[p])
    .map((p) => ({ cell: p, mask: notes[p], at: open.filter((k) => aligned(n, p, cells[k])) }));
  for (const r of rivals)
    if (narrow((a) => taken(r, a) !== r.mask)) fromNotes.push(`${cellName(n, r.cell)} is noted ${braces(digits(r.mask))} and must keep a digit, so this cage can't use ${count(r.mask) === 1 ? digits(r.mask)[0] : `all of ${joinWords(digits(r.mask))}`} on its lines.`);
  const notesCombos = distinctCombos(noteFits);

  // Layer 4: contention. A noted cell holds each of its digits with equal chance, so an arrangement
  // counts for the share of that cell's digits it leaves free.
  const weightOf = (a: number[]) => rivals.reduce((w, r) => w * (1 - count(taken(r, a)) / count(r.mask)), 1);
  const weighed = noteFits.map((a) => ({ a, w: weightOf(a) }));
  const total = weighed.reduce((x, y) => x + y.w, 0);
  const uses = (a: number[], d: number) => open.some((k) => a[k] === d);
  const odds: DigitOdds[] = Array.from({ length: n }, (_, i) => {
    const digit = i + 1;
    const hits = hardFits.filter((a) => uses(a, digit)).length;
    const share = weighed.reduce((x, { a, w }) => (uses(a, digit) ? x + w : x), 0);
    return { digit, hits, liveHits: noteFits.filter((a) => uses(a, digit)).length, hard: hardFits.length ? hits / hardFits.length : 0, leaning: total ? share / total : 0 };
  });
  const weights = new Map(weighed.map((x) => [x.a, x.w]));
  const fitList: Fit[] = hardFits.map((a) => ({ digits: a, live: weights.has(a), weight: weights.get(a) ?? 0 }));
  const cellOdds: CellOdds[] = cells.map((cell, k) => ({
    cell,
    placed: values[cell],
    hardMask: unionAt(hardFits, k),
    odds: total ? digits(unionAt(noteFits, k))
      .map((digit) => ({ digit, p: weighed.reduce((s, x) => (x.a[k] === digit ? s + x.w : s), 0) / total }))
      .sort((x, y) => y.p - x.p) : [],
  }));

  const usesNotes = noteFits.length < hardFits.length || odds.some((o) => Math.abs(o.leaning - o.hard) > 0.0005);
  const leans: string[] = [];
  for (const o of odds) {
    const against = rivals.filter((r) => has(r.mask, o.digit) && r.at.some((k) => noteFits.some((a) => a[k] === o.digit)));
    const was = noteFits.length ? o.liveHits / noteFits.length : 0;
    if (!against.length || Math.abs(was - o.leaning) < 0.0005) continue;
    const top = against.reduce((a, b) => (count(b.mask) < count(a.mask) ? b : a));
    const rest = against.length - 1;
    leans.push(`${o.digit} (cage): ${percent(was)} → ${percent(o.leaning)}, contested by ${cellName(n, top.cell)} ${braces(digits(top.mask))}${rest ? ` and ${plural(rest, 'other cell')}` : ''}${o.leaning > was ? '. It rises because the other digits are contested more' : ''}.`);
  }

  const out = { cage, facts, allCombos, hardCombos, notesCombos, fits: fitList, rivals, clash, odds, cells: cellOdds, hard, fromNotes, leans, usesNotes };
  const say = (verdict: Verdict, headline: string, detail: string, moves: Analysis['moves'] = []): Analysis =>
    ({ ...out, verdict, headline: `${label} cage (${plural(cells.length, 'cell')}): ${headline}`, detail, moves });

  // Verdict, strongest first.
  if (!hardFits.length) {
    const alone = base.some((a) => a.every((d, k) => !values[cells[k]] || values[cells[k]] === d));
    return say('broken', 'no combination fits', !open.length || !alone
      ? `The digits in this cage can't make ${label}. At least one of them is wrong.`
      : 'A digit placed here or on one of its rows and columns must be wrong.');
  }
  if (!open.length) return say('solved', 'complete', `${braces(hardCombos[0])} makes ${label}. Check compares it with the solution.`);

  const forcedIn = (list: number[][]) =>
    open.flatMap((k) => (count(unionAt(list, k)) === 1 ? [{ cell: cells[k], digit: list[0][k] }] : []));
  const surelyIn = (list: number[][]) => digits(list.reduce((m, a) => m & open.reduce((x, k) => x | bit(a[k]), 0), ~0));
  const moveText = (ms: Analysis['moves']) => joinWords(ms.map((m) => `${m.digit} in ${cellName(n, m.cell)}`));

  const forced = forcedIn(hardFits);
  if (forced.length) {
    const more = noteFits.length && !clash ? forcedIn(noteFits).filter((m) => !forced.some((f) => f.cell === m.cell)) : [];
    return say('forced', `place ${moveText(forced)}`, more.length ? `If your notes are right, also ${moveText(more)}.` : '', forced);
  }
  if (!noteFits.length)
    return say('notes-clash', 'your notes leave no combination', `Hard math still allows ${plural(hardCombos.length, 'combination')}, so a note in this cage or on its lines is missing a digit.`);
  if (clash) return say('notes-clash', "some notes can't be right", clash);
  const forcedNotes = forcedIn(noteFits);
  if (forcedNotes.length) return say('forced-notes', `place ${moveText(forcedNotes)}`, 'This rests on your pencil marks, not on hard math alone.', forcedNotes);
  const unsettled = (ds: number[]) => (ds.length === 1 ? `where the ${ds[0]} goes isn't settled yet.` : `where ${joinWords(ds)} go isn't settled yet.`);
  const sure = surelyIn(hardFits);
  if (sure.length) return say('digits', `needs ${joinWords(sure)}`, `Certain for the cage, not a specific cell: ${unsettled(sure)}`);
  const sureNotes = surelyIn(noteFits);
  if (sureNotes.length) return say('digits-notes', `needs ${joinWords(sureNotes)}`, `By your pencil marks, for the cage and not a specific cell: ${unsettled(sureNotes)}`);

  // Leaders are the digits above the last clear drop, so a strong digit isn't lost behind a weaker runner-up.
  const ranked = [...odds].sort((a, b) => b.leaning - a.leaning);
  let lead = ranked.filter((o) => o.leaning >= LEAN_SHARE).length;
  while (lead && ranked[lead - 1].leaning - (ranked[lead]?.leaning ?? 0) < LEAN_GAP) lead--;
  if (lead) {
    const leaders = ranked.slice(0, lead);
    const evidence = usesNotes
      ? `With your notes, ${joinWords(leaders.map((o) => `${o.digit} stands at ${percent(o.leaning)} (${percent(o.hard)} on hard math)`))}.`
      : `Out of ${hardFits.length} valid arrangements, ${joinWords(leaders.map((o) => `${o.digit} appears in ${o.hits} (${percent(o.hard)})`))}.`;
    return say('lean', `leans toward ${joinWords(leaders.map((o) => o.digit))}`, `${evidence} A lean isn't proof: placing ${lead > 1 ? 'one' : 'it'} now is still a guess.`);
  }

  // Send the player where there is most to find: a settled cell first, then the tightest cage.
  const ways = waysLeft(grid, values);
  const promise = (line: number) => Math.min(...lineCells(n, line).filter((c) => !values[c] && !cells.includes(c))
    .map((c) => (count(masks[c]) === 1 ? 0 : ways[cages.findIndex((x) => x.cells.includes(c))] ?? Infinity)));
  const openIn = (line: number) => lineCells(n, line).filter((c) => !values[c] && !cells.includes(c)).length;
  const best = (side: 0 | 1) => [...new Set(open.map((k) => linesOf(n, cells[k])[side]))].filter(openIn)
    .map((line) => ({ line, ways: promise(line), open: openIn(line) })).sort((a, b) => a.ways - b.ways || a.open - b.open || a.line - b.line)[0];
  const tryLines = [best(0), best(1)].filter(Boolean).sort((a, b) => a.ways - b.ways).map((x) => lineName(n, x.line));
  return say('guess', 'no justified move', `${notesCombos.length} combinations remain with no clear favorite. Placing now would be a guess.${tryLines.length ? ` Try ${joinWords(tryLines, 'or')} first.` : ''}`);
}
