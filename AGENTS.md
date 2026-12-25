# Cagewise: instructions for any AI

Read `PROJECT-CARD.md` and `HANDOFF.md` first. The general rules are in `Projects\AGENTS.md`. This file holds only what is special to this project.

- **This repo is public.** No names, email addresses, user-folder paths or keys in any file. Commits use the neutral author already set in this repo's git config.
- **No trial and error in the app.** `src/engine/logic.ts` and `src/coach` may only remove digits by proof. A search may exist in `test/helpers.ts`, nowhere else. Reason: it is the owner's main requirement.
- **The coach never reads `puzzle.solution`.** During play only Check does (`src/game.ts`). `summarize` in `src/record.ts` may read it once the puzzle is solved.
- **Odds are for cells only.** The cell odds and the "why" card come from `Analysis.fits`. Don't bring back percentages for a whole cage: the owner found them unhelpful and had them removed.
- **Hard math has a fixed reach.** Never let `src/coach/facts.ts` run until nothing changes, and never feed it the solver's full result. Reason: that solves the puzzle, so the coach would give every answer away.
- **Say cell or cage.** A cell is one square, a cage is the outlined group. Coach text must make clear which it is about.
- **Hard math and pencil marks stay apart.** Anything that uses a note must say so on screen.
- **Explaining a board to the player:** follow `.agents/skills/cagewise-coach/SKILL.md`. It reads the page through `data-cell`, `data-cage` and the cells' labels, so keep those when you change `src/components/Board.tsx` (`e2e/desktop-reader.spec.ts` checks it). Claude Code finds the skill through `.claude\skills`, a link that isn't in git. On a new copy, make it again: `New-Item -ItemType Junction -Path .claude\skills -Target <full path to .agents\skills>`.
- **A push to `main` publishes the site.** Ask the owner before pushing.
- **Browser tests:** `npm run test:e2e`. It uses Chrome with a blank profile, and WebKit from `.browsers` inside this project (the owner approved WebKit for testing Cagewise only). If `.browsers` is missing, set `PLAYWRIGHT_BROWSERS_PATH` to that folder and run `node node_modules/@playwright/test/cli.js install webkit`.
- **Pictures to look at:** `node scripts/e2e.mjs shots` after a build; they land in `.taste-skill\shots`.
- **Local copy:** `npm run dev`, then `http://127.0.0.1:8745/cagewise/`. It keeps a separate saved game from the published site.
