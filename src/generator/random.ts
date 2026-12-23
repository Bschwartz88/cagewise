export type Rng = () => number;
/** Small seeded generator (mulberry32), so any puzzle can be made again from its seed. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const int = (r: Rng, max: number) => Math.floor(r() * max);
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[int(r, xs.length)];
export function shuffle<T>(r: Rng, xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = int(r, i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function weighted<T>(r: Rng, xs: readonly (readonly [T, number])[]): T {
  let at = r() * xs.reduce((s, [, w]) => s + w, 0);
  for (const [x, w] of xs) if ((at -= w) < 0) return x;
  return xs[xs.length - 1][0];
}
