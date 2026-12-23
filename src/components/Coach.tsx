import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { cageLabel, cellName, colOf, rowOf } from '../engine/lines';
import { comboKey } from '../engine/tuples';
import { digits, fullMask } from '../engine/bits';
import { joinWords } from '../engine/logic';
import type { Cell } from '../engine/types';
import { percent, type Analysis } from '../coach/analyze';
import { cageDetail, cellAnswer } from '../coach/cell';
import { whyNot, wrongNotes } from '../coach/cannot';
import { whyNoCombo } from '../coach/facts';
import { explain, unevenly, weightText } from '../coach/why';
import { Icon } from './Icons';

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
              <td className="count">{!r.live ? 'out by notes' : w.weighted ? weightText(r.weight) : ''}</td>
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
                  <li key={o.digit}><button type="button" aria-label={`${o.digit} in ${cellName(n, x.cell)}: ${percent(o.p)}. Show why`} {...bind({ digit: o.digit, cell: x.cell })}><b>{o.digit}</b><span>{percent(o.p)}</span></button></li>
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

const NOTE_CAP = 4;

/** Why a digit the player may expect isn't on offer. */
function WhyNot({ n, a, cell, notes, told }: { n: number; a: Analysis; cell: Cell; notes: readonly number[]; /** The proofs already on screen above. */ told: string }) {
  const [all, setAll] = useState(false);
  const [rest, setRest] = useState(false);
  const wrong = wrongNotes(n, a, notes, cell);
  const me = a.cells.find((c) => c.cell === cell)!;
  const others = me.placed || !me.hardMask ? [] : digits(fullMask(n) & ~me.hardMask & ~notes[cell])
    .flatMap((digit) => { const reason = whyNot(n, a, cell, digit); return reason ? [{ digit, reason }] : []; });
  // Digits that fail for the same reason are told together.
  const groups = [...new Set(others.map((o) => o.reason))].map((reason) => ({ reason, digits: others.filter((o) => o.reason === reason).map((o) => o.digit) }));
  if (!wrong.length && !others.length) return null;
  return (
    <section className="whynot" aria-label="Why not">
      {wrong.length > 0 && (
        <>
          <h3>Notes to cross off in this cage</h3>
          <ul className="reasons">{(all ? wrong : wrong.slice(0, NOTE_CAP)).map((w) => <li key={`${w.cell}:${w.digit}`}><b>{w.digit} in {cellName(n, w.cell)}.</b> {w.reason}</li>)}</ul>
          {wrong.length > NOTE_CAP && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${wrong.length}`}</button>}
        </>
      )}
      {others.length > 0 && (
        <>
          <button type="button" className="link" aria-expanded={rest} onClick={() => setRest(!rest)}>Why can't {cellName(n, cell)} be {joinWords(others.map((o) => o.digit), 'or')}?</button>
          {rest && <ul className="reasons">{groups.map((g) => <li key={g.reason}><b>{joinWords(g.digits)}.</b> {told.includes(g.reason) ? 'The proof above rules this out.' : g.reason}</li>)}</ul>}
        </>
      )}
    </section>
  );
}

const COMBO_CAP = 24;

interface CoachProps { n: number; a: Analysis; cell: Cell; notes: readonly number[]; /** Whether the words cell and cage are explained. */ glossary: boolean; onGlossary: (on: boolean) => void; /** What the cell's row and column have left. */ budgets: string[]; step: string | null; onStep: () => void; onStepDone: () => void }

export function Coach({ n, a, cell, notes, glossary, onGlossary, budgets, step, onStep, onStepDone }: CoachProps) {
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
  const [out, setOut] = useState('');
  const [word, tone] = status[a.verdict];
  const alive = new Set(a.notesCombos.map(comboKey));
  const hard = new Set(a.hardCombos.map(comboKey));
  const rank = (s: number[]) => (alive.has(comboKey(s)) ? 0 : hard.has(comboKey(s)) ? 1 : 2);
  const combos = [...a.allCombos].sort((x, y) => rank(x) - rank(y));
  const shown = all ? combos : combos.slice(0, COMBO_CAP);
  const outSet = combos.find((s) => comboKey(s) === out);
  const whyOut = outSet && whyNoCombo(n, a.facts, outSet);
  const k = a.cage.cells.length;
  const openCells = a.cells.filter((c) => !c.placed).length;
  const cage = `${cageLabel(a.cage)} cage`;
  const counted = a.usesNotes && a.notesCombos.length > 0;
  const ways = counted ? a.fits.filter((f) => f.live).length : a.fits.length;
  // The digit whose two percentages differ most shows best what each panel measures.
  const own = a.cells.find((c) => c.cell === cell)!;
  const gap = (own.placed ? [] : a.odds)
    .map((o) => ({ digit: o.digit, own: own.odds.find((x) => x.digit === o.digit)?.p ?? 0, whole: o.leaning }))
    .reduce<{ digit: number; own: number; whole: number } | null>((x, y) => (y.whole - y.own > (x ? x.whole - x.own : 0.005) ? y : x), null);

  return (
    <div className="coach">
      <header className="coach-head">
        <h2>{cellName(n, cell)} <span>in the {cage}</span></h2>
        <button type="button" className="icon-btn" aria-expanded={glossary} aria-label="What cell and cage mean" title="What cell and cage mean" onClick={() => onGlossary(!glossary)}><Icon name="help" /></button>
        <button type="button" className="btn" onClick={onStep}>Show a useful step</button>
      </header>
      {glossary && (
        <p className="glossary">A <b>cell</b> is one square. A <b>cage</b> is the outlined group of cells that shares one target, here {cageLabel(a.cage)}.
          {gap && <> For example, {gap.digit} is somewhere in this cage {percent(gap.whole)} of the time, but in the {cellName(n, cell)} cell itself {gap.own ? `only ${percent(gap.own)}` : 'never'}.</>}
          {' '}<button type="button" className="link" onClick={() => onGlossary(false)}>Got it</button>
        </p>
      )}

      {step && (
        <div className="step" role="status">
          <h3>Useful step</h3><p>{step}</p>
          <button type="button" className="btn" onClick={onStepDone}>Done, clear the highlight</button>
        </div>
      )}

      <section className={`verdict tone-${mine.tone}`} aria-live="polite" aria-label="This cell">
        <p className="headline">{mine.headline} <span className="tag">{mine.tag}</span></p>
        <p>{mine.detail}</p>
        {mine.proof && !step?.includes(mine.proof) && <p>{mine.proof}</p>}
      </section>

      {k > 1 && (
        <section className={`verdict tone-${tone}`} aria-live="polite" aria-label="The whole cage" data-verdict={a.verdict}>
          <p className="headline">{a.headline} <span className="tag">{word}</span></p>
          {a.detail && !step?.includes(a.detail) && <p>{cageDetail(a, mine.proof)}</p>}
        </section>
      )}

      {k > 1 && <WhyNot key={cell} n={n} a={a} cell={cell} notes={notes} told={`${mine.proof ?? ''}\n${a.detail}`} />}

      {k > 1 && openCells > 0 && a.hardCombos.length > 0 && (
        <section>
          <div className="row-head">
            <h3>Odds for the whole cage</h3>
            {counted && <p className="key"><span><i className="k-hard" />Hard math</span><span><i className="k-notes" />With your notes</span></p>}
          </div>
          <p className="note hint-line">Chance a digit appears anywhere in this cage ({ways} arrangement{ways === 1 ? '' : 's'}{counted && unevenly(a.fits) ? ', weighted by nearby notes' : ''}). Hover or tap a row for the math.</p>
          <ol className="odds">
            {a.odds.map((o) => {
              const p = counted ? o.leaning : o.hard;
              return (
                <li key={o.digit} className={`${o.hard === 0 ? 'zero' : ''} ${focus === o.digit ? 'on' : ''}`}>
                  <button type="button" aria-pressed={focus === o.digit} {...bind({ digit: o.digit })} aria-label={`Digit ${o.digit}: ${percent(p)}${counted ? `, ${percent(o.hard)} on hard math` : ''}. Show why`}>
                    <b>{o.digit}</b>
                    <span className="track">
                      <span className="fill" style={{ width: `${p * 100}%` }} />
                      {counted && o.hard > 0 && <span className="tick" style={{ left: `${o.hard * 100}%` }} />}
                    </span>
                    <span className="hits">{counted ? o.liveHits : o.hits} of {ways}</span>
                    <span className="pct">{percent(p)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {openCells > 0 && k > 1 && a.hardCombos.length > 0 && <section><h3>Odds for each cell</h3><p className="hint-line">The chance that a digit is in that exact cell.</p><Shape n={n} a={a} cell={cell} bind={bind} /></section>}

      {k > 1 && (
        <section>
          <div className="row-head"><h3>Combinations</h3><p className="key num">{a.notesCombos.length} of {a.allCombos.length} left</p></div>
          {a.hardCombos.length > 0 && a.hardCombos.length < a.allCombos.length && <p className="hint-line">Tap a crossed-out one to see why.</p>}
          <ul className="combos">
            {shown.map((s) => {
              const state = rank(s);
              return (
                <li key={comboKey(s)} className={`${['live', 'by-notes', 'out'][state]} ${focus && s.includes(focus) ? 'on' : ''}`}>
                  {state === 2 && a.hardCombos.length > 0
                    ? <button type="button" aria-expanded={out === comboKey(s)} aria-label={`${s.join(' ')}, ruled out. Show why`} onClick={() => setOut(out === comboKey(s) ? '' : comboKey(s))}>{s.join(' ')}</button>
                    : <>{s.join(' ')}<span className="sr-only">{['', ', ruled out by your notes', ', ruled out'][state]}</span></>}
                </li>
              );
            })}
          </ul>
          {whyOut && <p className="combo-why" role="status"><b>Why not {outSet.join(' ')}?</b> {whyOut}</p>}
          {combos.length > COMBO_CAP && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${combos.length}`}</button>}
        </section>
      )}

      <Lines title="Row and column totals" items={budgets} />
      {k > 1 && <Lines title="Hard math" items={a.hard} />}
      <Lines title="From your notes" items={a.fromNotes} />
      <Lines title="Pencil-mark odds" items={a.leans} />
      {asked && canAsk && <WhyCard n={n} a={a} on={asked} pinned={!hover && !!pin} onClose={() => setPin(null)} />}
    </div>
  );
}
