import type { GameRecord } from '../record';

interface Props { title: string; line: string; time: string; r: GameRecord; saveFailed: boolean; onClose: () => void; onNew: () => void }

export function Win({ title, line, time, r, saveFailed, onClose, onNew }: Props) {
  const facts: [string, string | number][] = [['Time', time], ['Wrong digits', r.wrong], ['Tips', r.tips]];
  return (
    <section className="win" role="status" aria-label="Puzzle solved">
      <h2>{title}</h2>
      <p>{line}</p>
      <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {saveFailed && <p className="note">This game couldn't be saved to your history.</p>}
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>See the board</button>
        <button type="button" className="btn primary" onClick={onNew}>Next puzzle</button>
      </div>
    </section>
  );
}
