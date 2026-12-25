# Handoff: Cagewise

Newest section first. Write each section for an AI that has never seen this project. Rules: `Projects\PROJECT-STANDARD.md`.

## 25 Dec 2026, Claude Code: clear cell notes; the coaching skill works in Chrome. Start here
- State: committed locally, not published. The commit below it (the guide's start steps) isn't published either. Pushing republishes the site, so ask first.
- Changed at the owner's request: the "Clear cage notes" button is now "Clear cell notes". It empties the selected cell, or every selected cell after Shift+click. The rest of the cage keeps its notes, and Undo brings them back. Code: `wipe` with `what: 'cell'` in `src/game.ts`, button in `src/App.tsx`. "Clear all notes" and "Start over" are unchanged.
- Checked: 83 unit and 61 browser tests pass.
- **The skill was tested in the owner's own Chrome** on a 7×7 Expert, and the owner called it a good test. This replaces the "not tested" notes below. Chrome connected once the owner opened the profile that has the extension.
- Seen in that test: Chrome's script tool cuts any one string at 1,000 characters, so `read-board.js` lost most of the coach's text. Returning an array of 900-character pieces worked. The file itself isn't changed yet; that is the next fix to offer.
- Still not tested: moving a tab the owner opened into Claude's tab group.

## 25 Dec 2026, Claude Code: guide's start steps fixed, not published
- State: only `docs/COACH-GUIDE.md` and these notes changed, committed locally. Pushing republishes the site, so ask first. The section below still describes the app.
- What went wrong: the owner typed `/cagewise-coach open a game for me` and got an error about arguments. Claude had been started in `Personal`, one folder up, and the skill is found only when Claude starts in `Cagewise`. Checked by running the command from both folders: unknown in the first, loaded in the second. The skill and its link are fine.
- Now: the guide gives the exact `cd` command, uses `claude --chrome` (small c; `--Chrome` is refused), and has a short "If something goes wrong" part.
- **Still not tested: the skill in the owner's own Chrome.** The extension is installed in two Chrome profiles, but neither was connected on 25 Dec 2026, with Chrome open. The cause isn't known. Next: the owner checks the sign-in and restarts Chrome, then follow "Not tested" in the section below.

## 25 Dec 2026, Claude Code: Claude explains the coach, whole-cage odds gone, published
- State: everything is live. The published code is `1120317`; its workflow passed, and `scripts/live.mjs` passed on the live site in Chrome and a simulated iPhone. 83 unit and 61 browser tests pass. This push also published the harder levels and the cell test from 23 Dec. Later commits change only the guide and these notes.
- Why: the owner wants the coach's reasoning in plain language, not a series of equations. The focus is desktop Chrome; mobile comes later.
- Removed at the owner's request: "Odds for the whole cage", the "leans toward" verdict and "Pencil-mark odds". Cages that used to lean now show the guess warning. "Odds for each cell" stays.
- New: the skill `.agents/skills/cagewise-coach` (`SKILL.md`, `read-board.js`, `patterns.md`, `examples.md`). Claude reads the board and the coach's proof from the Chrome tab and explains the deciding idea. The player's guide is `docs/COACH-GUIDE.md`. The design and research are in `docs/DESIGN.md`, "Claude as the explainer".
- The guide was rewritten the same day as numbered steps, at the owner's request. Its Chrome steps are untested, as below.
- Checked: fresh Claude Code sessions found the skill and used it on three pasted questions (a proof, a hint, a guess warning); each claim in the answers was checked against its board. The numbers in `patterns.md` and `examples.md` were checked by a throwaway brute-force script. `e2e/desktop-reader.spec.ts` checks the board reader.
- **Not tested: the skill in the owner's own Chrome.** The Claude extension wasn't connected on 25 Dec 2026. First thing to do next: connect it (`/chrome`), type `/cagewise-coach open a game for me`, and ask about a proof. Check that Claude can run `read-board.js` there, and whether a tab the owner opened can be moved into Claude's tab group, as the guide says.
- Then: the owner judges the explanations. Add the good ones to `examples.md`, and turn what goes wrong into a rule with its reason.
- Seen in the trial: the coach can be long where one idea is enough. On an 8×8 it ruled out four digits one by one, when the 1 had only one home left in its cage (`examples.md`, number 4). Asking "where can this digit go in the cage?" first would shorten the built-in text.
- Open, for the owner to decide: that change; odd-and-even reasoning in the coach (it has none); a language model inside the app.
- Still open from 23 Dec: whether the new Expert is hard enough (`NEEDS` in `src/generator/generate.ts`); the cell test using pencil marks; clear buttons on the phone; a physical iPhone.

## 23 Dec 2026, Claude Code: end of session
- State: two changes are finished, tested and committed locally, but not published: the cell test in the coach (`1c06d3a`) and the new levels (`212cade`). The live site is still `d0acb38`. Details are in the two sections below.
- Waiting on the owner: an OK to push `main`, which publishes the site. They were asked and haven't answered yet. After a push, check the workflow, then run `node scripts/live.mjs`.
- Then the owner should play the new Expert. If it is still too easy, raise `NEEDS` in `src/generator/generate.ts`; if it feels samey, add variety, because most of its hard steps are a cage tested against its neighbour.
- What the owner wants from the coach: a proof a person can follow. Name the few options, try each, say which fails and why, for the cell as well as the cage. When they send a screenshot of a confusing text, turn that board into a test first; three are in `test/review.test.ts`.
- Where things live: the tests a person runs in `src/engine/tests.ts` (shared by the coach and the solver), the cell's panel in `src/coach/cell.ts`, the proofs in `src/coach/facts.ts`, the levels in `src/engine/logic.ts` and `src/generator/generate.ts`.
- After any change to coach math, check that no cage loses its true solution and that the number of cages settled on an empty board barely moves, on all three sizes.
- Open: shorten long cage proofs; let the cell test use pencil marks too, if the owner wants it; clear buttons on the phone.
- Not tested: a physical iPhone, including how long it takes to make an Expert puzzle.

## 23 Dec 2026, Claude Code: a harder Expert, the other levels moved down, not published
- State: committed locally, not pushed; pushing publishes the site, so ask first. 83 unit and 58 browser tests pass.
- Why: the owner found Expert too easy. Measured, an old expert puzzle needed about 2 advanced steps out of 95 (7x7) to 172 (9x9).
- Now: Medium is the old Hard, Hard is the old Expert, and the old Medium is gone. Expert needs the line tests in `src/engine/tests.ts` (moved from `src/coach`) or a swordfish at least 3 times, and 6 advanced steps in all; about 8 is typical. `NEEDS` in `src/generator/generate.ts` sets this.
- How: `harden` starts from an easier grid and joins cages or makes clues vaguer, keeping a change only if logic still finishes the grid. Still no search and no guessing.
- Speed on the owner's PC: about 0.5 seconds for 7x7 and 8x8, 0.8 for 9x9; 3.2 at worst in 86. With `NEEDS` at 4 and 8 it took about three times as long. Not measured on a physical iPhone.
- To know: most of the hard steps are one kind, a cage tested against its neighbour. Saved defaults keep their name, so they now give a harder puzzle. Solved games keep their old level name, so old and new rows in the CSV don't compare; "Hardest technique" does.
- `test/expert.test.ts` holds the slow expert tests, so they run beside the others.

## 23 Dec 2026, Claude Code: each digit of a cell tried against its row, not published
- State: committed locally, not pushed; pushing publishes the site, so ask first. 79 unit and 58 browser tests pass; the owner's third board is a test in both.
- Why: the coach leaned toward 7 in R2C1. Row 2 left 10 for R2C1, R2C6 and R2C7, and the row test accepted {1, 2} for the last two although neither could be 1. It checked which digits were free, not what those cells could hold.
- Now: `cellCases` and `cellRule` in `src/engine/tests.ts` try each digit of one cell with the real candidates of the line's other open cells (up to four cells, four digits each). The cell's panel tells the proof (`src/coach/cell.ts`); the cage's text then gives only the result. A proof told once is no longer repeated in the same text.
- Checked with a throwaway probe: no true solution ruled out in 5,307 cages on the three sizes. Cages settled on an empty board did not change (7x7 139, 8x8 130, 9x9 103, on 24 puzzles each).
- By design: the coach looks a fixed distance, so on the owner's board R2C6 and R2C7 settle only after the 1 is placed.
- Known: the longest proof seen grew from 1,275 to 1,514 characters (measured before the repeats were cut). The test uses hard math only, not pencil marks.

## 23 Dec 2026, Claude Code: end of an earlier session (before the cell test)
- State: everything is live. The published code is `d0acb38`; its workflow passed, and `scripts/live.mjs` passed on the live site in Chrome and a simulated iPhone. Later commits are notes only and not pushed. Pushing them republishes the site, so ask first.
- What the owner wants from the coach: a proof a person can follow. Name the few options, try each, say which fails and why. When they send a screenshot of a confusing text, turn that board into a test first. Two are in `test/review.test.ts`: "works a column through case by case" and "tries each option of a cage against the row total".
- An old screenshot can show old wording: the app keeps an offline copy until it is closed and reopened. "Row and column totals" in the coach means a version from 23 Dec 2026 or later.
- Where the wording lives: `story`, `ruling` and `whyNoCombo` in `src/coach/facts.ts`; the tests in `src/engine/tests.ts`; wider totals in `totalText` in `src/engine/totals.ts`.
- Order matters: `hardFacts` adds the easiest proof first (options tried in a line, line budgets, wider totals, neighbours), and `story` drops the later ones it can do without. Put a new test where a person would try it.
- After any change to coach math, check two things on 7x7, 8x8 and 9x9: no cage loses its true solution, and the number of cages settled on an empty board barely moves. The test suite covers the first on one puzzle per size. The wider probe was a throwaway script and is not in the repo.
- The owner asked whether this needs an LLM. It doesn't: the cases are few and complete, so code is exact and works offline.
- Open: shorten reasons that rest on several other cages (the longest seen was over 1,000 characters), and sums over two or three rows, which are heavy to read.
- Not tested: a physical iPhone.

## 23 Dec 2026, Claude Code: each option tried against the row total, published
- State: published. 78 unit and 57 browser tests pass; the owner's second board is a test in both.
- Why: three cages were open in Row 1, and the coach only worked with two, so it fell back on "Columns 1 and 2 add up to 56". The owner's test: 3÷ is {1, 3} or {2, 6}; {1, 3} leaves 14 for two cells, which is impossible.
- Now: `lineCases` and `caseRule` in `src/engine/tests.ts` try up to four sets of one cage in a line, with any number of other cages open, and say what each leaves. "Row and column totals" shows the test for a line when it settles something.
- Checked: no true digit ruled out in 3,725 cages on the three sizes. Cages settled on an empty board: 7x7 50 to 51, 8x8 48 to 48, 9x9 51 to 55.
- Known: sums over two or three rows are still used when no single line gives the proof, about 15% less often than before.

## 23 Dec 2026, Claude Code: more tests in the coach, published
- State: published. 77 unit and 56 browser tests pass.
- Why: the owner asked for the same reasoning on all sizes, and for bent cages: a 12+ with a 6 below leaves 6 for the two cells on top, which feeds the row's 28.
- Now: `src/engine/tests.ts` has three tests (cage remainder, line budget, neighbouring cage). The coach shows "Row and column totals" for the selected cell. Tapping a crossed-out combination says why it is out. The useful step can narrow a cage when nothing can be placed.
- Checked: no true digit ruled out in 9,774 cages (7x7, 8x8, 9x9). Guess warnings fell from 97 to 84 of 1,315 cages on 7x7. Cages settled on an empty board: 62 before, 65 after, so it doesn't play the game for the owner.
- Known: a reason that rests on several other cages can still run past 1,000 characters. The solver and the levels don't use the neighbour test.

## 23 Dec 2026, Claude Code: proofs told case by case, published
- State: published. 71 unit and 55 browser tests pass; the owner's board is a test in both.
- Why: the coach was right that a 3− cage had to be {3, 6}, but only said "Column 5 adds up to 28". The owner showed the reasoning they want: try each set the cage can take and say which one fails.
- Now: every settled digit comes with its proof in the cage card and the useful step, using only the facts it needs. "Why can't" groups digits that share a reason. Row and column rules match the actual digits left, not just their sum. Products cover one line only.
- Known: a claim that rests on another cage's claim can still read long. Totals over two or three rows list each cage's share, which is right but heavy.
- Speed: an expert 9x9 took about 1.1 seconds on the owner's PC, 5.5 at worst in 30.

## 23 Dec 2026, Claude Code: Easy replaced by Expert, published
- State: published 23 Dec 2026 with the owner's OK; the new workflow and the live site were checked. 70 unit and 54 browser tests pass.
- The owner asked for it. Levels are now Medium, Hard and Expert (`levels` in `src/engine/types.ts`). An expert puzzle can't be finished without a group of four, hidden triple, X-wing or row or column total. Hard needs what it needed before today.
- A saved default or an open game from the Easy level becomes Medium (`levelOf`). Solved Easy games stay in the history as Easy.
- Speed on the owner's PC: an expert 9x9 takes about 0.7 seconds to make, 5 at worst in 32. Not measured on a physical iPhone.

## 23 Dec 2026, Claude Code: code review applied, published
- State: published 23 Dec 2026 with the owner's OK; the new workflow and the live site were checked. 69 unit and 52 browser tests pass. The owner asked for every recommendation of an outside review unless there was an objection.
- Coach: new `src/coach/facts.ts` holds hard math with a reason for every elimination. It now finds the only place for a digit in a line, claims that rest on other claims, and row and column totals. Fixed: bent cages missed a repeated digit; notes could give odds to an arrangement that leaves another cell empty.
- Useful step: offers a digit that can be placed now before any smaller deduction.
- Wording: one-line headlines ("R7C6 (cell): 3 or 7"), shorter reasons, one decimal everywhere. The cell/cage explanation closes with "Got it" and returns with the ? button.
- Security: see "Security" in `docs/DESIGN.md`.
- Not done, on purpose: hard math that runs to the end (it would solve the puzzle); the card keeps its launcher line because the dashboard and the check read it; old commits keep their session links and address, because removing them means rewriting published history.
- To know: the coach reaches further, so it proves a digit in more cages from the empty board. If that gives too much away, shorten the reach in `facts.ts`.
- Known: `npm audit` lists 4 moderate problems in build tools; the fix downgrades `vite-plugin-pwa`, so it was left.
- Git: commit messages carry no session links (review item the owner accepted).

## 23 Dec 2026, Claude Code: each visit starts with an empty board, published
- State: published 23 Dec 2026 with the owner's OK, together with the section below. 48 unit and 48 browser tests pass; both changes were also checked on the live site in Chrome.
- Publishing: the first run failed in `deploy-pages` ("No artifacts named github-pages") because GitHub listed the upload late. Running the workflow again fixed it.
- Git: commits after `015318f` are notes only and not pushed. Pushing them republishes the site, so ask first.
- The owner's choice: a new visit starts a new puzzle at the default size and level, or asks when no default is set. A refresh keeps the game. The game moved from `localStorage` to the tab's `sessionStorage` (`src/game.ts`); a game saved by an older version is deleted on the first load. Settings and solved games are still kept.
- Known limit: Chrome brings the tab's game back if it restores the tab itself (reopen closed tab, "Continue where you left off"). Not tested: when a physical iPhone drops the game.
- This replaces the earlier rule that an unfinished game always reopens.

## 23 Dec 2026, Claude Code: a click removes a placed digit
- State: published later the same day. 48 unit and 42 browser tests pass.
- Clicking the selected cell removes its digit and brings back the notes that were there (`src/components/Board.tsx`). A click from another cell only selects. A solved board doesn't react.
- Notes now stay under a placed digit, so Backspace, Erase and typing the digit again bring them back too. The "Clear" buttons count only notes on show.
- Known problem: on the phone, a quick double tap on a filled cell that is already selected removes the digit and opens the coach. Undo restores it. From another cell, a double tap only opens the coach.

## 23 Dec 2026, Claude Code: the owner's second feedback, published
- State: both feedback rounds were published on 23 Dec 2026 with the owner's OK. 46 unit and 38 browser tests pass.
- Why not: `src/coach/cannot.ts` gives a reason for every digit hard math rules out of a cell, following the chain through the cage's other cells and neighbouring cages. The coach lists notes to cross off, and a link answers for the other digits. The report behind it (4− cage, R3C5 not 6, R4C5 not 2) was correct advice with no explanation; that board is a test.
- Wording: headlines say "The R3C3 cell" or "The 56× cage", and the cage odds give an example comparing the cage's share with the cell's.
- Start: a first visit asks for size and level, and any choice can be made the default (`usual` in `src/prefs.ts`). An unfinished game still reopens. The size and level in the header open the same dialog.
- Clearing: "Clear cage notes", "Clear all notes" and "Start over", desktop only so far. Undo restores them.
- Live check after publishing passed (`node scripts/live.mjs`: Chrome and simulated iPhone, no errors, offline reopen in Chrome).
- Waiting on the owner: play the published version, then share the CSV from Settings, "Save as spreadsheet".
- Next: test LM Studio's advice on those real games before building the lessons. The first test worked but gave generic advice (`docs/DESIGN.md`).
- Not done: clear buttons on the phone layout. Not tested: a physical iPhone; the chime by ear.
- Git: commits after `6b0e193` are notes only and not pushed. Pushing them republishes the site, so ask first.

## 23 Dec 2026, Claude Code: the owner's first feedback, built locally
- State: published later the same day, with the second round. 43 unit and 36 browser tests pass.
- Coach: answers for the selected cell first, then its cage. Odds now count arrangements in both panels (the owner agreed to change the PRD's formula). Hovering or clicking a percentage shows the working. Notes a placed digit rules out are ignored.
- Play: Shift+click selects several cells for notes, "All notes" button, notes no longer cleared by placing a digit (setting), row and column numbers outside the grid (desktop only), step highlight can be cleared, coach can be hidden, chime and message when solved.
- Record: solved games go into the browser's IndexedDB with a summary and full move log; Settings saves them as a CSV. Unfinished games aren't kept. Games made on the local copy and the published site are stored separately.
- The owner wants Windows first; the phone layout was only kept working.
- Waiting on the owner: try it, then decide about publishing and the LM Studio lessons (test results in `docs/DESIGN.md`).
- Known problems: none known. The chime was not listened to; tests only show that solving works with it on.

## 22 Dec 2026, Claude Code: first version built, tested and published
- State: phases 1 to 4 of `BRIEF.md` work (math engine, coach, generator, desktop and phone layouts, offline install). Decisions are in `docs/DESIGN.md`. 33 unit tests and 30 browser tests pass (Chrome at 1440x900; WebKit at iPhone 15 Pro Max and iPhone SE sizes). The tests include full solves where every "certain" claim is compared with the solution, and an independent brute-force count that each test puzzle has exactly one solution.
- Speed on the owner's PC: a hard 9x9 takes about 1 second to make, 2 at worst in the sample; a warm cage analysis has a median under 5 ms.
- Git: `main`, public repo `cagewise`; a push to `main` tests and publishes through `.github/workflows/pages.yml`.
- Waiting on the owner: try it on the real iPhone (install, readability, puzzle-making speed, drawer). Phase 5, screenshot import, depends on that and needs a choice of paid vision service and where its key lives. A key must never go into this public site.
- Live check: `node scripts/live.mjs` opened the published site in Chrome and WebKit, made hard 9x9 puzzles, showed a step with no errors, and reopened offline in Chrome.
- Next: fix what the iPhone tryout turns up.
- Known problems: none known. Not tested on a physical iPhone. The odds treat every remaining combination as equally likely, as the brief asks, so they are a guide and not true probabilities.
