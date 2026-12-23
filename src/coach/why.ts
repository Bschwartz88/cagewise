import { count, digits } from '../engine/bits';
import { cellName, lineName, linesOf } from '../engine/lines';
import type { Cell } from '../engine/types';
import { braces, percent, type Analysis } from './analyze';

export interface Why {
  title: string;
  answer: string;
  lines: string[];
  /** The arrangements behind the number; the ones that count come first. */
  rows: { digits: number[]; hit: boolean; live: boolean; weight: number }[];
  /** True when notes elsewhere make some arrangements count for less than others. */
  weighted: boolean;
}

const round = (x: number) => String(Math.round(x * 1000) / 1000);
const ways = (k: number) => `${k} arrangement${k === 1 ? '' : 's'}`;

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
  const weighted = live.some((r) => r.weight < 0.9995);
  const sum = (list: typeof rows) => list.reduce((s, r) => s + r.weight, 0);
  const share = live.length ? sum(live.filter((r) => r.hit)) / sum(live) : hits / rows.length;
  const does = (k: number) => `${k} of them ${at >= 0 ? `${k === 1 ? 'puts' : 'put'} ${digit} in ${cellName(n, cell!)}` : `${k === 1 ? 'uses' : 'use'} ${digit}`}`;
  const lines = [`Hard math allows ${ways(rows.length)} of digits in this cage's open cells. ${does(hits)}: ${hits} ÷ ${rows.length} = ${percent(hits / rows.length)}.`];
  if (live.length && live.length < rows.length)
    lines.push(`Your notes rule out ${rows.length - live.length} of the ${rows.length}. ${live.length} ${live.length === 1 ? 'is' : 'are'} left, and ${does(liveHits)}: ${liveHits} ÷ ${live.length} = ${percent(liveHits / live.length)}.`);
  if (weighted) {
    lines.push('Notes in other cages then count against some arrangements. If a cell on the same row or column is noted with 2 digits, it has a 1 in 2 claim on each of them, so using one here counts half as much. With 3 digits, it counts two thirds.');
    // Work one row through in full, the simplest one, so every number in the table can be checked the same way.
    const factsOf = (r: typeof rows[number]) => a.claims.filter((c) => r.digits[a.cage.cells.indexOf(c.cell)] === c.digit);
    const row = live.filter((r) => r.hit && r.weight < 0.9995).sort((x, y) => factsOf(x).length - factsOf(y).length)[0];
    if (row) {
      const facts = factsOf(row);
      lines.push(`Take the row ${row.digits.join(' ')}. ${facts.map((c) => {
        const line = linesOf(n, c.rival).find((l) => linesOf(n, c.cell).includes(l))!;
        const k = Math.max(2, count(c.mask));
        return `${cellName(n, c.rival)} in ${lineName(n, line)} is noted ${braces(digits(c.mask))}, so ${c.digit} in ${cellName(n, c.cell)} counts × ${k - 1}/${k}.`;
      }).join(' ')} ${facts.length > 1 ? 'Multiplied together, the' : 'The'} row counts ${row.weight.toFixed(2)}.`);
    } else if (share > 0 && share < 1) lines.push(`No other cell's notes compete with the rows that count here, but they do with the others, which moves the share.`);
    lines.push(`Adding up the rows with ${digit}, then all rows: ${round(sum(live.filter((r) => r.hit)))} ÷ ${round(sum(live))} = ${percent(share)}.`);
  }
  return { title: at >= 0 ? `Why ${digit} in ${cellName(n, cell!)}` : `Why ${digit} anywhere in this cage`, answer: percent(share), lines, rows, weighted };
}
