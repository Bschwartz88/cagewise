import { useState } from 'react';
import type { GridSize, Level } from './engine/types';

export interface Prefs {
  /** Placing a digit clears it from the notes on its row and column. */
  tidy: boolean;
  sound: boolean;
  /** Desktop only: the coach panel is showing. */
  coach: boolean;
  /** The size and level the player wants picked by default; null until they choose. */
  usual: { n: GridSize; level: Level } | null;
}
const defaults: Prefs = { tidy: false, sound: true, coach: true, usual: null };
const KEY = 'cagewise.prefs.v1';

export function usePrefs() {
  const [prefs, set] = useState<Prefs>(() => {
    try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return defaults; }
  });
  const change = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    set(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* lasts until the page closes */ }
  };
  return [prefs, change] as const;
}
