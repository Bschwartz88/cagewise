import { useCallback, useEffect, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { analyzeCage } from './coach/analyze';
import { nextStep } from './coach/next';
import { cellName } from './engine/lines';
import { joinWords } from './engine/logic';
import type { GridSize, Level, Puzzle } from './engine/types';
import { BoardView } from './components/Board';
import { Coach } from './components/Coach';
import { Drawer } from './components/Drawer';
import { Icon, Mark } from './components/Icons';
import { NewPuzzle } from './components/NewPuzzle';
import { Pad } from './components/Pad';
import { type Action, conflicts, type Game, isComplete, load, newGame, reduce, save } from './game';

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

export default function App() {
  const [game, dispatch] = useReducer(reducer, null, load);
  const [making, setMaking] = useState<string | null>(null);
  const [dialog, setDialog] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [step, setStep] = useState<{ text: string; cells: number[]; board: unknown } | null>(null);
  const [theme, nextTheme] = useTheme();
  const isWide = useWide();
  const worker = useRef<Worker | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const start = useCallback((n: GridSize, level: Level) => {
    setDialog(false);
    setDrawer(false);
    setStep(null);
    setMaking(`Making a ${n}×${n} ${level} puzzle`);
    worker.current?.terminate();
    const w = new Worker(new URL('./generator/worker.ts', import.meta.url), { type: 'module' });
    worker.current = w;
    w.onmessage = (e: MessageEvent<Puzzle>) => { dispatch({ type: 'new', puzzle: e.data }); setMaking(null); w.terminate(); };
    w.onerror = () => { setMaking("Couldn't make a puzzle. Try New puzzle again."); w.terminate(); };
    w.postMessage({ n, level });
  }, []);

  useEffect(() => { if (!game) start(7, 'easy'); return () => worker.current?.terminate(); }, []); // eslint-disable-line
  useEffect(() => { if (game) save(game); }, [game]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (dialog || making) return;
      if (e.key === 'Escape') return setDrawer(false);
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return dispatch({ type: 'undo' }); }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const arrow = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
      // Shift changes e.key (Shift+5 is %), so read the physical key.
      const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? /^[1-9]$/.exec(e.key)?.[0];
      if (arrow) dispatch({ type: 'move', dr: arrow[0], dc: arrow[1] });
      else if (digit) dispatch({ type: 'digit', digit: Number(digit), note: e.shiftKey || undefined });
      else if (e.key === 'Backspace' || e.key === 'Delete') dispatch({ type: 'erase' });
      else if (e.key.toLowerCase() === 'p') dispatch({ type: 'pencil' });
      else return;
      e.preventDefault();
    };
    const noZoom = (e: Event) => e.preventDefault(); // iOS ignores maximum-scale for pinches
    window.addEventListener('keydown', onKey);
    document.addEventListener('gesturestart', noZoom);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('gesturestart', noZoom); };
  }, [dialog, making]);

  const cageId = game?.puzzle.cages.find((c) => c.cells.includes(game.selected))?.id;
  const analysis = useMemo(
    () => (game && cageId !== undefined ? analyzeCage(game.puzzle, { values: game.values, notes: game.notes }, cageId) : null),
    [game?.puzzle, game?.values, game?.notes, cageId],
  );
  const bad = useMemo(() => (game ? conflicts(game) : { cells: new Set<number>(), cages: new Set<number>() }), [game?.puzzle, game?.values]);
  // A step belongs to the board it was worked out for.
  const live = step && game && step.board === game.values && !making ? step : null;
  const hintCells = useMemo(() => new Set(live?.cells), [live]);
  const pick = useCallback((cell: number) => dispatch({ type: 'select', cell }), []);
  const openCoach = useCallback(() => setDrawer(true), []);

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
    if (s.kind === 'broken') return setStep({ text: 'The placed digits contradict each other, so no step is safe. Check marks the wrong ones.', cells: [], board: game.values });
    const { n } = game.puzzle;
    const off = s.crossOff.map((x) => `${joinWords(x.digits)} in ${cellName(n, x.cell)}`);
    const place = s.place ? ` That settles ${cellName(n, s.place.cell)}: place ${s.place.digit}.`
      : off.length ? ` Cross off ${joinWords(off)}.` : ' That is worth adding to your notes.';
    dispatch({ type: 'select', cell: s.place?.cell ?? (s.cage ?? { cells: s.because }).cells[0] });
    setStep({ text: s.text + place, cells: [...s.because, ...s.crossOff.map((x) => x.cell), ...(s.place ? [s.place.cell] : [])], board: game.values });
  };

  if (!game || !analysis) return <main className="boot"><Mark size={36} /><h1>Cagewise</h1><p role="status">{making}</p></main>;
  const { puzzle } = game;
  const done = isComplete(game);
  const filled = game.values.filter(Boolean).length;
  const message = making ?? (done ? 'Solved. Every digit is right.'
    : game.checked ? (game.wrong.length ? `${game.wrong.length} wrong digit${game.wrong.length === 1 ? '' : 's'}, underlined on the board.` : filled ? 'No mistakes so far.' : 'Nothing is placed yet.')
    : bad.cells.size ? 'A digit repeats in its row or column.'
    : bad.cages.size ? 'A full cage misses its target.'
    : `${filled} of ${puzzle.n ** 2} placed`);
  const coach = <Coach key={analysis.cage.id} n={puzzle.n} a={analysis} step={live?.text ?? null} onStep={showStep} />;

  return (
    <div className="app">
      <main className="play">
        <header className="top">
          <h1><Mark /><span>Cagewise</span></h1>
          <p className="scope">{puzzle.n}×{puzzle.n} {name(puzzle.level)}</p>
          <button type="button" className="icon-btn" onClick={nextTheme} aria-label={`Theme: ${theme}. Change theme`} title={`Theme: ${theme}`}><Icon name="theme" /></button>
          <button type="button" className="btn" onClick={() => dispatch({ type: 'check' })}>Check</button>
          <button type="button" className="btn" aria-label="New puzzle" onClick={() => setDialog(true)}>{isWide ? 'New puzzle' : 'New'}</button>
        </header>
        <div className="stage" ref={stage}>
          <BoardView game={game} bad={bad} hint={hintCells} onPick={pick} onOpenCoach={openCoach} />
          {making && <div className="veil" />}
        </div>
        <p className={`status ${done ? 'good' : ''} ${game.wrong.length || bad.cells.size || bad.cages.size ? 'bad' : ''}`} role="status">{message}</p>
        <Pad game={game} dispatch={dispatch} onAnalyze={isWide ? undefined : openCoach} />
        {isWide && <p className="keys">Arrows move. 1–{puzzle.n} places, Shift adds a note, P keeps the pencil on, Backspace clears.</p>}
      </main>
      {isWide ? <aside className="side" aria-label="Coach">{coach}</aside> : <Drawer open={drawer} onClose={() => setDrawer(false)}>{coach}</Drawer>}
      <NewPuzzle open={dialog} n={puzzle.n} level={puzzle.level} replacing={filled > 0 && !done} onClose={() => setDialog(false)} onStart={start} />
    </div>
  );
}
