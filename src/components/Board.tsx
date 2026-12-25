import { memo, useEffect, useRef, type CSSProperties } from 'react';
import { digits } from '../engine/bits';
import { aligned, cageLabel, cellName } from '../engine/lines';
import type { Game } from '../game';

/** Wall segments between cages, in cell units, joined so corners meet. */
function walls(n: number, home: number[]) {
  let thick = '';
  let thin = '';
  for (let r = 0; r < n; r++)
    for (let c = 0; c < n; c++) {
      const i = r * n + c;
      if (c < n - 1) {
        const d = `M${c + 1} ${r}v1`;
        if (home[i] !== home[i + 1]) thick += d;
        else thin += d;
      }
      if (r < n - 1) {
        const d = `M${c} ${r + 1}h1`;
        if (home[i] !== home[i + n]) thick += d;
        else thin += d;
      }
    }
  return { thick, thin };
}

interface Props {
  game: Game;
  bad: { cells: Set<number>; cages: Set<number> };
  hint: Set<number>;
  won: boolean;
  onPick: (cell: number, add: boolean) => void;
  onOpenCoach: () => void;
  /** Empties the selected cell. Absent once the puzzle is solved. */
  onRemove?: () => void;
}

export const BoardView = memo(function BoardView({ game, bad, hint, won, onPick, onOpenCoach, onRemove }: Props) {
  const { puzzle, values, notes, selected, extra, wrong } = game;
  const { n, cages } = puzzle;
  const home: number[] = [];
  cages.forEach((c) => c.cells.forEach((x) => (home[x] = c.id)));
  const { thick, thin } = walls(n, home);
  const last = useRef({ cage: -1, time: 0 });
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Follow the selection with focus only when focus is already on the board.
    if (root.current?.contains(document.activeElement)) root.current.querySelector<HTMLElement>(`[data-cell="${selected}"]`)?.focus();
  }, [selected]);

  const pick = (i: number, add: boolean, pointer: boolean) => {
    if (add) return onPick(i, true);
    const now = performance.now();
    const double = last.current.cage === home[i] && now - last.current.time < 350;
    last.current = { cage: home[i], time: now };
    if (double) onOpenCoach();
    // Only a cell that was already selected gives up its digit, so clicking around to read the coach is safe.
    else if (pointer && i === selected && !extra.length && values[i] && onRemove) return onRemove();
    onPick(i, false);
  };

  return (
    <div className={`board ${won ? 'is-won' : ''}`} ref={root} role="grid" aria-multiselectable="true" aria-label={`${n} by ${n} puzzle`} style={{ '--n': n } as CSSProperties}>
      {Array.from({ length: n }, (_, r) => (
        <div role="row" className="contents" key={r}>
          {Array.from({ length: n }, (_, k) => {
            const i = r * n + k;
            const cage = cages[home[i]];
            const v = values[i];
            const first = cage.cells[0] === i;
            const ds = digits(notes[i]);
            const state = [
              i === selected ? 'is-selected' : extra.includes(i) ? 'is-extra' : home[i] === home[selected] ? 'in-cage' : aligned(n, i, selected) ? 'in-line' : '',
              bad.cells.has(i) ? 'is-bad' : '', wrong.includes(i) ? 'is-wrong' : '', hint.has(i) ? 'is-hint' : '',
            ].join(' ');
            const label = [
              cellName(n, i), v ? `digit ${v}` : 'empty', !v && ds.length ? `notes ${ds.join(' ')}` : '', `cage ${cageLabel(cage)}`,
              bad.cells.has(i) ? 'repeats in its line' : '', wrong.includes(i) ? 'wrong' : '',
            ].filter(Boolean).join(', ');
            return (
              <button key={i} type="button" role="gridcell" data-cell={i} data-cage={cage.id} className={`cell ${state}`} aria-label={label} aria-selected={i === selected || extra.includes(i)} tabIndex={i === selected ? 0 : -1} onClick={(e) => pick(i, e.shiftKey, e.detail > 0)}
                style={won ? { '--wait': `${(Math.abs(r - Math.floor(selected / n)) + Math.abs(k - (selected % n))) * 70}ms` } as CSSProperties : undefined}>
                {first && <span className={`target ${bad.cages.has(cage.id) ? 'is-bad' : ''}`}>{cageLabel(cage)}</span>}
                {v ? <span className="digit">{v}</span> : ds.length > 0 && (
                  <span className="notes">
                    {ds.map((d) => <i key={d} style={{ gridArea: `${Math.ceil(d / 3)} / ${((d - 1) % 3) + 1}` }}>{d}</i>)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
      <svg className="walls" viewBox={`0 0 ${n} ${n}`} preserveAspectRatio="none" aria-hidden="true">
        <path className="thin" d={thin} />
        <path className="thick" d={thick} />
      </svg>
    </div>
  );
});
