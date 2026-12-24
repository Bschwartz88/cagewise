import { count } from '../engine/bits';
import { solveLogic, startMasks, type LogicResult, type Technique, type Tier } from '../engine/logic';
import { colOf, rowOf } from '../engine/lines';
import { arrangements, satisfies } from '../engine/tuples';
import type { Cage, Cell, GridSize, Level, Op, Puzzle } from '../engine/types';
import { latinSquare } from './latin';
import { int, pick, rng, type Rng, shuffle, weighted } from './random';

const tierOf: Record<Level, Tier> = { medium: 3, hard: 4, expert: 5 };
/** How often each cage size is aimed for, by level. */
const sizes: Record<Level, [number, number][]> = {
  medium: [[1, 0.3], [2, 8], [3, 9], [4, 4]],
  hard: [[1, 0.2], [2, 7], [3, 9], [4, 5]],
  expert: [[1, 0.1], [2, 6], [3, 9], [4, 6]],
};
const singlesAllowed: Record<Level, number> = { medium: 3, hard: 2, expert: 1 };

const neighbours = (n: number, c: Cell): Cell[] => {
  const [r, k] = [rowOf(n, c), colOf(n, c)];
  return [r > 0 ? c - n : -1, r < n - 1 ? c + n : -1, k > 0 ? c - 1 : -1, k < n - 1 ? c + 1 : -1].filter((x) => x >= 0);
};

function partition(n: number, level: Level, r: Rng): Cell[][] {
  const home: number[] = Array(n * n).fill(-1);
  const groups: Cell[][] = [];
  for (const start of shuffle(r, home.map((_, i) => i))) {
    if (home[start] >= 0) continue;
    const goal = weighted(r, sizes[level]);
    const group = [start];
    home[start] = groups.length;
    while (group.length < goal) {
      const next = [...new Set(group.flatMap((c) => neighbours(n, c)))].filter((c) => home[c] < 0);
      if (!next.length) break;
      const c = pick(r, next);
      home[c] = groups.length;
      group.push(c);
    }
    groups.push(group);
  }
  // Fold surplus single cells into a neighbouring cage that still has room.
  let singles = groups.filter((g) => g.length === 1).length;
  for (const g of shuffle(r, groups)) {
    if (singles <= singlesAllowed[level]) break;
    if (g.length !== 1) continue;
    const hosts = neighbours(n, g[0]).map((c) => home[c]).filter((h) => groups[h].length < 4);
    if (!hosts.length) continue;
    const h = hosts.reduce((a, b) => (groups[b].length < groups[a].length ? b : a));
    if (groups[h].length === 1) singles--;
    singles--;
    home[g[0]] = h;
    groups[h].push(g[0]);
    g.length = 0;
  }
  return groups.filter((g) => g.length);
}

function clue(cells: Cell[], solution: number[], r: Rng, not?: Op): Cage {
  const sorted = [...cells].sort((a, b) => a - b);
  const ds = sorted.map((c) => solution[c]);
  if (ds.length === 1) return { id: 0, cells: sorted, op: '=', target: ds[0] };
  const [hi, lo] = [Math.max(...ds), Math.min(...ds)];
  const choices: [Op, number][] = ds.length === 2 ? [['-', 3], ['+', 2], ['×', 2]] : [['+', 1], ['×', 1]];
  if (ds.length === 2 && hi % lo === 0) choices.push(['÷', 5]);
  const op = weighted(r, choices.filter(([o]) => o !== not));
  const target = op === '+' ? ds.reduce((a, b) => a + b) : op === '×' ? ds.reduce((a, b) => a * b) : op === '-' ? hi - lo : hi / lo;
  return { id: 0, cells: sorted, op, target };
}

function split(n: number, cells: Cell[], r: Rng): Cell[][] {
  const goal = Math.floor(cells.length / 2) || 1;
  const part = [pick(r, cells)];
  while (part.length < goal) {
    const next = cells.filter((c) => !part.includes(c) && part.some((p) => neighbours(n, p).includes(c)));
    part.push(pick(r, next));
  }
  const rest = cells.filter((c) => !part.includes(c));
  const pieces: Cell[][] = [];
  while (rest.length) {
    const piece = [rest.pop()!];
    for (const p of piece) for (const c of neighbours(n, p)) if (rest.includes(c)) piece.push(...rest.splice(rest.indexOf(c), 1));
    pieces.push(piece);
  }
  return [part, ...pieces];
}

const number = (n: number, cages: Cage[]): Cage[] => {
  void n;
  return [...cages].sort((a, b) => a.cells[0] - b.cells[0]).map((c, id) => ({ ...c, id }));
};

