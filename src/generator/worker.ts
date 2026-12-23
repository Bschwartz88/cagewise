import type { GridSize, Level } from '../engine/types';
import { generatePuzzle } from './generate';

self.onmessage = (e: MessageEvent<{ n: GridSize; level: Level }>) => self.postMessage(generatePuzzle(e.data.n, e.data.level));
