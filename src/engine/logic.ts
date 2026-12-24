import { bit, count, digits, fullMask, has } from './bits';
import { cageLabel, cellName, colOf, lineCells, lineName, linesOf, peers, rowOf } from './lines';
import { budget, budgetRule, caseRule, cellRule, neighborRule } from './tests';
import { totals, totalText } from './totals';
import { arrangements } from './tuples';
import type { Cage, Cell, Grid } from './types';

/**
 * Solves by proof only: every step removes digits that cannot be right. There is no guessing and no
 * search, so when it finishes a grid, that grid has exactly one solution.
 */
export type Technique = 'placed' | 'cage' | 'hidden-single' | 'claim' | 'pair' | 'triple' | 'hidden-pair' | 'line-claim' | 'quad' | 'hidden-triple' | 'x-wing' | 'total' | 'neighbor' | 'line-test' | 'cell-test' | 'swordfish';
export type Tier = 1 | 2 | 3 | 4 | 5;
/** Every technique there is. */
export const ALL: Tier = 5;

export interface Step {
  technique: Technique;
  /** Cells the reasoning rests on. */
  because: Cell[];
  cage?: Cage;
  removed: { cell: Cell; mask: number }[];
  text: string;
}

export interface LogicResult {
  solved: boolean;
  contradiction: boolean;
  masks: number[];
  steps: Step[];
  /** How often each technique got somewhere. Counted with or without `log`. */
  uses: Partial<Record<Technique, number>>;
}

