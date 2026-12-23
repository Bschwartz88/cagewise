import { useEffect, useRef, useState } from 'react';
import type { GridSize, Level } from '../engine/types';

const levels: [Level, string, string][] = [
  ['medium', 'Medium', 'Cage combinations, cage claims and pencil pairs'],
  ['hard', 'Hard', 'Adds triples, hidden pairs and line claims'],
  ['expert', 'Expert', 'Adds X-wings, groups of four and row totals'],
];

interface Props { open: boolean; n: GridSize; level: Level; replacing: boolean; /** No game yet: the dialog opens the visit. */ first?: boolean; usual: { n: GridSize; level: Level } | null; onClose: () => void; onStart: (n: GridSize, level: Level, makeUsual: boolean) => void }

export function NewPuzzle({ open, n, level, replacing, first = false, usual, onClose, onStart }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState(n);
  const [lv, setLv] = useState(level);
  const [keep, setKeep] = useState(first);
  const isUsual = usual?.n === size && usual.level === lv;
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) {
      setSize(n);
      setLv(level);
      setKeep(first);
      d.showModal();
      d.querySelector<HTMLElement>(`[name=size][value='${n}']`)?.focus();
    } else if (!open && d.open) d.close();
  }, [open, n, level, first]);
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="new-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <form onSubmit={(e) => { e.preventDefault(); onStart(size, lv, keep); }}>
        <h2 id="new-title">{first ? 'Choose a puzzle' : 'New puzzle'}</h2>
        <fieldset>
          <legend>Size</legend>
          <div className="segments">
            {([7, 8, 9] as const).map((s) => (
              <label key={s}><input type="radio" name="size" value={s} checked={size === s} onChange={() => setSize(s)} /><span>{s}×{s}</span></label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Level</legend>
          {levels.map(([id, name, what]) => (
            <label key={id} className="level"><input type="radio" name="level" checked={lv === id} onChange={() => setLv(id)} /><span><b>{name}</b>{what}</span></label>
          ))}
        </fieldset>
        {isUsual ? <p className="note">This is your default. Every visit starts with it.</p>
          : <label className="keep"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>Make {size}×{size} {levels.find(([id]) => id === lv)![1]} my default</span></label>}
        <p className="note">Every puzzle has one solution and can be finished without guessing.{replacing ? ' Starting a new one replaces the puzzle on the board.' : ''}</p>
        <div className="actions">
          {!first && <button type="button" className="btn" onClick={onClose}>Cancel</button>}
          <button type="submit" className="btn primary">Start puzzle</button>
        </div>
      </form>
    </dialog>
  );
}
