# Cagewise

Number-cage logic puzzles from 7×7 to 9×9, with a coach that does the math out loud. Play it at https://bschwartz88.github.io/cagewise/

Tap a cage and the coach shows which digit combinations are left, how often each digit appears in them, and whether any move is justified. When none is, it says so and points to a better place to look. It never uses trial and error.

- Every puzzle has one solution and can be finished by logic alone.
- "Certain" means hard math. Anything that relies on pencil marks says so.
- The percentages are the share of remaining combinations that use a digit. They are not proof.
- Everything runs on your device. After the first visit it works offline.

**On an iPhone:** open the address in Safari, tap Share, then Add to Home Screen.

**Keys:** arrows move, 1–9 places, Shift+1–9 adds a note, P keeps the pencil on, Backspace clears, Ctrl+Z undoes.

## Development
Node 22 or later. `npm ci`, then `npm run dev` (port 8745), `npm test`, or `npm run test:e2e` (port 8746; needs Chrome, plus WebKit kept in `.browsers`). A push to `main` tests and publishes.

An independent project, not connected with any puzzle publisher or trademark owner.
