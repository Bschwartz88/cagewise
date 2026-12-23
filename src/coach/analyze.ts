import { bit, count, digits, has } from '../engine/bits';
import { cageLabel, cellName, colOf, lineCells, lineName, linesOf, peers, rowOf } from '../engine/lines';
import { cagePlace, claimedDigits, joinWords, nakedSubsets } from '../engine/logic';
import { arrangements, distinctCombos } from '../engine/tuples';
import type { Board, Cage, Cell, Grid } from '../engine/types';

export type Verdict =
  | 'solved' // filled in and correct for this cage
  | 'broken' // no combination fits what is on the board
  | 'forced' // a cell has one possible digit
  | 'digits' // certain digits, order open
  | 'forced-notes' | 'digits-notes' // the same, if the notes are right
  | 'notes-clash' // the notes rule out every combination
  | 'lean' // a clear favourite, not proof
  | 'guess';

export interface DigitOdds {
  digit: number;
  /** Arrangements that fit hard math and use the digit in an open cell. */
  hits: number;
  hard: number;
  /** The same share once pencil marks are counted. */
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

/** Another cell's notes compete for a digit this cage could use. */
export interface Claim { cell: Cell; digit: number; rival: Cell; mask: number }

/** A digit an open cell can't hold because of something outside its cage. */
export interface Bar { cell: Cell; digit: number; reason: string }

export interface Analysis {
  cage: Cage;
  verdict: Verdict;
  headline: string;
  detail: string;
  /** Every combination the target and shape allow on an empty board. */
  allCombos: number[][];
  hardCombos: number[][];
  notesCombos: number[][];
  /** Every arrangement hard math allows. Both odds panels are counted from this one list. */
  fits: Fit[];
  claims: Claim[];
  bars: Bar[];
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

/** Arrangements that agree with the digits on the board, and nothing else. */
function placedFits({ n }: Grid, { values }: Board, cage: Cage): number[][] {
  const inside = new Set(cage.cells);
  const blocked = cage.cells.map((c) => {
    if (values[c]) return ~bit(values[c]);
    return peers(n, c).reduce((m, p) => (values[p] && !inside.has(p) ? m | bit(values[p]) : m), 0);
  });
  return arrangements(n, cage).filter((a) => a.every((d, k) => !has(blocked[k], d)));
}

/** Notes less the digits already placed on the same lines, so an outdated note can't mislead the coach. */
export const liveNotes = (n: number, { values, notes }: Board): number[] =>
  notes.map((m, c) => (m && !values[c] ? peers(n, c).reduce((x, p) => (values[p] ? x & ~bit(values[p]) : x), m) : 0));

/** Spells out why another cage is certain to use a digit in a line. */
function claimReason({ n }: Grid, { values }: Board, other: Cage, fits: number[][], line: number, d: number): string {
  if (other.cells.length === 1) return `${cellName(n, other.cells[0])} is a single-cell cage worth ${d}, which uses up the ${d} in ${lineName(n, line)}.`;
  const place = cagePlace(n, other);
  const combos = distinctCombos(fits);
  const open = combos.length === 1 ? `${place[0].toUpperCase() + place.slice(1)} can only be ${braces(combos[0])}.`
    : combos.length <= 3 ? `${place[0].toUpperCase() + place.slice(1)} can only be ${joinWords(combos.map(braces), 'or')}, so it needs a ${d}.`
    : `Every combination left for ${place} has a ${d}.`;
  const elsewhere = other.cells.flatMap((c, k) => {
    if (values[c] || linesOf(n, c).includes(line) || !arrangements(n, other).some((a) => a[k] === d)) return [];
    const by = peers(n, c).find((p) => values[p] === d);
    if (by === undefined) return [`It can't put the ${d} in ${cellName(n, c)}, because no arrangement left allows that.`];
    const shared = linesOf(n, by).find((l) => linesOf(n, c).includes(l))!;
    return [`Its ${d} can't be in ${cellName(n, c)}, because ${lineName(n, shared)} already has a ${d} at ${cellName(n, by)}.`];
  });
  return [open, ...elsewhere, `So its ${d} must be in ${lineName(n, line)}, and no other cell there can be ${d}.`].join(' ');
}

const unionAt = (fits: number[][], k: number) => fits.reduce((m, a) => m | bit(a[k]), 0);

export function analyzeCage(grid: Grid, board: Board, cageId: number): Analysis {
  const { n, cages } = grid;
  const { values } = board;
  const notes = liveNotes(n, board);
  const cage = cages.find((c) => c.id === cageId)!;
  const { cells } = cage;
  const open = cells.flatMap((c, k) => (values[c] ? [] : [k]));
  const label = cageLabel(cage);
  const base = arrangements(n, cage);
  const allCombos = distinctCombos(base);
  const hard: string[] = [];
  const fromNotes: string[] = [];
  const leans: string[] = [];

  // Layer 1: the target and the shape.
  const size = `${cells.length}-cell`;
  if (cells.length === 1) hard.push(`A single-cell cage gives its digit away: ${cage.target}.`);
  else if (allCombos.length === 1) hard.push(`In a ${n}×${n} grid, a ${size} ${label} cage has only one valid combination: ${braces(allCombos[0])}.`);
  else hard.push(`In a ${n}×${n} grid, this ${size} ${label} cage starts with ${plural(allCombos.length, 'valid combination')}.`);
  if (cells.length > 2) {
    const straight = cells.every((c) => rowOf(n, c) === rowOf(n, cells[0])) || cells.every((c) => colOf(n, c) === colOf(n, cells[0]));
    if (!straight && allCombos.some((s) => new Set(s).size < s.length)) hard.push('The cage bends, so a digit may repeat in cells that share no row or column.');
  }

  // Layer 2: digits on the board, then digits other cages are certain to use.
  const filledHere = cells.filter((c) => values[c]).map((c) => values[c]);
  const before = distinctCombos(base.filter((a) => a.every((d, k) => !values[cells[k]] || values[cells[k]] === d)));
  if (open.length && before.length && before.length < allCombos.length)
    hard.push(`${joinWords(filledHere)} ${filledHere.length === 1 ? 'is' : 'are'} placed in this cage, which leaves ${before.length === 1 ? `only ${braces(before[0])}` : `${before.length} of ${allCombos.length} combinations`}.`);
  let fits = placedFits(grid, board, cage);
  const bars: Bar[] = open.flatMap((k) => Array.from({ length: n }, (_, i) => i + 1).flatMap((digit) => {
    const by = peers(n, cells[k]).find((p) => values[p] === digit && !cells.includes(p));
    if (by === undefined) return [];
    const shared = linesOf(n, by).find((l) => linesOf(n, cells[k]).includes(l))!;
    return [{ cell: cells[k], digit, reason: `${lineName(n, shared)} already has a ${digit}, at ${cellName(n, by)}.` }];
  }));
  const possibleBefore = open.map((k) => unionAt(base, k));
  for (let d = 1; d <= n; d++) {
    const at = open.filter((_, i) => has(possibleBefore[i], d));
    if (!at.length) continue;
    const blockers = at.map((k) => peers(n, cells[k]).filter((p) => values[p] === d && !cells.includes(p)));
    const hit = at.filter((_, i) => blockers[i].length);
    if (!hit.length) continue;
    const lines = [...new Set(hit.map((k) => {
      const p = blockers[at.indexOf(k)][0];
      return linesOf(n, p).find((l) => linesOf(n, cells[k]).includes(l))!;
    }))].map((l) => lineName(n, l));
    hard.push(hit.length === at.length
      ? `${d} is out, because ${d} is already placed in ${joinWords(lines)}.`
      : `${d} can't go in ${joinWords(hit.map((k) => cellName(n, cells[k])))}, because ${d} is already placed in ${joinWords(lines)}.`);
  }
  if (open.length && fits.length) {
    const myLines = new Set(open.flatMap((k) => linesOf(n, cells[k])));
    for (const other of cages) {
      if (other.id === cage.id || other.cells.every((c) => values[c])) continue;
      if (!other.cells.some((c) => linesOf(n, c).some((l) => myLines.has(l)))) continue;
      const otherFits = placedFits(grid, board, other);
      const filled = other.cells.reduce((m, c) => (values[c] ? m | bit(values[c]) : m), 0);
      for (const { line, mask } of claimedDigits(n, other, otherFits)) {
        const at = open.filter((k) => linesOf(n, cells[k]).includes(line));
        const cut = mask & ~filled & at.reduce((m, k) => m | unionAt(fits, k), 0);
        if (!cut) continue;
        for (const digit of digits(cut)) {
          const reason = claimReason(grid, board, other, otherFits, line, digit);
          bars.push(...at.map((k) => ({ cell: cells[k], digit, reason })));
        }
        fits = fits.filter((a) => at.every((k) => !has(cut, a[k])));
        const ds = digits(mask & ~filled);
        const where = cagePlace(n, other);
        const spots = joinWords(at.map((k) => cellName(n, cells[k])));
        hard.push(other.cells.length === 1
          ? `${cellName(n, other.cells[0])} is a single-cell cage worth ${ds[0]}, so ${lineName(n, line)} has no ${ds[0]} left for ${spots}.`
          : `${where[0].toUpperCase() + where.slice(1)} must use ${joinWords(ds)} in ${lineName(n, line)}, so ${joinWords(digits(cut))} can't go in ${spots}.`);
      }
    }
  }
  const hardFits = fits;
  const hardCombos = distinctCombos(hardFits);
  if (hardCombos.length && hardCombos.length < before.length)
    hard.push(hardCombos.length === 1
      ? `That leaves one combination: ${braces(hardCombos[0])}.`
      : `That leaves ${hardCombos.length} of ${before.length} combinations.`);

  // Layer 3: pencil marks. Everything here is only as good as the notes.
  let noteFits = hardFits;
  const narrow = (keep: (a: number[]) => boolean) => {
    const next = noteFits.filter(keep);
    const changed = next.length < noteFits.length;
    noteFits = next;
    return changed;
  };
  for (const k of open) {
    const own = notes[cells[k]];
    if (own && narrow((a) => has(own, a[k]))) fromNotes.push(`Your notes limit ${cellName(n, cells[k])} to ${braces(digits(own))}.`);
  }
  const claimed = new Map<Cell, number>(); // digits already ruled out here by a noted subset
  if (open.length) {
    const lines = [...new Set(open.flatMap((k) => linesOf(n, cells[k])))].sort((a, b) => a - b);
    for (const line of lines) {
      const at = open.filter((k) => linesOf(n, cells[k]).includes(line));
      const others = lineCells(n, line).filter((c) => !cells.includes(c) && !values[c] && notes[c]).map((c) => [c, notes[c]] as const);
      let spoken = 0;
      for (let k = 1; k <= 4; k++) {
        for (const s of nakedSubsets(others, k)) {
          if ((s.mask & ~spoken) === 0) continue;
          spoken |= s.mask;
          at.forEach((i) => claimed.set(cells[i], (claimed.get(cells[i]) ?? 0) | s.mask));
          const useful = digits(s.mask).filter((d) => at.some((i) => noteFits.some((a) => a[i] === d)));
          if (!useful.length) continue;
          narrow((a) => at.every((i) => !has(s.mask, a[i])));
          const left = distinctCombos(noteFits);
          const where = joinWords(at.map((i) => cellName(n, cells[i])));
          const result = left.length === 1 ? `, leaving ${braces(left[0])} as the only valid combination` : '';
          fromNotes.push(k === 1
            ? `${cellName(n, s.cells[0])} is noted as ${useful[0]} alone, so ${lineName(n, line)} has no ${useful[0]} left for ${where}${result}.`
            : `Because ${lineName(n, line)} has a ${braces(digits(s.mask))} pencil ${['', '', 'pair', 'triple', 'group of four'][k]} in ${joinWords(s.cells.map((c) => cellName(n, c)))}, combinations using ${joinWords(useful, 'or')} in ${where} are eliminated${result}.`);
        }
      }
    }
  }
  const notesCombos = distinctCombos(noteFits);

  // Layer 4: contention. A digit noted in a k-digit cell has a 1/k claim there.
  const contention = (cell: Cell, d: number) =>
    peers(n, cell).filter((p) => !cells.includes(p) && !values[p] && has(notes[p], d) && !has(claimed.get(cell) ?? 0, d));
  const room = new Map<string, number>();
  const roomFor = (cell: Cell, d: number) => {
    const key = `${cell}:${d}`;
    let w = room.get(key);
    if (w === undefined) {
      w = contention(cell, d).reduce((x, p) => x * (1 - 1 / Math.max(2, count(notes[p]))), 1);
      room.set(key, w);
    }
    return w;
  };
  const weightOf = (a: number[]) => open.reduce((w, k) => w * roomFor(cells[k], a[k]), 1);
  const weighed = noteFits.map((a) => ({ a, w: weightOf(a) }));
  const total = weighed.reduce((x, y) => x + y.w, 0);
  const uses = (a: number[], d: number) => open.some((k) => a[k] === d);
  const odds: DigitOdds[] = Array.from({ length: n }, (_, i) => {
    const digit = i + 1;
    const hits = hardFits.filter((a) => uses(a, digit)).length;
    const share = weighed.reduce((x, { a, w }) => (uses(a, digit) ? x + w : x), 0);
    return { digit, hits, hard: hardFits.length ? hits / hardFits.length : 0, leaning: total ? share / total : 0 };
  });
  const weights = new Map(weighed.map((x) => [x.a, x.w]));
  const fitList: Fit[] = hardFits.map((a) => ({ digits: a, live: weights.has(a), weight: weights.get(a) ?? 0 }));
  const claims: Claim[] = open.flatMap((k) => digits(unionAt(noteFits, k)).flatMap((digit) =>
    contention(cells[k], digit).map((rival) => ({ cell: cells[k], digit, rival, mask: notes[rival] }))));
  const cellOdds: CellOdds[] = cells.map((cell, k) => ({
    cell,
    placed: values[cell],
    hardMask: unionAt(hardFits, k),
    odds: digits(unionAt(noteFits, k))
      .map((digit) => ({ digit, p: weighed.reduce((s, x) => (x.a[k] === digit ? s + x.w : s), 0) / total }))
      .sort((x, y) => y.p - x.p),
  }));

  const usesNotes = noteFits.length < hardFits.length || odds.some((o) => Math.abs(o.leaning - o.hard) > 0.0005);
  for (const o of odds) {
    const rivals = [...new Set(open.flatMap((k) => (noteFits.some((a) => a[k] === o.digit) ? contention(cells[k], o.digit) : [])))];
    if (!rivals.length) continue;
    const top = rivals.reduce((a, b) => (count(notes[b]) < count(notes[a]) ? b : a));
    const was = noteFits.length ? noteFits.filter((a) => uses(a, o.digit)).length / noteFits.length : 0;
    if (Math.abs(was - o.leaning) < 0.0005) continue;
    leans.push(`${o.digit} is also noted in ${rivals.length === 1 ? cellName(n, top) : `${rivals.length} other cells on these lines`}. ${rivals.length === 1 ? 'That cell' : `The strongest, ${cellName(n, top)},`} is ${braces(digits(notes[top]))}, a ${percent(1 / Math.max(2, count(notes[top])))} claim. ${o.leaning < was
      ? `With all notes counted, ${o.digit} falls from ${percent(was)} to ${percent(o.leaning)}.`
      : `The other digits are contested more, so ${o.digit} still rises from ${percent(was)} to ${percent(o.leaning)}.`}`);
  }

  const out = { cage, allCombos, hardCombos, notesCombos, fits: fitList, claims, bars, odds, cells: cellOdds, hard, fromNotes, leans, usesNotes };
  const say = (verdict: Verdict, headline: string, detail: string, moves: Analysis['moves'] = []): Analysis => ({ ...out, verdict, headline, detail, moves });

  // Verdict, strongest first.
  if (!hardFits.length) {
    const full = !open.length;
    const alone = base.some((a) => a.every((d, k) => !values[cells[k]] || values[cells[k]] === d));
    return say('broken', 'No combination fits', full || !alone
      ? `The digits in this cage can't make ${label}. At least one of them is wrong.`
      : `What is on the board leaves nothing for this ${label} cage. A digit placed here or on one of its rows and columns must be wrong.`);
  }
  if (!open.length) return say('solved', 'This cage is complete', `${braces(hardCombos[0])} makes ${label}. Check compares it with the solution.`);

  const forcedIn = (list: number[][]) =>
    open.flatMap((k) => (count(unionAt(list, k)) === 1 ? [{ cell: cells[k], digit: list[0][k] }] : []));
  const surelyIn = (list: number[][]) => digits(list.reduce((m, a) => m & open.reduce((x, k) => x | bit(a[k]), 0), ~0));
  const moveText = (ms: Analysis['moves']) => joinWords(ms.map((m) => `${m.digit} in ${cellName(n, m.cell)}`));

  const forced = forcedIn(hardFits);
  if (forced.length) {
    const more = noteFits.length ? forcedIn(noteFits).filter((m) => !forced.some((f) => f.cell === m.cell)) : [];
    return say('forced', `Place ${moveText(forced)}`, `Hard math: no other digit fits there.${more.length ? ` If your notes are right, also ${moveText(more)}.` : ''}`, forced);
  }
  if (!noteFits.length)
    return say('notes-clash', 'Your notes leave no combination', `Hard math still allows ${plural(hardCombos.length, 'combination')}, so a note in this cage or on its lines is missing a digit.`);
  const forcedNotes = forcedIn(noteFits);
  if (forcedNotes.length) return say('forced-notes', `Place ${moveText(forcedNotes)}`, 'This rests on your pencil marks, not on hard math alone.', forcedNotes);
  const somewhere = (ds: number[]) => `The ${label} cage needs ${ds.length === 1 ? `a ${ds[0]} in one of` : `${joinWords(ds)} among`} its ${open.length} open cells`;
  const sure = surelyIn(hardFits);
  if (sure.length) return say('digits', somewhere(sure), `That is certain for the cage as a whole, not for any one cell. Which of its ${open.length} open cells ${sure.length === 1 ? `holds the ${sure[0]}` : 'holds which digit'} isn't settled yet, so there is nothing to place.`);
  const sureNotes = surelyIn(noteFits);
  if (sureNotes.length) return say('digits-notes', somewhere(sureNotes), 'That follows from your pencil marks. It is about the cage, not any one cell: which cell holds which digit is still open.');

  const ranked = [...odds].sort((a, b) => b.leaning - a.leaning);
  const leaders = ranked.filter((o) => o.leaning >= LEAN_SHARE);
  const next = ranked[leaders.length]?.leaning ?? 0;
  if (leaders.length && leaders[leaders.length - 1].leaning - next >= LEAN_GAP) {
    const top = leaders[0];
    const hits = leaders.map((o) => o.digit);
    const evidence = usesNotes
      ? `${top.digit} stands at ${percent(top.leaning)} with your notes counted (${percent(top.hard)} on hard math).`
      : `Out of ${hardFits.length} valid arrangements for this ${label} cage, ${top.digit} appears in ${top.hits} (${percent(top.hard)}).`;
    return say('lean', `The ${label} cage leans toward ${joinWords(hits)}`, `${evidence} A lean isn't proof: placing it now is still a guess.`);
  }

  const openIn = (line: number) => lineCells(n, line).filter((c) => !values[c] && !cells.includes(c)).length;
  const best = (lines: number[]) => [...new Set(lines)].filter(openIn).sort((a, b) => openIn(a) - openIn(b) || a - b)[0];
  const tryLines = [best(open.map((k) => linesOf(n, cells[k])[0])), best(open.map((k) => linesOf(n, cells[k])[1]))]
    .filter((l) => l !== undefined).map((l) => lineName(n, l));
  const left = notesCombos.length;
  const orderOnly = left === 1;
  const even = ranked.filter((o) => o.leaning > 0).every((o, _, xs) => Math.abs(o.leaning - xs[0].leaning) < 0.0005);
  return say('guess', 'No justified move here', `${orderOnly
    ? 'One combination remains, but nothing fixes where its digits go.'
    : `There are ${left} ${even ? 'equally ' : ''}valid combinations remaining for this cage, and no digit stands clear of the rest.`} Placing one now would be a guess.${tryLines.length ? ` Try narrowing down ${joinWords(tryLines, 'or')} first.` : ''}`);
}
