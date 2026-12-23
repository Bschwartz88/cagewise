import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { cageLabel, cellName, colOf, rowOf } from '../engine/lines';
import { comboKey } from '../engine/tuples';
import type { Cell } from '../engine/types';
import { percent, type Analysis } from '../coach/analyze';
import { cellAnswer } from '../coach/cell';
import { explain } from '../coach/why';

/** Which percentage is being explained; no cell means the cage as a whole. */
interface Ask { digit: number; cell?: Cell }
interface Asking { ask: Ask; top: number; right: number }
interface AskProps { onPointerEnter: (e: PointerEvent) => void; onPointerLeave: () => void; onClick: (e: { currentTarget: Element }) => void }

const status: Record<Analysis['verdict'], [string, 'sure' | 'if' | 'open' | 'bad']> = {
  solved: ['Complete', 'sure'], forced: ['Certain', 'sure'], digits: ['Certain', 'sure'],
  'forced-notes': ['If your notes are right', 'if'], 'digits-notes': ['If your notes are right', 'if'],
  lean: ['Lean only', 'open'], guess: ['Guess warning', 'open'],
  broken: ['Something is wrong', 'bad'], 'notes-clash': ['Check your notes', 'bad'],
};

const ROW_CAP = 12;

/** The working behind one percentage. Hovering shows it; clicking keeps it open. */
function WhyCard({ n, a, on, pinned, onClose }: { n: number; a: Analysis; on: Asking; pinned: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const w = explain(n, a, on.ask.digit, on.ask.cell);
  useLayoutEffect(() => {
    const el = ref.current!;
    el.style.setProperty('--top', `${Math.max(12, Math.min(on.top - 40, window.innerHeight - el.offsetHeight - 12))}px`);
  });
  return createPortal(
    <div ref={ref} className={`why ${pinned ? 'pinned' : ''}`} role="region" aria-label={w.title} style={{ '--right': `${on.right}px` } as CSSProperties}>
      <div className="row-head"><h3>{w.title}</h3><b className="why-answer">{w.answer}</b></div>
      <ol>{w.lines.map((t) => <li key={t}>{t}</li>)}</ol>
      <table>
        <thead><tr>{a.cage.cells.map((c) => <th key={c}>{cellName(n, c)}</th>)}<th>{w.weighted ? 'Counts' : ''}</th></tr></thead>
        <tbody>
          {w.rows.slice(0, ROW_CAP).map((r) => (
            <tr key={r.digits.join('')} className={`${r.hit ? 'hit' : ''} ${r.live ? '' : 'out'}`}>
              {r.digits.map((d, k) => <td key={k} className={d === on.ask.digit && (on.ask.cell === undefined ? !a.cells[k].placed : on.ask.cell === a.cage.cells[k]) ? 'here' : ''}>{d}</td>)}
              <td className="count">{!r.live ? 'out by notes' : w.weighted ? r.weight.toFixed(2) : ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {w.rows.length > ROW_CAP && <p className="note">and {w.rows.length - ROW_CAP} more arrangements</p>}
      {pinned ? <button type="button" className="btn" onClick={onClose}>Close</button> : <p className="note">Click to keep this open.</p>}
    </div>, document.body);
}

function Shape({ n, a, cell, bind }: { n: number; a: Analysis; cell: Cell; bind: (ask: Ask) => AskProps }) {
  const rows = a.cage.cells.map((c) => rowOf(n, c));
  const cols = a.cage.cells.map((c) => colOf(n, c));
  const [r0, c0] = [Math.min(...rows), Math.min(...cols)];
  return (
    <div className="shape" role="list" aria-label="What each cell can hold">
      {a.cells.map((x) => {
        const cap = x.cell === cell ? 9 : 4;
        return (
          <div key={x.cell} role="listitem" className={`shape-cell ${x.cell === cell ? 'on' : ''}`} style={{ gridRow: rowOf(n, x.cell) - r0 + 1, gridColumn: colOf(n, x.cell) - c0 + 1 }}>
            <span className="shape-name">{cellName(n, x.cell)}</span>
            {x.placed ? <span className="shape-placed">{x.placed}</span> : x.odds.length ? (
              <ul>
                {x.odds.slice(0, cap).map((o) => (
                  <li key={o.digit}><button type="button" aria-label={`${o.digit} in ${cellName(n, x.cell)}: ${percent(o.p)}. Show why`} {...bind({ digit: o.digit, cell: x.cell })}><b>{o.digit}</b><span>{percent(Math.round(o.p * 100) / 100)}</span></button></li>
                ))}
                {x.odds.length > cap && <li className="more">+{x.odds.length - cap} more</li>}
              </ul>
            ) : <span className="shape-none">none</span>}
          </div>
        );
      })}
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

interface CoachProps { n: number; a: Analysis; cell: Cell; step: string | null; onStep: () => void; onStepDone: () => void }

export function Coach({ n, a, cell, step, onStep, onStepDone }: CoachProps) {
  const [pin, setPin] = useState<Asking | null>(null);
  const [hover, setHover] = useState<Asking | null>(null);
  const same = (x: Ask | undefined, y: Ask) => x?.digit === y.digit && x.cell === y.cell;
  const place = (ask: Ask, el: Element): Asking => ({
    ask, top: el.getBoundingClientRect().top,
    right: window.innerWidth - (el.closest('.side')?.getBoundingClientRect().left ?? window.innerWidth) + 12,
  });
  const bind = (ask: Ask): AskProps => ({
    onPointerEnter: (e) => { if (e.pointerType === 'mouse') setHover(place(ask, e.currentTarget)); },
    onPointerLeave: () => setHover(null),
    onClick: (e) => { setHover(null); setPin(same(pin?.ask, ask) ? null : place(ask, e.currentTarget)); },
  });
  const asked = hover ?? pin;
  // The board may have moved on since the question was asked.
  const canAsk = asked && a.fits.length > 0 && a.cells.some((c) => !c.placed && (asked.ask.cell === undefined || c.cell === asked.ask.cell));
  const focus = pin && pin.ask.cell === undefined ? pin.ask.digit : 0;
  const mine = cellAnswer(n, a, cell);
  const [all, setAll] = useState(false);
  const [word, tone] = status[a.verdict];
  const alive = new Set(a.notesCombos.map(comboKey));
  const hard = new Set(a.hardCombos.map(comboKey));
  const rank = (s: number[]) => (alive.has(comboKey(s)) ? 0 : hard.has(comboKey(s)) ? 1 : 2);
  const combos = [...a.allCombos].sort((x, y) => rank(x) - rank(y));
  const shown = all ? combos : combos.slice(0, COMBO_CAP);
  const k = a.cage.cells.length;
  const openCells = a.cells.filter((c) => !c.placed).length;
  const cage = `${cageLabel(a.cage)} cage`;

  return (
    <div className="coach">
      <header className="coach-head">
        <h2>{cellName(n, cell)} <span>in the {cage}{k > 1 ? `, ${k} cells` : ''}</span></h2>
        <button type="button" className="btn" onClick={onStep}>Show a useful step</button>
      </header>
      <p className="glossary">A <b>cell</b> is one square. A <b>cage</b> is the outlined group of cells that shares one target, here {cageLabel(a.cage)}.</p>

      {step && (
        <div className="step" role="status">
          <h3>Useful step</h3><p>{step}</p>
          <button type="button" className="btn" onClick={onStepDone}>Done, clear the highlight</button>
        </div>
      )}

      <section className={`verdict tone-${mine.tone}`} aria-live="polite" aria-label="This cell">
        <p className="about">This cell, {cellName(n, cell)} <span className="tag">{mine.tag}</span></p>
        <p className="headline">{mine.headline}</p>
        <p>{mine.detail}</p>
      </section>

      {k > 1 && (
        <section className={`verdict tone-${tone}`} aria-live="polite" aria-label="The whole cage" data-verdict={a.verdict}>
          <p className="about">The whole {cage}, {k === 2 ? 'both' : `all ${k}`} cells <span className="tag">{word}</span></p>
          <p className="headline">{a.headline}</p>
          <p>{a.detail}</p>
        </section>
      )}

      {k > 1 && openCells > 0 && a.hardCombos.length > 0 && (
        <section>
          <div className="row-head">
            <h3>Digits in the whole cage</h3>
            {a.usesNotes && a.notesCombos.length > 0 && <p className="key"><span><i className="k-hard" />Hard math</span><span><i className="k-notes" />With your notes</span></p>}
          </div>
          <p className="note hint-line">Share of the {a.fits.length} possible arrangement{a.fits.length === 1 ? '' : 's'} that use each digit. Point at a number to see why, or click to keep it open.</p>
          <ol className="odds">
            {a.odds.map((o) => {
              const notes = a.usesNotes && a.notesCombos.length > 0;
              const p = notes ? o.leaning : o.hard;
              return (
                <li key={o.digit} className={`${o.hard === 0 ? 'zero' : ''} ${focus === o.digit ? 'on' : ''}`}>
                  <button type="button" aria-pressed={focus === o.digit} {...bind({ digit: o.digit })} aria-label={`Digit ${o.digit}: ${percent(p)}${notes ? `, ${percent(o.hard)} on hard math` : ''}. Show why`}>
                    <b>{o.digit}</b>
                    <span className="track">
                      <span className="fill" style={{ width: `${p * 100}%` }} />
                      {notes && o.hard > 0 && <span className="tick" style={{ left: `${o.hard * 100}%` }} />}
                    </span>
                    <span className="hits">{o.hits} of {a.fits.length}</span>
                    <span className="pct">{percent(p)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {openCells > 0 && k > 1 && a.hardCombos.length > 0 && <section><h3>Cell by cell</h3><Shape n={n} a={a} cell={cell} bind={bind} /></section>}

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
      {asked && canAsk && <WhyCard n={n} a={a} on={asked} pinned={!hover && !!pin} onClose={() => setPin(null)} />}
    </div>
  );
}
