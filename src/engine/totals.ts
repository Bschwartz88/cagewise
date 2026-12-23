import { count, digits } from './bits';
import { cellName, lineCells, lineName } from './lines';
import type { Cage, Cell } from './types';

/**
 * Every row and column holds 1 to n once, so its digits have a fixed sum and a fixed product. When all
 * but one or two of the cages in a strip of lines take a known share, subtraction or division gives the rest.
 */
export interface Total {
  kind: 'sum' | 'product';
  lines: number[];
  /** What the whole strip comes to, what the settled cells take, and what is left for `cells`. */
  total: number;
  known: number;
  left: number;
  cells: Cell[];
  /** The cages this narrows: `keep` says whether an arrangement of that cage still works. */
  parts: { cage: number; keep: (a: readonly number[]) => boolean }[];
}

interface Strip { kind: Total['kind']; lines: number[]; inside: Set<Cell>; total: number }
const stripCache = new Map<number, Strip[]>();
/** One to three neighbouring lines for sums; one or two for products, which stay exact below 2^53. */
function strips(n: number): Strip[] {
  let out = stripCache.get(n);
  if (out) return out;
  out = [];
  const factorial = Array.from({ length: n }, (_, i) => i + 1).reduce((a, b) => a * b, 1);
  for (let wide = 1; wide <= 3; wide++)
    for (const first of [0, n])
      for (let at = 0; at + wide <= n; at++) {
        const lines = Array.from({ length: wide }, (_, i) => first + at + i);
        const inside = new Set(lines.flatMap((l) => lineCells(n, l)));
        out.push({ kind: 'sum', lines, inside, total: (wide * n * (n + 1)) / 2 });
        if (wide < 3) out.push({ kind: 'product', lines, inside, total: factorial ** wide });
      }
  stripCache.set(n, out);
  return out;
}

/**
 * Yields each total that rules out an arrangement in `options`, which it reads afresh every time, so the
 * caller can narrow the lists as it goes. `target` keeps only totals that bear on that one cage.
 */
export function* totals(n: number, cages: readonly Cage[], options: readonly (readonly number[][])[], masks: readonly number[], target?: number): Generator<Total> {
  const caged = new Set(cages.flatMap((c) => c.cells));
  const loose = Array.from({ length: n * n }, (_, c) => c).filter((c) => !caged.has(c));
  strip: for (const { kind, lines, inside, total } of strips(n)) {
    if (target !== undefined && !cages[target].cells.some((c) => inside.has(c))) continue;
    const share = (a: readonly number[], at: number[]) => (kind === 'sum' ? at.reduce((s, k) => s + a[k], 0) : at.reduce((s, k) => s * a[k], 1));
    let known = kind === 'sum' ? 0 : 1;
    const take = (x: number) => { known = kind === 'sum' ? known + x : known * x; };
    for (const c of loose) {
      if (!inside.has(c)) continue;
      if (count(masks[c]) !== 1) continue strip;
      take(digits(masks[c])[0]);
    }
    const unknown: { cage: number; at: number[] }[] = [];
    for (let i = 0; i < cages.length; i++) {
      const at = cages[i].cells.flatMap((c, k) => (inside.has(c) ? [k] : []));
      if (!at.length) continue;
      if (!options[i].length) continue strip;
      const first = share(options[i][0], at);
      if (options[i].every((a) => share(a, at) === first)) take(first);
      else if (unknown.push({ cage: i, at }) > 2) continue strip;
    }
    if (!unknown.length || (target !== undefined && !unknown.some((u) => u.cage === target))) continue;
    const left = kind === 'sum' ? total - known : total / known;
    const shares = unknown.map((u) => new Set(options[u.cage].map((a) => share(a, u.at))));
    const parts = unknown.map((u, i) => {
      const other = shares[1 - i] as Set<number> | undefined;
      return { cage: u.cage, keep: (a: readonly number[]) => {
        const mine = share(a, u.at);
        return other ? other.has(kind === 'sum' ? left - mine : left / mine) : mine === left;
      } };
    });
    if (!parts.some((p) => (target === undefined || p.cage === target) && options[p.cage].some((a) => !p.keep(a)))) continue;
    yield { kind, lines, total, known, left, parts, cells: unknown.flatMap((u) => u.at.map((k) => cages[u.cage].cells[k])).sort((a, b) => a - b) };
  }
}

const join = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
const comma = (x: number) => String(x).replace(/\B(?=(\d{3})+$)/g, ',');

export function totalText(n: number, t: Total): string {
  const many = t.lines.length > 1;
  const where = many ? `${t.lines[0] < n ? 'Rows' : 'Columns'} ${join(t.lines.map((l) => String((l % n) + 1)))}` : lineName(n, t.lines[0]);
  const cells = join(t.cells.map((c) => cellName(n, c)));
  const sum = t.kind === 'sum';
  return `${where} ${sum ? `${many ? 'add' : 'adds'} up to` : `${many ? 'multiply' : 'multiplies'} to`} ${comma(t.total)}. The other cells there ${sum ? 'take' : 'account for'} ${comma(t.known)}, which leaves ${comma(t.left)} for ${cells}${t.cells.length > 1 ? ' together' : ''}.`;
}
