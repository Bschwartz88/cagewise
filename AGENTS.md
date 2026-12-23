# Cagewise: instructions for any AI

Read `PROJECT-CARD.md` and `HANDOFF.md` first. The general rules are in `Projects\AGENTS.md`. This file holds only what is special to this project.

- **This repo is public.** No names, email addresses, user-folder paths or keys in any file. Commits use the neutral author already set in this repo's git config.
- **No trial and error in the app.** `src/engine/logic.ts` and `src/coach` may only remove digits by proof. A search may exist in `test/helpers.ts`, nowhere else. Reason: it is the owner's main requirement.
- **The coach never reads `puzzle.solution`.** Only Check does (`src/game.ts`).
- **Hard math and pencil marks stay apart.** Anything that uses a note must say so on screen.
- **A push to `main` publishes the site.** Ask the owner before pushing.
- **Browser tests:** `npm run test:e2e`. It uses Chrome with a blank profile, and WebKit from `.browsers` inside this project (the owner approved WebKit for testing Cagewise only). If `.browsers` is missing, set `PLAYWRIGHT_BROWSERS_PATH` to that folder and run `node node_modules/@playwright/test/cli.js install webkit`.
- **Pictures to look at:** `node scripts/e2e.mjs shots` after a build; they land in `.taste-skill\shots`.
- **Local copy:** `npm run dev`, then `http://127.0.0.1:8745/cagewise/`. It keeps a separate saved game from the published site.
