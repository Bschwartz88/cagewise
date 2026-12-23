import { useState } from 'react';
import { cageLabel, cellName, colOf, rowOf } from '../engine/lines';
import { comboKey } from '../engine/tuples';
import { percent, type Analysis } from '../coach/analyze';

const status: Record<Analysis['verdict'], [string, 'sure' | 'if' | 'open' | 'bad']> = {
  solved: ['Complete', 'sure'], forced: ['Certain', 'sure'], digits: ['Certain', 'sure'],
  'forced-notes': ['If your notes are right', 'if'], 'digits-notes': ['If your notes are right', 'if'],
  lean: ['Lean only', 'open'], guess: ['Guess warning', 'open'],
  broken: ['Something is wrong', 'bad'], 'notes-clash': ['Check your notes', 'bad'],
};

function Shape({ n, a }: { n: number; a: Analysis }) {
  const rows = a.cage.cells.map((c) => rowOf(n, c));
  const cols = a.cage.cells.map((c) => colOf(n, c));
  const [r0, c0] = [Math.min(...rows), Math.min(...cols)];
  return (
    <div className="shape" role="list" aria-label="What each cell can hold">
      {a.cells.map((x) => (
        <div key={x.cell} role="listitem" className="shape-cell" style={{ gridRow: rowOf(n, x.cell) - r0 + 1, gridColumn: colOf(n, x.cell) - c0 + 1 }}>
          <span className="shape-name">{cellName(n, x.cell)}</span>
          {x.placed ? <span className="shape-placed">{x.placed}</span> : x.odds.length ? (
            <ul>
              {x.odds.slice(0, 4).map((o) => <li key={o.digit}><b>{o.digit}</b><span>{percent(Math.round(o.p * 100) / 100)}</span></li>)}
              {x.odds.length > 4 && <li className="more">+{x.odds.length - 4} more</li>}
            </ul>
          ) : <span className="shape-none">none</span>}
        </div>
      ))}
    </div>
  );
}

function Lines({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section>
      <h3>{title}</h3>
      <ul className="reasons">{items.map((t) => <li key={t}>{t}</li>)}</ul>
    </section>
  );
}

const COMBO_CAP = 24;

export function Coach({ n, a, step, onStep }: { n: number; a: Analysis; step: string | null; onStep: () => void }) {
  const [focus, setFocus] = useState(0);
  const [all, setAll] = useState(false);
  const [word, tone] = status[a.verdict];
  const alive = new Set(a.notesCombos.map(comboKey));
  const hard = new Set(a.hardCombos.map(comboKey));
  const rank = (s: number[]) => (alive.has(comboKey(s)) ? 0 : hard.has(comboKey(s)) ? 1 : 2);
  const combos = [...a.allCombos].sort((x, y) => rank(x) - rank(y));
  const shown = all ? combos : combos.slice(0, COMBO_CAP);
  const k = a.cage.cells.length;
  const openCells = a.cells.filter((c) => !c.placed).length;
  const lines = `${k} cell${k === 1 ? '' : 's'} from ${cellName(n, a.cage.cells[0])}`;

  return (
    <div className="coach">
      <header className="coach-head">
        <h2>{cageLabel(a.cage)} <span>{lines}</span></h2>
        <button type="button" className="btn" onClick={onStep}>Show a useful step</button>
      </header>

      {step && <div className="step" role="status"><h3>Useful step</h3><p>{step}</p></div>}

      <section className={`verdict tone-${tone}`} aria-live="polite" data-verdict={a.verdict}>
        <span className="tag">{word}</span>
        <p className="headline">{a.headline}</p>
        <p>{a.detail}</p>
      </section>

      {openCells > 0 && a.hardCombos.length > 0 && (
        <section>
          <div className="row-head">
            <h3>Digit odds</h3>
            {a.usesNotes && a.notesCombos.length > 0 && <p className="key"><span><i className="k-hard" />Hard math</span><span><i className="k-notes" />With your notes</span></p>}
          </div>
          <ol className="odds">
            {a.odds.map((o) => {
              const notes = a.usesNotes && a.notesCombos.length > 0;
              const p = notes ? o.leaning : o.hard;
              return (
                <li key={o.digit} className={`${o.hard === 0 ? 'zero' : ''} ${focus === o.digit ? 'on' : ''}`}>
                  <button type="button" aria-pressed={focus === o.digit} aria-label={`Digit ${o.digit}: ${percent(p)}${notes ? `, ${percent(o.hard)} on hard math` : ''}. Mark its combinations`} onClick={() => setFocus(focus === o.digit ? 0 : o.digit)}>
                    <b>{o.digit}</b>
                    <span className="track">
                      <span className="fill" style={{ width: `${p * 100}%` }} />
                      {notes && o.hard > 0 && <span className="tick" style={{ left: `${o.hard * 100}%` }} />}
                    </span>
                    <span className="hits">{o.hits} of {a.hardCombos.length}</span>
                    <span className="pct">{percent(p)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {openCells > 0 && k > 1 && a.hardCombos.length > 0 && <section><h3>Cell by cell</h3><Shape n={n} a={a} /></section>}

      {k > 1 && (
        <section>
          <div className="row-head"><h3>Combinations</h3><p className="key num">{a.notesCombos.length} of {a.allCombos.length} left</p></div>
          <ul className="combos">
            {shown.map((s) => {
              const state = rank(s);
              return (
                <li key={comboKey(s)} className={`${['live', 'by-notes', 'out'][state]} ${focus && s.includes(focus) ? 'on' : ''}`}>
                  {s.join(' ')}<span className="sr-only">{['', ', ruled out by your notes', ', ruled out'][state]}</span>
                </li>
              );
            })}
          </ul>
          {combos.length > COMBO_CAP && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${combos.length}`}</button>}
        </section>
      )}

      <Lines title="Hard math" items={a.hard} />
      <Lines title="From your notes" items={a.fromNotes} />
      <Lines title="Pencil-mark odds" items={a.leans} />
    </div>
  );
}
