# Cagewise: design (approved by the owner, 22 Dec 2026)

Source: `BRIEF.md` (the owner's PRD). Phases 1 to 4 are in scope. Phase 5 (screenshot import) waits for the owner's iPhone test.

## Why
A personal trainer for large number-cage puzzles (7x7 to 9x9). It teaches which digits the math supports and says plainly when a move would be a guess.

## Decisions
- **Hosting:** public GitHub repo with GitHub Pages (the plan does not host private repos). Nothing personal goes in it. No server, no accounts, no calls out.
- **Every puzzle has exactly one solution and never needs a guess.** The generator accepts a puzzle only if the logic solver (`src/engine/logic.ts`) finishes it. Its steps are all proofs, so finishing also proves there is one solution. The app contains no board search at all; a brute-force counter exists only in the tests, as an independent check.
- **Levels** are the techniques needed. Easy: cage combinations and singles. Medium: adds cage claims and naked pairs. Hard: adds triples, hidden pairs and line-to-cage claims.
- **Odds** are the share of possible arrangements (ways to fill the cage's open cells) that use a digit, each counted as equally likely before notes. This replaced the PRD's count of combinations on 23 Dec 2026, with the owner's OK: the cage panel and the cell panel counted different things and disagreed. Both now come from `Analysis.fits`.
- **Every "no" has a reason.** Any digit hard math rules out of a cell can be explained (`src/coach/cannot.ts`); a test checks this along whole solves.
- **The cell comes first.** The coach answers for the selected cell, then for its cage, and labels which is which. "This cage must contain 7" was read as "this cell is 7".
- **Notes stay as written.** Placing a digit doesn't clear notes unless Settings says so. The coach reads `liveNotes`, which skips digits already placed on the same lines.
- **Each visit starts empty.** The game lives in the tab's `sessionStorage`: a refresh keeps it, closing the window ends it. A new visit makes a puzzle at the default size and level, or asks when there is no default. The owner chose this on 23 Dec 2026.
- **Removing a digit.** Clicking the selected cell removes its digit; a click from another cell only selects, so reading the coach is safe. Notes stay under a placed digit, unseen, and return when it goes. On the phone a quick double tap still opens the coach.
- **Certainty has two grades.** "Hard math" uses only placed digits and cage math. Anything that uses pencil marks is conditional: "if your notes are right".
- **Game record:** every move is logged with play time and what supported it (cage math, notes, or neither). The summary is made when the puzzle is solved and kept in IndexedDB; Settings exports a CSV. "Neither" is not called a guess, because the player may have reasoned it out.
- **Mistakes:** repeats and broken cages show at once. During play only Check compares with the solution; the record reads it after the puzzle is solved. The coach never reads the solution.
- **Look:** the PRD's colours, Inter and 1px cell lines win over the design skill where they differ.

## Approaches considered
1. Browser-only app on GitHub Pages (chosen): installs on the iPhone and works offline.
2. Local server on the PC: private, but no iPhone install and useless away from home.
3. Generate freely, then search for uniqueness: simpler, but allows puzzles that logic can't finish.

## Parts
| Folder | Job |
|---|---|
| `src/engine` | Types, combinations, arrangements, logic solver |
| `src/coach` | Cage analysis, odds, verdicts, sentences, next step |
| `src/generator` | Latin square, cages, levels; runs in a web worker |
| `src/components` | Board, coach panel, number pad, dialogs |

## Next: lessons from a local model (tested 23 Dec 2026, not built)
- **Split of work:** the engine supplies the facts; the model only puts them into words. It gets the game summary, never the task of solving.
- **Connection:** the published site reached LM Studio on `127.0.0.1:1234` from Chrome once Chrome's local network permission was granted, and was blocked without it. LM Studio's server needs its CORS setting on, which lets any website call it (Chrome still asks per site).
- **Model:** Gemma 4 E4B took 44 s to load and 48 s to write a short review in a fixed JSON shape (724 tokens, most of them reasoning). The JSON was valid; the advice was generic, so it needs richer facts or a better prompt. Qwen3.5 9B wasn't tried.
