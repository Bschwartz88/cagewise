import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { analyzeCage } from './coach/analyze';
import { whyNot } from './coach/cannot';
import { nextStep } from './coach/next';
import { lineBudget } from './coach/facts';
import { cellName, linesOf } from './engine/lines';
import { joinWords } from './engine/logic';
import type { GridSize, Level, Puzzle } from './engine/types';
import { chime } from './chime';
import { saveGame } from './history';
import { usePrefs } from './prefs';
import { cheer, clock, type GameRecord, summarize } from './record';
import { BoardView } from './components/Board';
import { Coach } from './components/Coach';
import { Drawer } from './components/Drawer';
import { Icon, Mark } from './components/Icons';
import { NewPuzzle } from './components/NewPuzzle';
import { Pad } from './components/Pad';
import { Settings } from './components/Settings';
import { Win } from './components/Win';
import { type Action, conflicts, type Game, isComplete, load, newGame, noting, reduce, save } from './game';

const wide = window.matchMedia('(min-width: 900px)');
const useWide = () => useSyncExternalStore((f) => { wide.addEventListener('change', f); return () => wide.removeEventListener('change', f); }, () => wide.matches);

type Theme = 'auto' | 'light' | 'dark';
const themes: Theme[] = ['auto', 'light', 'dark'];
const readTheme = (): Theme => { try { return themes.find((t) => t === localStorage.getItem('cagewise.theme')) ?? 'auto'; } catch { return 'auto'; } };

function useTheme() {
  const [theme, setTheme] = useState(readTheme);
  useEffect(() => {
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const paint = () => {
      const on = theme === 'dark' || (theme === 'auto' && dark.matches);
      document.documentElement.dataset.theme = on ? 'dark' : 'light';
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', on ? '#111111' : '#F8F9FA');
    };
    paint();
    try { localStorage.setItem('cagewise.theme', theme); } catch { /* the choice lasts until the page closes */ }
    dark.addEventListener('change', paint);
    return () => dark.removeEventListener('change', paint);
  }, [theme]);
  return [theme, () => setTheme(themes[(themes.indexOf(theme) + 1) % 3])] as const;
}

const name = (l: Level) => l[0].toUpperCase() + l.slice(1);
const reducer = (g: Game | null, a: Action): Game | null => (a.type === 'new' ? newGame(a.puzzle) : g && reduce(g, a));

/** A pause longer than this counts as this long, so a game left open overnight doesn't. */
const IDLE = 120_000;

