export const bit = (d: number) => 1 << d;
export const fullMask = (n: number) => (1 << (n + 1)) - 2;
export const has = (mask: number, d: number) => (mask & (1 << d)) !== 0;
export function count(mask: number): number {
  let c = 0;
  for (let m = mask; m; m &= m - 1) c++;
  return c;
}
/** The digit of a one-digit mask. */
export const only = (mask: number) => 31 - Math.clz32(mask);
export function digits(mask: number): number[] {
  const out: number[] = [];
  for (let d = 1; d <= 9; d++) if (has(mask, d)) out.push(d);
  return out;
}
export const maskOf = (ds: Iterable<number>) => {
  let m = 0;
  for (const d of ds) m |= 1 << d;
  return m;
};
