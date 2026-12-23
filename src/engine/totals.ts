import { bit, count, digits, fullMask } from './bits';
import { cageLabel, cellName, colOf, lineCells, lineName, rowOf } from './lines';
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
  parts: { cage: number; /** Its cells in the strip, as places in the cage. */ at: number[]; keep: (a: readonly number[]) => boolean }[];
  /** On a single line whose settled digits are all known: the digits left for `cells`. Then digits are matched, not just totals. */
  rest: number | null;
  /** `cage` is set when a cage's share is fixed although its digits aren't placed yet. */
  settled: { cells: Cell[]; mask: number; share: number; cage?: number }[];
  /** The arrangements each cage had when this was found, for telling it case by case. */
  options: (readonly (readonly number[])[])[];
}

interface Strip { kind: Total['kind']; lines: number[]; inside: Set<Cell>; total: number }
const stripCache = new Map<number, Strip[]>();
/** One to three neighbouring lines for sums. Products of one line only: nobody can follow larger ones. */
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
        if (wide === 1) out.push({ kind: 'product', lines, inside, total: factorial });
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
    // Digits as well as totals, where one line's settled cells give them away.
    const inLine = (a: readonly number[], at: number[]) => at.reduce((m, k) => m | bit(a[k]), 0);
    const settled = loose.filter((c) => inside.has(c)).map((c): Total['settled'][number] => ({ cells: [c], mask: masks[c], share: digits(masks[c])[0] }));
    let exact = lines.length === 1;
    const unknown: { cage: number; at: number[] }[] = [];
    for (let i = 0; i < cages.length; i++) {
      const at = cages[i].cells.flatMap((c, k) => (inside.has(c) ? [k] : []));
      if (!at.length) continue;
      if (!options[i].length) continue strip;
      const first = share(options[i][0], at);
      if (options[i].every((a) => share(a, at) === first)) {
        take(first);
        const mask = inLine(options[i][0], at);
        exact &&= options[i].every((a) => inLine(a, at) === mask);
        settled.push({ cells: at.map((k) => cages[i].cells[k]), mask, share: first, cage: options[i].length > 1 ? i : undefined });
      }
      else if (unknown.push({ cage: i, at }) > 2) continue strip;
    }
    if (!unknown.length || (target !== undefined && !unknown.some((u) => u.cage === target))) continue;
    const left = kind === 'sum' ? total - known : total / known;
    const rest = exact ? settled.reduce((m, x) => m & ~x.mask, fullMask(n)) : null;
    const mine = (a: readonly number[], at: number[]) => (rest === null ? share(a, at) : inLine(a, at));
    const whole = rest ?? left;
    const minus = (x: number) => (rest !== null ? rest & ~x : kind === 'sum' ? left - x : left / x);
    const shares = unknown.map((u) => new Set(options[u.cage].map((a) => mine(a, u.at))));
    const parts = unknown.map((u, i) => {
      const other = shares[1 - i] as Set<number> | undefined;
      return { cage: u.cage, at: u.at, keep: (a: readonly number[]) => {
        const x = mine(a, u.at);
        // Two cages must share the digits out between them, with none used twice.
        return other ? (rest === null || (x & ~rest) === 0) && other.has(minus(x)) : x === whole;
      } };
    });
    if (!parts.some((p) => (target === undefined || p.cage === target) && options[p.cage].some((a) => !p.keep(a)))) continue;
    yield { kind, lines, total, known, left, parts, rest, settled, options: options.slice(), cells: unknown.flatMap((u) => u.at.map((k) => cages[u.cage].cells[k])).sort((a, b) => a - b) };
  }
}

const join = (xs: (string | number)[], word = 'and') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const comma = (x: number) => String(x).replace(/\B(?=(\d{3})+$)/g, ',');
const set = (mask: number) => `{${digits(mask).join(', ')}}`;
const MAX_CASES = 4;

/**
 * Tells a total the way a person would work it out: the few digits the tighter cage can put in the line,
 * and for each of them what is left for the other cage and whether that works.
 */
