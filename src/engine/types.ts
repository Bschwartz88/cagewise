export type GridSize = 7 | 8 | 9;
export type Op = '+' | '-' | '×' | '÷' | '=';
export const levels = ['medium', 'hard', 'expert'] as const;
export type Level = (typeof levels)[number];
/** Reads a stored level. Easy was a level once and now opens as Medium; anything unknown is refused. */
export const levelOf = (x: unknown): Level | null => (x === 'easy' ? 'medium' : levels.find((l) => l === x) ?? null);

/** Index of a cell: row * n + column. */
export type Cell = number;

export interface Cage {
  id: number;
  cells: Cell[];
  op: Op;
  target: number;
}

export interface Grid {
  n: GridSize;
  cages: Cage[];
}

export interface Puzzle extends Grid {
  id: string;
  level: Level;
  solution: number[];
}

/** One bitmask per cell; bit d is set when digit d is noted. */
export type PencilMarks = number[];

export interface Board {
  /** 0 means empty. */
  values: number[];
  notes: PencilMarks;
}
