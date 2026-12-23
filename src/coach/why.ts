import { count, digits } from '../engine/bits';
import { cellName } from '../engine/lines';
import type { Cell } from '../engine/types';
import { braces, percent, taken, type Analysis } from './analyze';

export interface Why {
  title: string;
  answer: string;
  lines: string[];
  /** The arrangements behind the number; the ones that count come first. */
  rows: { digits: number[]; hit: boolean; live: boolean; weight: number }[];
  /** True when notes elsewhere make some arrangements count for less than others. */
  weighted: boolean;
}

/** One precision for the table and the sums made from it. */
export const weightText = (x: number) => x.toFixed(3);

/** Weights matter only when they differ: if every row counts the same, the plain share is already right. */
export const unevenly = (rows: { live: boolean; weight: number }[]) => {
  const live = rows.filter((r) => r.live);
  return live.some((r) => Math.abs(r.weight - live[0].weight) > 0.0005);
};

/** Shows the working behind one percentage: a digit in one cell, or anywhere in the cage. */
export function explain(n: number, a: Analysis, digit: number, cell?: Cell): Why {
  const at = cell === undefined ? -1 : a.cage.cells.indexOf(cell);
  const open = a.cells.flatMap((c, k) => (c.placed ? [] : [k]));
  const isHit = (ds: number[]) => (at >= 0 ? ds[at] === digit : open.some((k) => ds[k] === digit));
  const rows = a.fits.map((f) => ({ digits: f.digits, live: f.live, weight: f.weight, hit: isHit(f.digits) }))
    .sort((x, y) => Number(y.hit) - Number(x.hit) || Number(y.live) - Number(x.live) || y.weight - x.weight);
  const live = rows.filter((r) => r.live);
  const hits = rows.filter((r) => r.hit).length;
  const liveHits = live.filter((r) => r.hit).length;
  const weighted = unevenly(live);
  const sum = (list: typeof rows) => list.reduce((s, r) => s + r.weight, 0);
  const share = live.length ? sum(live.filter((r) => r.hit)) / sum(live) : hits / rows.length;
  const ratio = (x: number, y: number) => `${x}/${y} (${percent(x / y)})`;

  const chain = [`Hard math: ${ratio(hits, rows.length)}`];
  if (live.length && live.length < rows.length) chain.push(`After notes: ${ratio(liveHits, live.length)}`);
  if (weighted) chain.push(`Weighted: ${weightText(sum(live.filter((r) => r.hit)))} / ${weightText(sum(live))} = ${percent(share)}`);
  const lines = [`${chain.join(' → ')}.`];
  if (weighted) {
    // Work one row through in full, the simplest one, so every number in the table can be checked the same way.
    const factors = (r: (typeof rows)[number]) => a.rivals.filter((x) => taken(x, r.digits));
    const row = live.filter((r) => r.weight < 0.9995).sort((x, y) => Number(y.hit) - Number(x.hit) || factors(x).length - factors(y).length)[0];
    lines.push(`Example (${row.digits.join(' ')}): ${factors(row).map((x) => {
      const k = count(x.mask);
      return `×${k - count(taken(x, row.digits))}/${k} (${cellName(n, x.cell)} ${braces(digits(x.mask))})`;
    }).join(' ')} = ${weightText(row.weight)}. Each × is the share of that cell's notes the row leaves free.`);
  }
  return { title: at >= 0 ? `Why ${digit} in ${cellName(n, cell!)}` : `Why ${digit} anywhere in this cage`, answer: percent(share), lines, rows, weighted };
}
