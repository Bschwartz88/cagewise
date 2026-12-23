# Cagewise: design (approved by the owner, 22 Dec 2026)

Source: `BRIEF.md` (the owner's PRD). Phases 1 to 4 are in scope. Phase 5 (screenshot import) waits for the owner's iPhone test.

## Why
A personal trainer for large number-cage puzzles (7x7 to 9x9). It teaches which digits the math supports and says plainly when a move would be a guess.

## Decisions
- **Hosting:** public GitHub repo with GitHub Pages (the plan does not host private repos). Nothing personal goes in it. No server, no accounts, no calls out.
- **Every puzzle has exactly one solution and never needs a guess.** The generator accepts a puzzle only if the logic solver (`src/engine/logic.ts`) finishes it. Its steps are all proofs, so finishing also proves there is one solution. The app contains no board search at all; a brute-force counter exists only in the tests, as an independent check.
- **Levels** are the techniques needed. Easy: cage combinations and singles. Medium: adds cage claims and naked pairs. Hard: adds triples, hidden pairs and line-to-cage claims.
- **Odds** are the PRD's formula: the share of remaining combinations that contain a digit. They treat each combination as equally likely.
- **Certainty has two grades.** "Hard math" uses only placed digits and cage math. Anything that uses pencil marks is conditional: "if your notes are right".
- **Mistakes:** repeats and broken cages show at once. Only Check compares with the solution. The coach never reads the solution.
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
