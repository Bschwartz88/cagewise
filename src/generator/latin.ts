import { type Rng, shuffle } from './random';

/** Builds the square one row at a time; each row is a random matching of columns to unused digits. */
export function latinSquare(n: number, r: Rng): number[] {
  const used = Array.from({ length: n }, () => new Set<number>());
  const out: number[] = [];
  for (let row = 0; row < n; row++) {
    const choices = used.map((u) => shuffle(r, Array.from({ length: n }, (_, i) => i + 1).filter((d) => !u.has(d))));
    const owner = new Map<number, number>();
    const seat = (col: number, tried: Set<number>): boolean =>
      choices[col].some((d) => {
        if (tried.has(d)) return false;
        tried.add(d);
        const other = owner.get(d);
        if (other !== undefined && !seat(other, tried)) return false;
        owner.set(d, col);
        return true;
      });
    for (const col of shuffle(r, Array.from({ length: n }, (_, i) => i))) seat(col, new Set());
    const line: number[] = Array(n).fill(0);
    owner.forEach((col, d) => {
      line[col] = d;
      used[col].add(d);
    });
    out.push(...line);
  }
  return out;
}
