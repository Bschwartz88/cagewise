import type { CSSProperties } from 'react';
import { noting, type Action, type Game } from '../game';
import { Icon } from './Icons';

export function Pad({ game, dispatch, onAnalyze }: { game: Game; dispatch: (a: Action) => void; onAnalyze?: () => void }) {
  const { n } = game.puzzle;
  const { values, pencil } = game;
  const asNote = noting(game);
  return (
    <div className={`pad n${n}`} role="group" aria-label="Number pad" style={{ '--n': n, '--cols': n === 7 ? 4 : 5 } as CSSProperties}>
      {Array.from({ length: n }, (_, i) => i + 1).map((d) => {
        const done = values.filter((v) => v === d).length >= n;
        return <button key={d} type="button" className={`key-digit ${asNote ? 'as-note' : ''} ${done ? 'done' : ''}`} aria-label={`${asNote ? 'Note' : 'Place'} ${d}${done ? ', all placed' : ''}`} onClick={() => dispatch({ type: 'digit', digit: d })}>{d}</button>;
      })}
      <button type="button" className="key-tool erase" aria-label="Erase" onClick={() => dispatch({ type: 'erase' })}><Icon name="erase" size={20} /></button>
      <div className="tools">
        <button type="button" className="key-tool" aria-pressed={pencil} onClick={() => dispatch({ type: 'pencil' })}><Icon name="pencil" />Pencil</button>
        <button type="button" className="key-tool" disabled={!asNote} title="Note every digit in the selected cells (A)" onClick={() => dispatch({ type: 'all-notes' })}>All notes</button>
        <button type="button" className="key-tool" disabled={!game.past.length} onClick={() => dispatch({ type: 'undo' })}><Icon name="undo" />Undo</button>
        {onAnalyze && <button type="button" className="key-tool primary" onClick={onAnalyze}>Analyze cage</button>}
      </div>
    </div>
  );
}
