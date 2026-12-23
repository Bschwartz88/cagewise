import { useState } from 'react';
import { type GridSize, type Level, levelOf } from './engine/types';

export interface Prefs {
  /** Placing a digit clears it from the notes on its row and column. */
  tidy: boolean;
  sound: boolean;
  /** Desktop only: the coach panel is showing. */
  coach: boolean;
  /** The coach explains the words cell and cage until the player closes that. */
  glossary: boolean;
  /** The size and level the player wants picked by default; null until they choose. */
  usual: { n: GridSize; level: Level } | null;
}
const defaults: Prefs = { tidy: false, sound: true, coach: true, glossary: true, usual: null };
const KEY = 'cagewise.prefs.v1';

/** Reads stored settings, keeping only values the app knows. A bad size would leave the puzzle maker running for ever. */
export function readPrefs(text: string | null): Prefs {
  let p: Partial<Record<keyof Prefs, unknown>> | null = null;
  try { p = JSON.parse(text ?? 'null'); } catch { /* the defaults do */ }
  const flag = (k: 'tidy' | 'sound' | 'coach' | 'glossary') => (typeof p?.[k] === 'boolean' ? p[k] as boolean : defaults[k]);
  const u = p?.usual as Prefs['usual'] | undefined;
  const level = levelOf(u?.level);
  const usual = u && level && [7, 8, 9].includes(u.n) ? { n: u.n, level } : null;
  return { tidy: flag('tidy'), sound: flag('sound'), coach: flag('coach'), glossary: flag('glossary'), usual };
}

export function usePrefs() {
  const [prefs, set] = useState<Prefs>(() => {
    try { return readPrefs(localStorage.getItem(KEY)); } catch { return defaults; }
  });
  const change = (p: Partial<Prefs>) => {
    const next = { ...prefs, ...p };
    set(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* lasts until the page closes */ }
  };
  return [prefs, change] as const;
}
