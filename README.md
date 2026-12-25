# Cagewise

Number-cage logic puzzles from 7×7 to 9×9, with a coach that does the math out loud. Play it on this repository's GitHub Pages site: `https://<repository owner>.github.io/cagewise/`

Pick a cell and the coach says what can go there, how likely each digit is, and whether any move in its cage is justified. Point at any percentage to see the working. When none is, it says so and points to a better place to look. It never uses trial and error.

- Every puzzle has one solution and can be finished by logic alone.
- "Certain" means hard math. Anything that relies on pencil marks says so.
- The percentages are the share of possible arrangements that put a digit in that cell. An arrangement is one way to fill the cage. They are not proof.
- Each visit starts a new, empty puzzle; a refresh keeps the one you are playing.
- Solved games are kept in your browser and can be saved as a spreadsheet from Settings.
- Everything runs on your device. After the first visit it works offline.

**On an iPhone:** open the address in Safari, tap Share, then Add to Home Screen.

**Keys:** arrows move, 1–9 places, Shift+1–9 adds a note, clicking the selected cell removes its digit and brings back its notes, Shift+click selects several cells for notes, A notes every digit, P keeps the pencil on, C shows or hides the coach, Esc clears a highlight, Backspace clears, Ctrl+Z undoes.

The `?` button in the coach explains the words cell and cage. [Getting the most from the coach](docs/COACH-GUIDE.md) covers the rest, including how to have Claude explain a proof in plain words.

## Development
Node 22 or later. `npm ci`, then `npm run dev` (port 8745), `npm test`, or `npm run test:e2e` (port 8746; needs Chrome, plus WebKit kept in `.browsers`). A push to `main` tests and publishes.

An independent project, not connected with any puzzle publisher or trademark owner.