export default function App() {
  const [game, send] = useReducer(reducer, null, load);
  const [prefs, setPrefs] = usePrefs();
  const lastAct = useRef(Date.now());
  const tidy = useRef(prefs.tidy);
  tidy.current = prefs.tidy;
  const dispatch = useCallback((a: Action) => {
    const now = Date.now();
    const dt = Math.min(now - lastAct.current, IDLE);
    lastAct.current = now;
    send(a.type === 'digit' ? { ...a, tidy: tidy.current, dt } : { ...a, dt });
  }, []);
  const [making, setMaking] = useState<string | null>(null);
  const [dialog, setDialog] = useState<'new' | 'settings' | null>(null);
  const [win, setWin] = useState<GameRecord | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [step, setStep] = useState<{ text: string; cells: number[]; board: unknown } | null>(null);
  const [theme, nextTheme] = useTheme();
  const isWide = useWide();
  const worker = useRef<Worker | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const start = useCallback((n: GridSize, level: Level) => {
    setDialog(null);
    setDrawer(false);
    setStep(null);
    setWin(null);
    setMaking(`Making a ${n}×${n} ${level} puzzle`);
    worker.current?.terminate();
    const w = new Worker(new URL('./generator/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (e: MessageEvent<Puzzle>) => { dispatch({ type: 'new', puzzle: e.data }); setMaking(null); w.terminate(); };
    w.onerror = () => { setMaking("Couldn't make a puzzle. Try New puzzle again."); w.terminate(); };
    w.postMessage({ n, level });
  }, []);

  useEffect(() => {
    // A new visit starts the player's default; without one, the dialog below asks.
    if (!game && prefs.usual) start(prefs.usual.n, prefs.usual.level);
    return () => worker.current?.terminate();
  }, []); // eslint-disable-line
  const choose = (n: GridSize, level: Level, makeUsual: boolean) => {
    if (makeUsual) setPrefs({ usual: { n, level } });
    start(n, level);
  };
  useEffect(() => { if (game) save(game); }, [game]);

  const canNote = !!game && noting(game);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialog || making) return;
      if (e.key === 'Escape') { setDrawer(false); setStep(null); setWin(null); return dispatch({ type: 'single' }); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return dispatch({ type: 'undo' }); }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const arrow = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      // Shift changes e.key (Shift+5 is %), so read the physical key.
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? /^[1-9]$/.exec(e.key)?.[0];
      if (arrow) dispatch({ type: 'move', dr: arrow[0], dc: arrow[1] });
      else if (digit) dispatch({ type: 'digit', digit: Number(digit), note: e.shiftKey || undefined });
      else if (e.key === 'Backspace' || e.key === 'Delete') dispatch({ type: 'erase' });
      else if (e.key.toLowerCase() === 'p') dispatch({ type: 'pencil' });
      else if (e.key.toLowerCase() === 'a' && canNote) dispatch({ type: 'all-notes' });
      else if (e.key.toLowerCase() === 'c' && isWide) setPrefs({ coach: !prefs.coach });
      else return;
      e.preventDefault();
    };
    const noZoom = (e: Event) => e.preventDefault(); // iOS ignores maximum-scale for pinches
    window.addEventListener('keydown', onKey);
    document.addEventListener('gesturestart', noZoom);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('gesturestart', noZoom); };
  }, [dialog, making, canNote, isWide, prefs]);

  const cageId = game?.puzzle.cages.find((c) => c.cells.includes(game.selected))?.id;
  const analysis = useMemo(
    () => (game && cageId !== undefined ? analyzeCage(game.puzzle, { values: game.values, notes: game.notes }, cageId) : null),
    [game?.puzzle, game?.values, game?.notes, cageId],
  );
  const bad = useMemo(() => (game ? conflicts(game) : { cells: new Set<number>(), cages: new Set<number>() }), [game?.puzzle, game?.values]);
  const coachShown = !isWide || prefs.coach;
  // A step belongs to the board it was worked out for.
  const live = step && game && step.board === game.values && !making ? step : null;
  const hintCells = useMemo(() => new Set(coachShown ? live?.cells : []), [live, coachShown]);
  const pick = useCallback((cell: number, add: boolean) => dispatch({ type: 'select', cell, add }), []);
  const remove = useCallback(() => dispatch({ type: 'erase' }), []);
  const openCoach = useCallback(() => setDrawer(true), []);

  // The solution may be read from here on: the puzzle is over.
  const done = !!game && isComplete(game);
  const wasDone = useRef(done);
  useEffect(() => {
    if (done && !wasDone.current && game) {
      const r = summarize(game, new Date());
      setWin(r);
      setDrawer(false);
      setSaveFailed(false);
      saveGame(r).catch(() => setSaveFailed(true));
      if (prefs.sound) chime();
    }
    if (!done) setWin(null);
    wasDone.current = done;
  }, [done]); // eslint-disable-line

  // Lift the board when the open drawer would hide the cage being explained.
  useEffect(() => {
    const el = stage.current;
    const sheet = document.querySelector<HTMLElement>('.drawer');
    if (!el || !game) return;
    let lift = 0;
    if (drawer && !isWide && sheet && cageId !== undefined) {
      const { n, cages } = game.puzzle;
      const lowest = Math.floor(Math.max(...cages.find((c) => c.id === cageId)!.cells) / n) + 1;
      const top = el.offsetTop + (el.offsetHeight * lowest) / n;
      lift = Math.max(0, top + 8 - (window.innerHeight - sheet.offsetHeight));
    }
    el.style.transform = lift ? `translateY(${-lift}px)` : '';
  }, [drawer, isWide, cageId, game?.puzzle]);

  const showStep = () => {
    if (!game) return;
    const s = nextStep(game.puzzle, game);
    if (s.kind === 'done') return setStep({ text: 'The board is full. Check compares it with the solution.', cells: [], board: game.values });
    if (s.kind === 'broken') return setStep({ text: 'At least one placed digit is wrong, so no step is safe. Check marks the wrong ones.', cells: [], board: game.values });
    dispatch({ type: 'tip', technique: s.technique, cell: s.place?.cell ?? s.because[0] });
    const { n } = game.puzzle;
    const off = s.crossOff.map((x) => `${joinWords(x.digits)} in ${cellName(n, x.cell)}`);
    const todo = s.place ? `${s.text.includes('\n') ? '\nSo' : ' →'} place ${s.place.digit} in ${cellName(n, s.place.cell)}.`
      : off.length ? `${s.text.includes('\n') ? '\n' : ' '}Cross off ${joinWords(off)}.` : `${s.text.includes('\n') ? '\n' : ' '}That is worth adding to your notes.`;
    dispatch({ type: 'select', cell: s.place?.cell ?? (s.cage ?? { cells: s.because }).cells[0] });
    // A cage step only says what is left, so a crossed-off note gets its reason too. Other steps carry their own.
    const x = s.technique === 'cage' && !s.place ? s.crossOff[0] : undefined;
    const home = x && game.puzzle.cages.find((c) => c.cells.includes(x.cell))!;
    const why = x && whyNot(n, analyzeCage(game.puzzle, game, home!.id), x.cell, x.digits[0]);
    const text = s.place ? (s.text.includes('\n') ? s.text : s.text.replace(/\.$/, '')) : `${s.text}${why ? ` Why not ${x!.digits[0]} in ${cellName(n, x!.cell)}? ${why}` : ''}`;
    setStep({ text: `${text}${todo}`, cells: [...s.because, ...s.crossOff.map((x) => x.cell), ...(s.place ? [s.place.cell] : [])], board: game.values });
  };

  if (!game || !analysis) return <main className="boot"><Mark size={36} /><h1>Cagewise</h1><p role="status">{making}</p>
    <NewPuzzle open={!making && !prefs.usual} first n={prefs.usual?.n ?? 7} level={prefs.usual?.level ?? 'medium'} usual={prefs.usual} replacing={false} onClose={() => { if (!making) start(prefs.usual?.n ?? 7, prefs.usual?.level ?? 'medium'); }} onStart={choose} />
  </main>;
  const { puzzle } = game;
  const filled = game.values.filter(Boolean).length;
  // Notes under a placed digit don't show, so they don't count here.
  const shown = (x: number) => !!game.notes[x] && !game.values[x];
  const noted = game.notes.some((_, x) => shown(x));
  const cageNoted = puzzle.cages.some((c) => c.cells.some(shown) && [game.selected, ...game.extra].some((x) => c.cells.includes(x)));
  const message = making ?? (done ? 'Solved. Every digit is right.'
    : game.checked ? (game.wrong.length ? `${game.wrong.length} wrong digit${game.wrong.length === 1 ? '' : 's'}, underlined on the board.` : filled ? 'No mistakes so far.' : 'Nothing is placed yet.')
    : bad.cells.size ? 'A digit repeats in its row or column.'
    : bad.cages.size ? 'A full cage misses its target.'
    : game.extra.length ? `${game.extra.length + 1} cells selected. Digits go in as notes.`
    : `${filled} of ${puzzle.n ** 2} placed`);
  const budgets = linesOf(puzzle.n, game.selected).flatMap((l) => lineBudget(puzzle, game.values, l, game.selected) ?? []);
  const coach = <Coach key={analysis.cage.id} n={puzzle.n} a={analysis} cell={game.selected} notes={game.notes} budgets={budgets} glossary={prefs.glossary} onGlossary={(glossary) => setPrefs({ glossary })} step={live?.text ?? null} onStep={showStep} onStepDone={() => setStep(null)} />;
  const marks = Array.from({ length: puzzle.n }, (_, i) => i);
  const at = [Math.floor(game.selected / puzzle.n), game.selected % puzzle.n];

  return (
    <div className={`app ${isWide && !prefs.coach ? 'solo' : ''}`}>
      <main className="play">
        <header className="top">
          <h1><Mark /><span>Cagewise</span></h1>
          <button type="button" className="scope" title="Change size or level" aria-label={`${puzzle.n}×${puzzle.n} ${name(puzzle.level)}. Change size or level`} onClick={() => setDialog('new')}>{puzzle.n}×{puzzle.n} {name(puzzle.level)}</button>
          <button type="button" className="icon-btn" onClick={nextTheme} aria-label={`Theme: ${theme}. Change theme`} title={`Theme: ${theme}`}><Icon name="theme" /></button>
          <button type="button" className="icon-btn" onClick={() => setDialog('settings')} aria-label="Settings" title="Settings"><Icon name="settings" /></button>
          {isWide && <button type="button" className="btn" title="C" onClick={() => setPrefs({ coach: !prefs.coach })}>{prefs.coach ? 'Hide coach' : 'Show coach'}</button>}
          <button type="button" className="btn" onClick={() => dispatch({ type: 'check' })}>Check</button>
          <button type="button" className="btn" aria-label="New puzzle" onClick={() => setDialog('new')}>{isWide ? 'New puzzle' : 'New'}</button>
        </header>
        <div className="ruled">
          <div className="ruler across" aria-hidden="true">{marks.map((i) => <span key={i} className={i === at[1] ? 'on' : ''}>C{i + 1}</span>)}</div>
          <div className="ruler down" aria-hidden="true">{marks.map((i) => <span key={i} className={i === at[0] ? 'on' : ''}>R{i + 1}</span>)}</div>
          <div className="stage" ref={stage}>
            <BoardView game={game} bad={bad} hint={hintCells} won={!!win} onPick={pick} onOpenCoach={openCoach} onRemove={done ? undefined : remove} />
            {making && <div className="veil" />}
            {win && !making && <Win {...cheer(win)} time={clock(win.seconds)} r={win} saveFailed={saveFailed} onClose={() => setWin(null)} onNew={() => setDialog('new')} />}
          </div>
        </div>
        <div className="under">
        <p className={`status ${done ? 'good' : ''} ${game.wrong.length || bad.cells.size || bad.cages.size ? 'bad' : ''}`} role="status">{message}</p>
        {isWide && <>
          <button type="button" className="btn small" title="Undo brings them back" disabled={!cageNoted} onClick={() => dispatch({ type: 'wipe', what: 'cage' })}>Clear cage notes</button>
          <button type="button" className="btn small" title="Undo brings them back" disabled={!noted} onClick={() => dispatch({ type: 'wipe', what: 'notes' })}>Clear all notes</button>
          <button type="button" className="btn small" title="Clears every digit and note. Undo brings them back" disabled={!noted && !filled} onClick={() => dispatch({ type: 'wipe', what: 'all' })}>Start over</button>
        </>}
        </div>
        <Pad game={game} dispatch={dispatch} onAnalyze={isWide ? undefined : openCoach} />
        {isWide && <p className="keys">Arrows move. 1–{puzzle.n} places, Shift+number adds a note. Click a selected digit to remove it. Shift+click selects several cells. P pencil, A all notes, Backspace clears, C coach.</p>}
      </main>
      {isWide ? prefs.coach && <aside className="side" aria-label="Coach">{coach}</aside> : <Drawer open={drawer} onClose={() => setDrawer(false)}>{coach}</Drawer>}
      <Settings open={dialog === 'settings'} prefs={prefs} onChange={setPrefs} onClose={() => setDialog(null)} />
      <NewPuzzle open={dialog === 'new'} n={prefs.usual?.n ?? puzzle.n} level={prefs.usual?.level ?? puzzle.level} usual={prefs.usual} replacing={filled > 0 && !done} onClose={() => setDialog(null)} onStart={choose} />
    </div>
  );
}
