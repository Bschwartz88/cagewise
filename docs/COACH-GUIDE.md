# How to play with the coach and Claude

Step by step, from opening Claude to the end of a game. This covers the coach, not the rules of the puzzle.

## One time only: connect Chrome
1. Open Chrome and install the Claude extension from https://claude.ai/chrome.
2. Sign in to the extension with the same account you use for Claude Code.
3. Restart Chrome.

## Start a session
1. Open Chrome, in the profile where you installed the Claude extension.
2. Open a new terminal (PowerShell) and go to the Cagewise folder. The coach command exists only when Claude starts there:
   ```
   cd "$HOME\Documents\Claude\Projects\Personal\Cagewise"
   ```
   If your copy is somewhere else, use that folder.
3. Type `claude --chrome` and press Enter. Use a small c: `--Chrome` gives an error.
4. Type `/chrome` and check that it says Chrome is connected. If it doesn't, see "If something goes wrong" below.
5. Type `/cagewise-coach open a game for me`. This loads the skill too, so there is nothing to load first.
6. If Chrome asks whether Claude may use the site, allow it.
7. Choose a size and level in the tab Claude opened, and press **Start puzzle**.
8. Play in that tab. Every tab has its own game, so Claude can't see one you start somewhere else.
9. Put the Claude window beside Chrome, so you can ask without losing sight of the board.

### If something goes wrong
- **`/cagewise-coach` is unknown, or you get an error about its arguments:** Claude was started in another folder. Type `/exit`, then start again from step 2.
- **Chrome isn't connected:** click the Claude icon in Chrome and check that you're signed in with the same account as Claude Code. Then restart Chrome, type `/exit` in Claude, and start again from step 1.

## On each move
1. Click the cell you want to work on.
2. Decide what you think goes there, and why, before you read the coach.
3. Read the two headlines at the top of the coach: the first is about the cell, the second about its cage.
4. Look at the colored tag beside each headline and do what it calls for:
   - **Certain:** it's proven. Make sure you see why, then place the digit.
   - **If your notes are right:** check those pencil marks first.
   - **Not settled** or **Guess warning:** don't place anything. Go to the row or column the coach suggests.
   - **Check your notes** or **Something is wrong:** fix that before you go on.
5. If the reason isn't clear, keep the cell selected and ask Claude (next section).
6. Place the digit, or add what you learned to your notes. Then pick the next cell.

## When you don't follow the reasoning
1. Leave the cell selected, so Claude reads the right proof.
2. Go to the Claude window and ask in your own words. For example:
   - "Why is this a 6? I don't follow the proof."
   - "Why can't it be a 3?"
   - "I think this is a 5 because the row needs one. Am I right?"
3. Still unclear? Say so:
   - "Explain that again, more simply."
   - "Take me through it one step at a time."
   - "Show me the same idea with a smaller example."
4. Go back to the board and say the idea to yourself in one sentence. If you can, you've got it.

## When you're stuck
1. Ask Claude: "Give me a hint, but not the answer."
2. Look where it points and try again.
3. Still stuck? Ask for the next hint, or press **Show a useful step** in the coach. That button moves your selection and counts as a tip in your game record.

## After the game
1. Before you close the tab, ask: "Which idea should I practice?" Claude sees only the board and this conversation, so it answers from what you asked about.
2. To play again, press **New puzzle** in the same tab.

## Good to know
- Claude looks at the board when you ask. It doesn't watch between questions.
- "Why?" gets the full reason, answer included. Ask for a hint if you don't want the answer.
- If Claude and the coach disagree, trust the coach. It checks every case, and Claude can slip.
- "This cage needs 7" means one of its cells is a 7. It doesn't say which one.
- No connection to Chrome? Paste the coach's text or a screenshot into Claude and ask the same questions.

## Look it up: the tags
| Tag | What it means | What to do |
|---|---|---|
| Certain | Proven from the digits on the board | Work out why, then use it |
| If your notes are right | Rests on your pencil marks | Check those notes first |
| Not settled | More than one digit still fits this cell | Look elsewhere, or narrow it down |
| Guess warning | Nothing settles this cage yet | Go to the row or column it suggests |
| Check your notes | Your notes contradict each other or rule out every option | Fix the notes before going on |
| Something is wrong | A digit on the board can't be right | Press Check, or undo |

## Look it up: the parts of the coach
- **Notes to cross off:** pencil marks that can't be right, with the reason. This is the quickest check on your notes.
- **Why can't this cell be...:** open it when you expected a digit that isn't offered.
- **Odds for each cell:** how often a digit turns up among the ways left to fill the cage. Use them to choose where to think next, never as a reason to place a digit.
- **Combinations:** the sets of digits that can still make the target. Click a crossed-out one to see what rules it out. When only two are left, look for a digit that appears in just one of them.
- **Row and column totals:** what the rest of the line must add up to. It's worth a look when several cages fit neatly inside one row or column.
- **Show a useful step:** gives a digit you can place now, if there is one, or the next useful deduction. It moves your selection and counts as a tip in your game record.