const list = (ds: number[]) => `{${ds.join(', ')}}`;
export const joinWords = (xs: (string | number)[], word = 'and') =>
  xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs[xs.length - 1]}`;

export const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
export function cagePlace(n: number, cage: Cage): string {
  const r = rowOf(n, cage.cells[0]);
  const c = colOf(n, cage.cells[0]);
  return `the ${cageLabel(cage)} cage at R${r + 1}C${c + 1}`;
}

export function startMasks(n: number, values: readonly number[]): number[] {
  return values.map((v) => (v ? bit(v) : fullMask(n)));
}

/** Runs the techniques up to `tier`. With `log`, records each step in words. */
export function solveLogic(grid: Grid, start: readonly number[], tier: Tier, log = false): LogicResult {
  const { n, cages } = grid;
  const masks = [...start];
  const steps: Step[] = [];
  const uses: LogicResult['uses'] = {};
  const spread = new Uint8Array(n * n); // cells whose single digit was already removed from its lines
  const options = cages.map((c) => arrangements(n, c));
  let contradiction = false;

  const apply = (technique: Technique, because: Cell[], cuts: [Cell, number][], text: () => string, cage?: Cage) => {
    const removed: Step['removed'] = [];
    for (const [cell, mask] of cuts) {
      const gone = masks[cell] & mask;
      if (!gone) continue;
      masks[cell] &= ~gone;
      if (!masks[cell]) contradiction = true;
      removed.push({ cell, mask: gone });
    }
    if (removed.length) uses[technique] = (uses[technique] ?? 0) + 1;
    if (removed.length && log) steps.push({ technique, because, cage, removed, text: text() });
    return removed.length > 0;
  };

  const placed = () => {
    let any = false;
    for (let again = true; again && !contradiction; ) {
      again = false;
      for (let c = 0; c < masks.length; c++) {
        if (spread[c] || count(masks[c]) !== 1) continue;
        spread[c] = 1;
        const d = digits(masks[c])[0];
        const cuts = peers(n, c).map((p): [Cell, number] => [p, bit(d)]);
        if (apply('placed', [c], cuts, () => `${cellName(n, c)} is ${d}, so no other cell in its row or column can be ${d}.`))
          any = again = true;
      }
    }
    return any;
  };

  const cageFilter = () => {
    let any = false;
    cages.forEach((cage, i) => {
      if (contradiction) return;
      const { cells } = cage;
      const fits = options[i].filter((a) => a.every((d, k) => has(masks[cells[k]], d)));
      options[i] = fits;
      const keep = cells.map((_, k) => fits.reduce((m, a) => m | bit(a[k]), 0));
      const cuts = cells.map((c, k): [Cell, number] => [c, ~keep[k]]);
      const done = apply('cage', cells, cuts, () => {
        if (cells.length === 1) return `${capital(cagePlace(n, cage))} is a single cell, so it is ${cage.target}.`;
        const parts = cells.map((c, k) => `${cellName(n, c)} ${list(digits(keep[k]))}`);
        return `The combinations that still fit ${cagePlace(n, cage)} allow only ${joinWords(parts)}.`;
      }, cage);
      any = done || any;
    });
    return any;
  };

  const eachLine = (fn: (line: number, cells: Cell[]) => boolean) => {
    let any = false;
    for (let line = 0; line < 2 * n && !contradiction; line++) any = fn(line, lineCells(n, line)) || any;
    return any;
  };

  const hiddenSingle = () =>
    eachLine((line, cells) => {
      let any = false;
      for (let d = 1; d <= n; d++) {
        const spots = cells.filter((c) => has(masks[c], d));
        if (!spots.length) contradiction = true;
        if (spots.length !== 1) continue;
        const [c] = spots;
        any = apply('hidden-single', [c], [[c, ~bit(d)]], () => `${cellName(n, c)} is the only place left for ${d} in ${lineName(n, line)}.`) || any;
      }
      return any;
    });

  const claim = () => {
    let any = false;
    cages.forEach((cage, i) => {
      if (cage.cells.length < 2 || contradiction) return;
      for (const { line, mask } of claimedDigits(n, cage, options[i])) {
        const cuts = lineCells(n, line).filter((c) => !cage.cells.includes(c)).map((c): [Cell, number] => [c, mask]);
        any = apply('claim', cage.cells, cuts, () => `Every combination left for ${cagePlace(n, cage)} uses ${joinWords(digits(mask))} in ${lineName(n, line)}, so the rest of ${lineName(n, line)} can't.`, cage) || any;
      }
    });
    return any;
  };

  const naked = (size: number) =>
    eachLine((line, cells) => {
      let any = false;
      for (const s of nakedSubsets(cells.map((c) => [c, masks[c]]), size)) {
        const cuts = cells.filter((c) => !s.cells.includes(c)).map((c): [Cell, number] => [c, s.mask]);
        any = apply(size === 2 ? 'pair' : size === 3 ? 'triple' : 'quad', s.cells, cuts, () => `${joinWords(s.cells.map((c) => cellName(n, c)))} hold only ${list(digits(s.mask))} between them, so the rest of ${lineName(n, line)} can't use those digits.`) || any;
      }
      return any;
    });

  const hiddenPair = () =>
    eachLine((line, cells) => {
      let any = false;
      const spots = Array.from({ length: n + 1 }, (_, d) => (d ? cells.filter((c) => has(masks[c], d)) : []));
      for (let a = 1; a < n; a++)
        for (let b = a + 1; b <= n; b++) {
          if (spots[a].length !== 2 || spots[b].length !== 2) continue;
          if (spots[a][0] !== spots[b][0] || spots[a][1] !== spots[b][1]) continue;
          const pair = spots[a];
          any = apply('hidden-pair', pair, pair.map((c): [Cell, number] => [c, ~(bit(a) | bit(b))]), () => `In ${lineName(n, line)}, ${a} and ${b} fit only in ${joinWords(pair.map((c) => cellName(n, c)))}, so those cells hold nothing else.`) || any;
        }
      return any;
    });

  const hiddenTriple = () =>
    eachLine((line, cells) => {
      let any = false;
      const spots = Array.from({ length: n + 1 }, (_, d) => cells.reduce((m, c, i) => (d && has(masks[c], d) ? m | bit(i) : m), 0));
      const free = spots.flatMap((s, d) => (count(s) > 1 && count(s) <= 3 ? [d] : []));
      free.forEach((a, i) => free.slice(i + 1).forEach((b, j) => free.slice(i + j + 2).forEach((c) => {
        const at = spots[a] | spots[b] | spots[c];
        if (contradiction || count(at) !== 3) return;
        const three = cells.filter((_, k) => has(at, k));
        any = apply('hidden-triple', three, three.map((x): [Cell, number] => [x, ~(bit(a) | bit(b) | bit(c))]), () => `In ${lineName(n, line)}, ${a}, ${b} and ${c} fit only in ${joinWords(three.map((x) => cellName(n, x)))}, so those cells hold nothing else.`) || any;
      })));
      return any;
    });

  /** Three lines that hold a digit in the same three places only. */
  const swordfish = () => {
    for (const side of [0, n])
      for (let d = 1; d <= n; d++) {
        const rows = Array.from({ length: n }, (_, i) => side + i)
          .map((line) => ({ line, at: lineCells(n, line).reduce((m, c, i) => (has(masks[c], d) ? m | bit(i) : m), 0) }))
          .filter((x) => count(x.at) === 2 || count(x.at) === 3);
        for (const [i, p] of rows.entries()) for (const [j, q] of rows.entries()) for (const [k, s] of rows.entries()) {
          const at = p.at | q.at | s.at;
          if (i >= j || j >= k || count(at) !== 3) continue;
          const places = Array.from({ length: n }, (_, x) => x).filter((x) => has(at, x));
          const across = places.map((x) => n - side + x);
          const own = [p, q, s].map((x) => x.line);
          const corners = own.flatMap((l) => places.map((x) => lineCells(n, l)[x]));
          const cuts = across.flatMap((l) => lineCells(n, l)).filter((c) => !corners.includes(c)).map((c): [Cell, number] => [c, bit(d)]);
          const names = joinWords(across.map((l) => lineName(n, l)));
          if (apply('swordfish', corners.filter((c) => has(masks[c], d)), cuts, () => `In ${joinWords(own.map((l) => lineName(n, l)))}, ${d} fits only in ${names}. Those three take one ${d} each, so no other cell in ${names} can be ${d}.`)) return true;
        }
      }
    return false;
  };

  /** The tests a person runs on one line, easiest first. One result at a time, so simpler techniques follow it up. */
  const lineTests = () => {
    const values = masks.map((m) => (count(m) === 1 ? digits(m)[0] : 0));
    const cut = (technique: Technique, i: number, rule: { cells: Cell[]; keep: (a: readonly number[]) => boolean; text: string } | null) => {
      if (!rule) return false;
      const fits = options[i].filter(rule.keep);
      if (fits.length === options[i].length) return false;
      options[i] = fits;
      const { cells } = cages[i];
      return apply(technique, [...new Set([...rule.cells, ...cells])], cells.map((c, k): [Cell, number] => [c, ~fits.reduce((m, a) => m | bit(a[k]), 0)]),
        () => rule.text.replace('the placed digits take', 'the settled digits take'), cages[i]);
    };
    const near = Array.from({ length: 2 * n }, (_, line) => {
      const row = lineCells(n, line);
      return { line, ids: cages.flatMap((c, i) => (c.cells.some((x) => !values[x] && row.includes(x)) ? [i] : [])) };
    });
    for (const { line, ids } of near) for (const i of ids) for (const j of ids)
      if (i !== j && cut('neighbor', i, neighborRule(n, cages, options, values, line, i, j))) return true;
    for (const { line, ids } of near) for (const i of ids) {
      if (cut('line-test', i, budgetRule(n, cages, options, values, line, i))) return true;
      for (const j of ids) if (cut('line-test', i, caseRule(n, cages, options, values, line, i, j))) return true;
    }
    for (const { line, ids } of near) {
      const b = budget(n, cages, options, values, line);
      if (b) for (const i of ids) for (const lead of b.cells) if (cut('cell-test', i, cellRule(n, cages, options, values, line, b, i, lead))) return true;
    }
    return false;
  };

  const xWing = () => {
    let any = false;
    for (const side of [0, n])
      for (let d = 1; d <= n; d++) {
        const pairs = Array.from({ length: n }, (_, i) => side + i)
          .map((line) => ({ line, at: lineCells(n, line).flatMap((c, i) => (has(masks[c], d) ? [i] : [])) }))
          .filter((x) => x.at.length === 2);
        pairs.forEach((p, i) => pairs.slice(i + 1).forEach((q) => {
          if (contradiction || p.at[0] !== q.at[0] || p.at[1] !== q.at[1]) return;
          const corners = [p, q].flatMap((x) => p.at.map((k) => lineCells(n, x.line)[k]));
          const across = p.at.map((k) => n - side + k);
          const cuts = across.flatMap((l) => lineCells(n, l)).filter((c) => !corners.includes(c)).map((c): [Cell, number] => [c, bit(d)]);
          const names = joinWords(across.map((l) => lineName(n, l)));
          any = apply('x-wing', corners, cuts, () => `In ${lineName(n, p.line)} and ${lineName(n, q.line)}, ${d} fits only in ${names}, so no other cell in ${names} can be ${d}.`) || any;
        }));
      }
    return any;
  };

  const total = () => {
    for (const t of totals(n, cages, options, masks)) {
      const cuts: [Cell, number][] = [];
      for (const p of t.parts) {
        options[p.cage] = options[p.cage].filter(p.keep);
        cages[p.cage].cells.forEach((c, k) => cuts.push([c, ~options[p.cage].reduce((m, a) => m | bit(a[k]), 0)]));
      }
      // One at a time: whatever it settles is easier to follow up with the simpler techniques.
      if (apply('total', t.cells, cuts, () => totalText(n, t, cages), t.parts.length === 1 ? cages[t.parts[0].cage] : undefined)) return true;
    }
    return false;
  };

  const lineClaim = () => {
    let any = false;
    const home = new Map<Cell, number>();
    cages.forEach((c, i) => c.cells.forEach((x) => home.set(x, i)));
    for (let line = 0; line < 2 * n; line++) {
      const cells = lineCells(n, line);
      for (let d = 1; d <= n && !contradiction; d++) {
        const spots = cells.filter((c) => has(masks[c], d));
        const owners = new Set(spots.map((c) => home.get(c)));
        const [i] = owners;
        // A cell without a cage (a grid still being entered) has no owner to claim for.
        if (spots.length < 2 || owners.size !== 1 || i === undefined) continue;
        const cage = cages[i];
        const at = spots.map((c) => cage.cells.indexOf(c));
        const fits = options[i].filter((a) => at.some((k) => a[k] === d));
        if (fits.length === options[i].length) continue;
        options[i] = fits;
        const keep = cage.cells.map((_, k) => fits.reduce((m, a) => m | bit(a[k]), 0));
        any = apply('line-claim', spots, cage.cells.map((c, k): [Cell, number] => [c, ~keep[k]]), () => `${lineName(n, line)} has room for ${d} only inside ${cagePlace(n, cage)}, so that cage must use ${d} there.`, cage) || any;
      }
    }
    return any;
  };

  const ladder: (() => boolean)[] = [placed, cageFilter, hiddenSingle];
  if (tier >= 2) ladder.push(claim, () => naked(2));
  if (tier >= 3) ladder.push(() => naked(3), hiddenPair, lineClaim);
  if (tier >= 4) ladder.push(() => naked(4), hiddenTriple, xWing, total);
  if (tier >= 5) ladder.push(lineTests, swordfish);
  for (let i = 0; i < ladder.length && !contradiction; ) i = ladder[i]() ? 0 : i + 1;

  return { solved: !contradiction && masks.every((m) => count(m) === 1), contradiction, masks, steps, uses };
}