export function totalText(n: number, t: Total, cages: readonly Cage[]): string {
  const names = (cs: Cell[]) => join(cs.map((c) => cellName(n, c)));
  const where = t.lines.length > 1 ? `${t.lines[0] < n ? 'Rows' : 'Columns'} ${join(t.lines.map((l) => (l % n) + 1))}` : lineName(n, t.lines[0]);
  const full = (c: Cage) => `the ${cageLabel(c)} cage at R${rowOf(n, c.cells[0]) + 1}C${colOf(n, c.cells[0]) + 1}`;
  const { rest } = t;
  if (rest === null) {
    const many = t.lines.length > 1;
    const sum = t.kind === 'sum';
    const why = sum ? `Every ${t.lines[0] < n ? 'row' : 'column'} holds 1 to ${n}, which ${many ? `makes ${t.total} for ${where} together` : `adds up to ${t.total}`}.`
      : `Every ${t.lines[0] < n ? 'row' : 'column'} holds 1 to ${n}, which multiplied together makes ${comma(t.total)}${many ? ` for ${where} together` : ''}.`;
    const single = t.settled.filter((x) => x.cage === undefined);
    const parts = [...(single.length ? [`the settled digits ${sum ? 'take' : 'make'} ${comma(single.reduce((x, y) => (sum ? x + y.share : x * y.share), sum ? 0 : 1))}`] : []),
      ...t.settled.filter((x) => x.cage !== undefined).map((x) => `${full(cages[x.cage!])} ${x.cells.length < cages[x.cage!].cells.length ? 'always puts' : 'takes'} ${x.share}${x.cells.length < cages[x.cage!].cells.length ? ' here' : ''}`)];
    return `${why}\nIn ${where}, ${parts.length > 4 ? `the other cells ${sum ? 'take' : 'make'} ${comma(t.known)} (${t.settled.filter((x) => x.cage !== undefined).map((x) => `${cageLabel(cages[x.cage!])} cage ${x.share}`).join(', ')}${single.length ? `, settled digits ${comma(single.reduce((x, y) => (sum ? x + y.share : x * y.share), sum ? 0 : 1))}` : ''})` : `${join(parts)}${parts.length > 1 ? `, ${comma(t.known)} in all` : ''}`}, so ${names(t.cells)} must ${t.cells.length > 1 ? `${sum ? 'add up' : 'multiply'} to` : 'be'} ${comma(t.left)}.`;
  }
  const taken = t.settled.flatMap((x) => x.cells).sort((a, b) => a - b);
  const have = t.settled.reduce((m, x) => m | x.mask, 0);
  const start = `In ${where}, ${have ? `${join(digits(have))} ${count(have) > 1 ? 'are' : 'is'} taken (${names(taken)}), so ${names(t.cells)} ${t.cells.length > 1 ? 'share' : 'must be'} ${join(digits(rest))}` : `${names(t.cells)} share ${join(digits(rest))}`}.`;
  if (t.parts.length < 2) return start;

  const cases = t.parts.map((p) => [...new Set(t.options[p.cage].map((a) => p.at.reduce((m, k) => m | bit(a[k]), 0)))].filter((m) => (m & ~rest) === 0).sort((a, b) => a - b));
  const lead = cases[0].length <= cases[1].length ? 0 : 1;
  const [mine, other] = [t.parts[lead], t.parts[1 - lead]];
  const [me, them] = [cages[mine.cage], cages[other.cage]];
  const cells = other.at.map((k) => them.cells[k]);
  const outside = them.cells.flatMap((c, k) => (other.at.includes(k) ? [] : [{ c, k }]));
  const out = names(outside.map((x) => x.c));
  const label = `${cageLabel(them)} cage`;
  /** What the outside cells come to in every arrangement that takes these digits here. */
  const follow = (m: number) => {
    const fits = t.options[other.cage].filter((a) => other.at.reduce((x, k) => x | bit(a[k]), 0) === m);
    const sum = digits(m).reduce((a, b) => a + b, 0);
    const adds = them.op === '+' && outside.length > 0;
    const need = them.target - sum;
    const same = outside.length === 1 && fits.length > 0 && fits.every((a) => a[outside[0].k] === fits[0][outside[0].k]);
    if (fits.length) return { ok: true, text: adds ? `Those add up to ${sum}, so ${out} ${outside.length > 1 ? `must add up to ${need}` : `is ${need}`}.` : same ? `Then ${out} is ${fits[0][outside[0].k]}.` : `That works for the ${label}.` };
    if (!adds) return { ok: false, text: `The ${label} can't be made that way.` };
    return { ok: false, text: need === 0 ? `Those already add up to ${sum}, with nothing left for ${out}. Impossible.`
      : need < 0 ? `Those add up to ${sum}, too much for the ${label}. Impossible.`
      : `Those add up to ${sum}, so ${out} would need ${need}${outside.length > 1 ? ' together' : ''}, which can't go there. Impossible.` };
  };
  const told = cases[lead].map((m) => ({ m, ...follow(rest & ~m) }));
  const left = told.filter((x) => x.ok).map((x) => set(x.m));
  const end = left.length && left.length <= MAX_CASES ? `\nSo ${full(me)} ${mine.at.length === me.cells.length ? 'is' : 'has'} ${join(left, 'or')}${mine.at.length === me.cells.length ? '' : ` in ${where}`}.` : '';
  const Me = `${full(me)[0].toUpperCase()}${full(me).slice(1)}`;
  if (told.length > MAX_CASES) return `${start}\n${Me} and ${full(them)} must split those digits between them, and most ways fail.${end}`;
  return `${start}\n${Me} can take only ${join(told.map((x) => set(x.m)), 'or')} of those.\n${told.map((x) => `If it takes ${set(x.m)}: ${names(cells)} ${cells.length > 1 ? 'get' : 'gets'} ${set(rest & ~x.m)}. ${x.text}`).join('\n')}${end}`;
}
