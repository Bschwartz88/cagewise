import { useEffect, useRef, useState } from 'react';
import { allGames } from '../history';
import type { Prefs } from '../prefs';
import { type GameRecord, toCsv } from '../record';

const switches: ['tidy' | 'sound', string, string][] = [
  ['tidy', 'Clear notes when I place a digit', 'Removes that digit from notes on the same row and column. Off, your notes stay as you wrote them.'],
  ['sound', 'Play a chime when a puzzle is solved', ''],
];

interface Props { open: boolean; prefs: Prefs; onChange: (p: Partial<Prefs>) => void; onClose: () => void }

export function Settings({ open, prefs, onChange, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [games, setGames] = useState<GameRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) {
      d.showModal();
      setFailed(false);
      allGames().then(setGames, () => setFailed(true));
    } else if (!open && d.open) d.close();
  }, [open]);
  const save = () => {
    const url = URL.createObjectURL(new Blob([toCsv(games!)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cagewise-games.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const k = games?.length ?? 0;
  return (
    <dialog ref={ref} className="dialog" aria-labelledby="settings-title" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <form onSubmit={(e) => { e.preventDefault(); onClose(); }}>
        <h2 id="settings-title">Settings</h2>
        <div className="switches">
          {switches.map(([id, name, what]) => (
            <label key={id}><input type="checkbox" checked={prefs[id]} onChange={(e) => onChange({ [id]: e.target.checked })} /><span><b>{name}</b>{what && <span className="note">{what}</span>}</span></label>
          ))}
        </div>
        <fieldset>
          <legend>Game history</legend>
          <p className="note">{failed ? "Couldn't read the saved games." : `${k} solved game${k === 1 ? '' : 's'} saved in this browser. Nothing is sent anywhere.`}</p>
        </fieldset>
        <div className="actions">
          <button type="button" className="btn" disabled={!k} onClick={save}>Save as spreadsheet</button>
          <button type="submit" className="btn primary">Close</button>
        </div>
      </form>
    </dialog>
  );
}