/** Digits a cage uses inside a line whichever of `fits` is right. */
export function claimedDigits(n: number, cage: Cage, fits: number[][]): { line: number; mask: number }[] {
  if (!fits.length) return [];
  const out: { line: number; mask: number }[] = [];
  for (const line of new Set(cage.cells.flatMap((c) => linesOf(n, c)))) {
    const at = cage.cells.flatMap((c, k) => (linesOf(n, c).includes(line) ? [k] : []));
    let mask = fullMask(n);
    for (const a of fits) mask &= at.reduce((m, k) => m | bit(a[k]), 0);
    if (mask) out.push({ line, mask });
  }
  return out;
}

/** Groups of `size` cells that hold exactly `size` digits between them. Cells with no digits are skipped. */
export function nakedSubsets(cells: (readonly [Cell, number])[], size: number): { cells: Cell[]; mask: number }[] {
  const usable = cells.filter(([, m]) => m && count(m) <= size);
  const out: { cells: Cell[]; mask: number }[] = [];
  const pick = (from: number, chosen: Cell[], mask: number) => {
    if (count(mask) > size) return;
    if (chosen.length === size) {
      if (count(mask) === size) out.push({ cells: chosen, mask });
      return;
    }
    for (let i = from; i < usable.length; i++) pick(i + 1, [...chosen, usable[i][0]], mask | usable[i][1]);
  };
  pick(0, [], 0);
  return out;
}
