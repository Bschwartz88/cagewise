# Handoff: Cagewise

Newest section first. Write each section for an AI that has never seen this project. Rules: `Projects\PROJECT-STANDARD.md`.

## 23 Dec 2026, Claude Code: the owner's first feedback, built locally
- State: committed on `main`, **not pushed**, so the published site is still the first version. 43 unit and 36 browser tests pass.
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