/** What an expert puzzle must ask for: line tests or a swordfish, more than once, and advanced steps overall. */
const TOP: Technique[] = ['neighbor', 'line-test', 'cell-test', 'swordfish'];
const ADVANCED: Technique[] = [...TOP, 'quad', 'hidden-triple', 'x-wing', 'total'];
export const NEEDS = { top: 3, advanced: 6 };
export const tally = (uses: LogicResult['uses']) => {
  const sum = (ts: Technique[]) => ts.reduce((x, t) => x + (uses[t] ?? 0), 0);
  return { top: sum(TOP), advanced: sum(ADVANCED) };
};

/**
 * Makes a finished grid harder one change at a time: join two cages or give one a vaguer clue. A change stays only
 * if logic still finishes the grid, so there is still exactly one solution. Null when it runs out of tries.
 */
function harden(n: GridSize, start: Cage[], solution: number[], blank: number[], r: Rng): Cage[] | null {
  let cages = start;
  const open = (c: Cage) => arrangements(n, c).length;
  for (let tries = 0; tries < 80; tries++) {
    const a = pick(r, cages);
    const small = cages.filter((c) => c !== a && c.cells.length + a.cells.length <= 4 && c.cells.some((x) => a.cells.some((y) => neighbours(n, y).includes(x))));
    let next: Cage[];
    if (small.length && r() < 0.6) {
      const b = pick(r, small);
      next = [...cages.filter((c) => c !== a && c !== b), clue([...a.cells, ...b.cells], solution, r)];
    } else {
      if (a.cells.length < 2) continue;
      const vague = clue(a.cells, solution, r, a.op);
      if (open(vague) <= open(a)) continue;
      next = [...cages.filter((c) => c !== a), vague];
    }
    // Numbered first, because the order of the cages decides which of two possible steps is taken and counted.
    next = number(n, next);
    const { solved, uses } = solveLogic({ n, cages: next }, blank, 5);
    if (!solved) continue;
    cages = next;
    const t = tally(uses);
    if (t.top >= NEEDS.top && t.advanced >= NEEDS.advanced && !solveLogic({ n, cages }, blank, 4).solved) return cages;
  }
  return null;
}

/** Draws cages, then rewrites the clues where logic stalls until the grid can be finished by proof. */
function attempt(n: GridSize, level: Level, r: Rng): Omit<Puzzle, 'id'> | null {
  const solution = latinSquare(n, r);
  let cages = partition(n, level, r).map((g) => clue(g, solution, r));
  const blank = startMasks(n, Array(n * n).fill(0));
  const limit = singlesAllowed[level] + 2;
  for (let fix = 0; fix < 60; fix++) {
    // An expert grid is first made to work with simpler steps, which is quick, and hardened from there.
    const { solved, masks } = solveLogic({ n, cages }, blank, level === 'expert' ? 3 : tierOf[level]);
    if (solved && level === 'expert') {
      const hard = harden(n, cages, solution, blank, r);
      return hard && { n, level, solution, cages: number(n, hard) };
    }
    if (solved) {
      if (solveLogic({ n, cages }, blank, (tierOf[level] - 1) as Tier).solved) return null;
      return { n, level, solution, cages: number(n, cages) };
    }
    const stuck = cages.filter((c) => c.cells.some((x) => count(masks[x]) > 1));
    const open = (c: Cage) => arrangements(n, c).length;
    const target = [pick(r, stuck), pick(r, stuck)].sort((a, b) => open(b) - open(a))[0];
    const singles = cages.filter((c) => c.cells.length === 1).length;
    const others = cages.filter((c) => c !== target);
    const reclued = clue(target.cells, solution, r, target.op);
    if (open(reclued) < open(target) || (target.cells.length < 3 && singles >= limit)) cages = [...others, reclued];
    else if (target.cells.length > 2 || singles < limit) {
      const pieces = split(n, target.cells, r);
      const extra = pieces.filter((p) => p.length === 1).length;
      cages = singles + extra > limit ? [...others, reclued] : [...others, ...pieces.map((p) => clue(p, solution, r))];
    }
  }
  return null;
}

export function generatePuzzle(n: GridSize, level: Level, seed = int(Math.random, 2 ** 31)): Puzzle {
  const r = rng(seed);
  for (;;) {
    const made = attempt(n, level, r);
    if (made && made.cages.every((c) => satisfies(c.cells.map((x) => made.solution[x]), c.op, c.target)))
      return { ...made, id: `${n}-${level}-${seed}` };
  }
}
