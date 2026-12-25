# Project card: Cagewise

- Name: Cagewise
- Status: testing
- Purpose: Number-cage puzzles from 7x7 to 9x9 for Chrome and iPhone, with a coach that proves each move and warns when one is a guess. A Claude skill explains the proofs in plain words.
- Built with: Claude Code, 22 Dec 2026
- Last updated: 25 Dec 2026, Claude Code, whole-cage odds removed; Claude skill that explains the coach in plain words, with a guide; all published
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
