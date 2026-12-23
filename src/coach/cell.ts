import { count, digits, only } from '../engine/bits';
import { cellName } from '../engine/lines';
import { joinWords } from '../engine/logic';
import type { Cell } from '../engine/types';
import { braces, percent, type Analysis } from './analyze';

export interface CellAnswer { tone: 'sure' | 'if' | 'open' | 'bad'; tag: string; headline: string; detail: string }

/** What the coach can say about one cell, as opposed to its whole cage. */
export function cellAnswer(n: number, a: Analysis, cell: Cell): CellAnswer {
  const c = a.cells.find((x) => x.cell === cell)!;
  const name = `The ${cellName(n, cell)} cell`;
  if (c.placed) return { tone: 'open', tag: 'Filled in', headline: `${name} holds ${c.placed}`, detail: 'Check compares it with the solution.' };
  if (!c.hardMask) return { tone: 'bad', tag: 'Something is wrong', headline: `Nothing fits the ${cellName(n, cell)} cell`, detail: 'A digit already on the board must be wrong.' };
  if (count(c.hardMask) === 1)
    return { tone: 'sure', tag: 'Certain', headline: `${name} is ${only(c.hardMask)}`, detail: 'Hard math: no other digit fits this cell.' };
  const hard = digits(c.hardMask);
  if (!c.odds.length)
    return { tone: 'bad', tag: 'Check your notes', headline: `${name} can be ${joinWords(hard, 'or')}`, detail: "That is hard math alone. The notes in this cage or on its lines can't all be right." };
  if (c.odds.length === 1)
    return { tone: 'if', tag: 'If your notes are right', headline: `${name} is ${c.odds[0].digit}`, detail: `Hard math alone still allows ${braces(hard)}.` };
  const left = c.odds.map((o) => o.digit).sort((x, y) => x - y);
  const [top, second] = c.odds;
  const lead = top.p - second.p > 0.0005 ? `${top.digit} is the likeliest at ${percent(top.p)}, but that isn't proof.` : 'No digit is ahead of the rest.';
  return {
    tone: 'open', tag: 'Not settled', headline: `${name} can be ${joinWords(left, 'or')}`,
    detail: `${left.length < hard.length ? `That counts your notes; hard math alone allows ${braces(hard)}. ` : ''}${lead}`,
  };
}
