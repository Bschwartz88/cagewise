export type GridSize = 7 | 8 | 9;
export type Op = '+' | '-' | '×' | '÷' | '=';
export type Level = 'easy' | 'medium' | 'hard';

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
