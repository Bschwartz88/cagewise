# Cagewise: design (approved by the owner, 22 Dec 2026)

Source: `BRIEF.md` (the owner's PRD). Phases 1 to 4 are in scope. Phase 5 (screenshot import) waits for the owner's iPhone test.

## Why
A personal trainer for large number-cage puzzles (7x7 to 9x9). It teaches which digits the math supports and says plainly when a move would be a guess.

## Decisions
- **Hosting:** public GitHub repo with GitHub Pages (the plan does not host private repos). Nothing personal goes in it. No server, no accounts, no calls out.
- **Every puzzle has exactly one solution and never needs a guess.** The generator accepts a puzzle only if the logic solver (`src/engine/logic.ts`) finishes it. Its steps are all proofs, so finishing also proves there is one solution. The app contains no board search at all; a brute-force counter exists only in the tests, as an independent check.
- **Levels** are the techniques needed. The owner found Expert too easy, so on 23 Dec 2026 each level moved down one name and a new Expert was added; the old Medium is gone. Medium: cage combinations, singles, cage claims, naked pairs, triples, hidden pairs and line-to-cage claims. Hard: adds groups of four, hidden triples, X-wings, and row and column totals (`src/engine/totals.ts`: a line's digits have a fixed sum and product). Expert: adds the line tests in `src/engine/tests.ts` and swordfish, and needs at least 3 of those and 6 advanced steps in all (`NEEDS` in `src/generator/generate.ts`, the place to turn difficulty up or down). An expert grid starts out simpler and is hardened one change at a time, keeping a change only if logic still finishes it.
- **Odds** are for cells only: the share of possible arrangements (ways to fill the cage's open cells) that put a digit in that cell, each counted as equally likely before notes. They come from `Analysis.fits`. The odds for a whole cage, the "leans toward" verdict and the pencil-mark odds were removed on 25 Dec 2026, because the owner found them unhelpful.
- **Hard math has a fixed reach.** The coach counts the claims of other cages, the claims behind those, and the cage's own rows and columns, then stops (`src/coach/facts.ts`). Running it until nothing changes would solve every puzzle from an empty board (54 of 54 in a test), so the coach would hand over each answer and never warn of a guess.
- **A proof reads like a person working it out** (the owner's request, 23 Dec 2026). Name the few digit sets a cage can take, follow each one, say what fails and why, one step to a line. "Column 5 adds up to 28" on its own is not an explanation. This is not trial and error: the list of cases is complete and covers one line (`totalText` in `src/engine/totals.ts`, `story` in `src/coach/facts.ts`).
- **The tests a person runs** live in `src/engine/tests.ts`: what a cage has left once a digit is placed, what a line has left once every known share is off, whether a neighbouring cage would still have an option, and what happens to a line's total for each set a cage can take there (`lineCases`, tried first), and for each digit one cell can take, using what the line's other open cells can really hold (`cellCases`, told in the cell's own panel). They are code and not a language model, because the cases are few and complete: code gets them right every time, offline. Each runs once per cage, on what is known one step out, and only counts when it comes down to four sets or fewer, because more can't be followed.
- **Contention** is counted per noted cell: an arrangement counts for the share of that cell's notes it leaves free. If it would leave none, it is ruled out.
- **Notes that contradict each other** (three cells sharing two digits) are reported before any advice that rests on notes.
- **Every "no" has a reason.** Any digit hard math rules out of a cell can be explained (`src/coach/cannot.ts`); a test checks this along whole solves.
- **The cell comes first.** The coach answers for the selected cell, then for its cage, and labels which is which. "This cage must contain 7" was read as "this cell is 7".
- **Notes stay as written.** Placing a digit doesn't clear notes unless Settings says so. The coach reads `liveNotes`, which skips digits already placed on the same lines.
- **Each visit starts empty.** The game lives in the tab's `sessionStorage`: a refresh keeps it, closing the window ends it. A new visit makes a puzzle at the default size and level, or asks when there is no default. The owner chose this on 23 Dec 2026.
- **Removing a digit.** Clicking the selected cell removes its digit; a click from another cell only selects, so reading the coach is safe. Notes stay under a placed digit, unseen, and return when it goes. On the phone a quick double tap still opens the coach.
- **Certainty has two grades.** "Hard math" uses only placed digits and cage math. Anything that uses pencil marks is conditional: "if your notes are right".
- **Game record:** every move is logged with play time and what supported it (cage math, notes, or neither). The summary is made when the puzzle is solved and kept in IndexedDB; Settings exports a CSV. "Neither" is not called a guess, because the player may have reasoned it out.
- **Mistakes:** repeats and broken cages show at once. During play only Check compares with the solution; the record reads it after the puzzle is solved. The coach never reads the solution.
- **Look:** the PRD's colours, Inter and 1px cell lines win over the design skill where they differ.

- **Security:** the published page carries a content policy that blocks calls to other sites. Every site under the same `github.io` address shares browser storage, so saved games and settings are checked before use. Cages hold at most 6 cells (`MAX_CAGE`). The publishing workflow pins its actions, checks packages for known problems, and only its last job may publish.

## Approaches considered
1. Browser-only app on GitHub Pages (chosen): installs on the iPhone and works offline.
2. Local server on the PC: private, but no iPhone install and useless away from home.
3. Generate freely, then search for uniqueness: simpler, but allows puzzles that logic can't finish.

## Parts
| Folder | Job |
|---|---|
| `src/engine` | Types, combinations, arrangements, logic solver |
| `src/coach` | Cage analysis, cell odds, verdicts, sentences, next step |
| `src/generator` | Latin square, cages, levels; runs in a web worker |
| `src/components` | Board, coach panel, number pad, dialogs |

## Claude as the explainer (approved and built 25 Dec 2026)
- **Why:** the coach is right but recites every step, and the owner wants reasoning in plain language, not a series of equations.
- **How:** the skill `.agents/skills/cagewise-coach` has Claude read the board and the coach's proof from the player's Chrome tab and explain the one idea that decides it. The coach supplies the proof and Claude the words. Claude may take a shorter route to the same result.
- **Parts:** `SKILL.md` (how to explain, what not to give away), `read-board.js` (reads only what the player can see), `patterns.md` (common ideas, wording and sources), `examples.md` (coach text beside a plain explanation). `docs/COACH-GUIDE.md` is the player's guide.
- **Approaches considered:** Claude with a skill (chosen: quick to try, answers follow-up questions, no change to the app's rules); a language model inside the app (needs internet, a paid key and a server to protect it); better built-in wording (free and offline, but no conversation).
- **Research:** no published odds for this kind of puzzle were found, so none are used. The named patterns and the findings on explanations are in `patterns.md`.
- **Limits:** desktop Chrome only. Claude sees the board when asked, not between questions.
- **Not built:** odd-and-even reasoning in the app's own coach; built-in wording modelled on the explanations that work.

## Next: lessons from a local model (tested 23 Dec 2026, not built)
- **Split of work:** the engine supplies the facts; the model only puts them into words. It gets the game summary, never the task of solving.
- **Connection:** the published site reached LM Studio on `127.0.0.1:1234` from Chrome once Chrome's local network permission was granted, and was blocked without it. LM Studio's server needs its CORS setting on, which lets any website call it (Chrome still asks per site).
- **Decision (23 Dec 2026):** don't build it that way. Leave CORS off, and have a local script read the exported spreadsheet and call LM Studio.
- **Model:** Gemma 4 E4B took 44 s to load and 48 s to write a short review in a fixed JSON shape (724 tokens, most of them reasoning). The JSON was valid; the advice was generic, so it needs richer facts or a better prompt. Qwen3.5 9B wasn't tried.

## Rules for phase 5, screenshot import (not built)
- The vision key never goes into the site or this repo. A small server of the owner's holds it.
- That server asks for a sign-in, limits how often it is called, and accepts only pictures up to a set size.
- The model's answer must pass a strict check (`isPuzzle` in `src/game.ts` covers the shape) before the solver sees it.
- The page's content policy (`vite.config.ts`) then needs that one server added.
