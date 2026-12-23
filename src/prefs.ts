import { useState } from 'react';

export interface Prefs {
  /** Placing a digit clears it from the notes on its row and column. */
  tidy: boolean;
  sound: boolean;
  /** Desktop only: the coach panel is showing. */
  coach: boolean;
}
const defaults: Prefs = { tidy: false, sound: true, coach: true };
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
