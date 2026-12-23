import { generatePuzzle } from '../src/generator/generate';
import type { GridSize, Level } from '../src/engine/types';
const [n, level, ms] = [Number(process.argv[2]) as GridSize, process.argv[3] as Level, Number(process.argv[4] ?? 6000)];
const t: number[] = []; const cages: number[] = []; const ops: Record<string, number> = {};
for (let s = 1, end = Date.now() + ms; Date.now() < end; s++) {
  const a = performance.now(); const p = generatePuzzle(n, level, s); t.push(performance.now() - a);
  cages.push(p.cages.filter((c) => c.cells.length === 1).length);
  for (const c of p.cages) { const k = c.op + c.cells.length; ops[k] = (ops[k] ?? 0) + 1; }
}
t.sort((a, b) => a - b);
console.log(n, level, 'made', t.length, 'median', Math.round(t[t.length >> 1]), 'p95', Math.round(t[Math.floor(t.length * 0.95)]), 'max', Math.round(t[t.length - 1]), 'singles', (cages.reduce((a, b) => a + b, 0) / cages.length).toFixed(1), JSON.stringify(ops));
