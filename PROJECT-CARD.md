# Project card: Cagewise

- Name: Cagewise
- Status: testing
- Purpose: Number-cage puzzles from 7x7 to 9x9 for Chrome and iPhone, with a coach that shows the odds and warns when a move is a guess.
- Built with: Claude Code, 22 Dec 2026
- Last updated: 23 Dec 2026, Claude Code, levels moved down one and a harder Expert added (not published); coach tests a cell's digits against its row or column (not published)
- Runtime: node
- Environment: node_modules (plus a private WebKit for tests in .browsers)
- Start: _Launchers\Cagewise.bat (opens the published site in Chrome); on the iPhone, the same GitHub Pages address
- Port: 8745 (local copy, only while started); 8746 (browser tests, only while they run)
- Shared tools used: Node 22 (build and tests); Chrome (launcher; browser tests run it in the background with a blank profile); Git and GitHub CLI
- Writes outside its folder: none
- Internet: hosted on GitHub Pages; the game itself makes no calls once loaded
- Tests: npm test
- Git: public GitHub repo (nothing personal may go in it)
- Docs: HANDOFF.md, AGENTS.md, docs/DESIGN.md, docs/COACH-GUIDE.md, BRIEF.md, README.md
- Check row: Cagewise (scripts)
- Dashboard name: Cagewise
- Registered: 22 Dec 2026 (built to this standard)
