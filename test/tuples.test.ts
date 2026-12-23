import { describe, expect, it } from 'vitest';
import { arrangements, baseCombos, distinctCombos, satisfies } from '../src/engine/tuples';
import type { Op } from '../src/engine/types';

const cage = (cells: number[], op: Op, target: number) => ({ cells, op, target });

describe('combinations', () => {
  it("matches the brief's example: 7x7, two cells, 12+ is only {5,7}", () => {
    expect(distinctCombos(arrangements(7, cage([0, 1], '+', 12)))).toEqual([[5, 7]]);
  });
  it('subtraction and division work in either order', () => {
    expect(arrangements(7, cage([0, 1], '-', 6))).toEqual([[1, 7], [7, 1]]);
    expect(distinctCombos(arrangements(9, cage([0, 9], '÷', 4)))).toEqual([[1, 4], [2, 8]]);
    expect(satisfies([2, 8, 1], '÷', 4)).toBe(true);
    expect(satisfies([2, 9, 3], '-', 4)).toBe(true);
  });
  it('a straight cage never repeats a digit; an L may repeat off-line', () => {
    const straight = distinctCombos(arrangements(7, cage([0, 1, 2], '+', 5)));
    expect(straight).toEqual([]);
    // cells: R1C1, R2C1, R2C2. R1C1 and R2C2 do not share a line.
    expect(arrangements(7, cage([0, 7, 8], '+', 5))).toEqual(
      expect.arrayContaining([[1, 3, 1], [2, 1, 2]]),
    );
    expect(arrangements(7, cage([0, 7, 8], '+', 5))).toHaveLength(2);
  });
  it('a 2x2 block can hold two pairs on its diagonals', () => {
    expect(arrangements(9, cage([0, 1, 9, 10], '×', 5184))).toEqual([[8, 9, 9, 8], [9, 8, 8, 9]]);
  });
  it('agrees with plain counting for every op, target and shape on every size', () => {
    const shapes = (n: number) => [[0, 1], [0, 1, 2], [0, n, n + 1], [0, 1, n, n + 1], [0, 1, 2, n + 1]];
    for (const n of [7, 8, 9]) {
      for (const cells of shapes(n)) {
        const all: number[][] = [];
        const walk = (a: number[]) => {
          if (a.length === cells.length) return void all.push(a);
          for (let d = 1; d <= n; d++) {
            const bad = a.some((x, i) => {
              const [p, q] = [cells[i], cells[a.length]];
              return x === d && (p % n === q % n || Math.floor(p / n) === Math.floor(q / n));
            });
            if (!bad) walk([...a, d]);
          }
        };
        walk([]);
        for (const [op, targets] of [['+', [9, 14, 20]], ['×', [24, 36, 210]], ['-', [1, 3]], ['÷', [2, 3]]] as [Op, number[]][])
          for (const t of targets) {
            const expected = all.filter((a) => satisfies(a, op, t)).map(String).sort();
            expect(arrangements(n, cage(cells, op, t)).map(String).sort()).toEqual(expected);
          }
      }
    }
  });
  it('is cached', () => {
    expect(baseCombos(9, 4, '×', 216)).toBe(baseCombos(9, 4, '×', 216));
  });
});
