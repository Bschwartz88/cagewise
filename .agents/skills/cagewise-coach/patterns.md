# Common patterns, and how to say them
Last reviewed: 2026-12-25

Look here for the idea behind a proof, or when the player wants to learn a technique. The coach's text for the actual board always comes first. Examples say which size they are for; digits and totals change with the size.

"In a line" means all the cage's cells are in one row or column, so no digit repeats. A bent cage can repeat a digit (pattern 11).

## Facts by size
| | 7×7 | 8×8 | 9×9 |
|---|---|---|---|
| A full row or column adds up to | 28 | 36 | 45 |
| Two cells with one possible pair (sum) | 3, 4, 12, 13 | 3, 4, 14, 15 | 3, 4, 16, 17 |
| Two cells with one possible pair (difference) | 6 | 7 | 8 |
| Three in a line with one possible set (sum) | 6, 7, 17, 18 | 6, 7, 20, 21 | 6, 7, 23, 24 |
| Odd digits in each row | 4 | 4 | 5 |

## Patterns
**1. A cage with few choices.** Very small or very large targets leave little room. *7×7: a two-cell 12+ is 5 and 7.* Say: "Only one pair makes 12 here, so you know both digits, just not the order."

**2. What's left after a placed digit.** Take the placed digit off the target and look at the smaller cage. *A bent 12+ with a 6 below the corner leaves 6 for the two cells on top: 1 and 5, or 2 and 4.* Say: "Forget the 12. With the 6 in, these two just need to make 6."

**3. The row has a fixed total.** Cages that lie fully inside a row take a known share, and the rest is for the other cells. Say: "A full row is always 28, and these cages already cover 25 of it."

**4. Too big or too small.** Compare what is needed with the most or least the cells can give. *7×7: three in a line making 16 must include the 7, since 6, 5 and 4 reach only 15.* Say: "Even the biggest digits left can't get there."

**5. Products give away 5 and 7.** Only 5 itself puts a 5 into a product here, and the same goes for 7. *Three in a line making 70× are 2, 5 and 7.* Say: "70 can't happen without a 5 and a 7."

**6. Spoken-for digits.** A cage can own a digit in a row before you know which cell has it. *7×7: a 3+ pair in a row uses up 1 and 2, so an 8+ pair in the same row must be 3 and 5.* Say: "We don't know which is which, but the 1 and 2 are taken."

**7. Two cells, two digits.** Two cells in a line that can both hold only the same two digits keep them. It works for three cells and three digits too. Say: "Those two cells will use up the 3 and the 8, whichever way round."

**8. One home left.** Turn the question around: not "what goes in this cell?" but "where can the 7 go in this row?" Say: "Every other cell in the row refuses a 7, so it has to be here."

**9. Neighbors that clash.** Test each choice of one cage against a cage in the same row. *7×7: a three-cell 24× in a line is 1, 4, 6 or 2, 3, 4, so it always has the 4. A 3− pair in that row is then 2 and 5, or 3 and 6. If the 24× were 2, 3, 4, both pairs would fail. So it is 1, 4, 6, and the pair is 2 and 5.* Say: "Pick this one, and the cage next door has nothing left."

**10. Odd or even.** A row's total is fixed, so if you know whether every other cage in it is odd or even, the last one has no choice. A two-cell − cage is odd when its number is odd and even when it is even. A two-cell 3÷ is always even. *7×7: a row holds a 1, a 1− pair, a 2− pair and a 12× pair. The 1 and the 1− are odd, the 2− is even, so together they are even. The row's 28 is even too, so the 12× pair must be even: 2 and 6, not 3 and 4.* Say: "Never mind the exact digits. This pair has to add up to an even number." The app's coach doesn't use this idea, so use it only to reach a result the coach also shows.

**11. Bent cages can repeat.** Cells that share no row or column may hold the same digit. *7×7: an L-shaped 15+ can be 7, 1, 7 with the 1 in the corner.* Say: "These two never see each other, so both can be 7."

**12. Same two columns in two rows (X-wing).** If a digit can go only in the same two columns in each of two rows, those two rows use up that digit in both columns. Say: "However these two rows turn out, they take both 4s, so no other row gets one in those columns."

**Don't use:** arguments that start from "there is only one solution", such as "these two cages can't hold the same pair, or you could swap them". They appear in one of the sources, but they skip the reasoning.

## What makes an explanation easy to follow
- **Few steps, and few that lean on each other.** In a study of over 2,000 Sudoku puzzles, difficulty came from how complex each step is and how steps depend on one another [1]. It measured solving, not explaining, so treat this as a sensible guess.
- **Lean on what is already known.** Work on step-by-step explanations rates established facts as easier to use than going back to the clues [2]. Its authors didn't test that on people.
- **Give reasons, not just results.** In a 2025 study an AI model solved small Sudokus and explained them. Experts called few of the explanations clear or justified; missing reasons, no clear order and misused terms were the main faults [3]. That model had no solver's proof to work from. You do.

No published odds for KenKen-style cages turned up in a search on 25 Dec 2026. The app counts them exactly for the board in play.

## Sources
Ideas are retold in our own words, with our own examples.
1. R. Pelánek, *Human Problem Solving: Sudoku Case Study*, 2011. https://www.fi.muni.cz/~xpelanek/publications/sudoku-tr.pdf
2. B. Bogaerts, E. Gamba, T. Guns, *A framework for step-wise explaining how to solve constraint satisfaction problems*, 2021. https://arxiv.org/abs/2006.06343
3. Maiya and others, *Explaining Puzzle Solutions in Natural Language: An Exploratory Study on 6x6 Sudoku*, 2025. https://arxiv.org/abs/2505.15993
4. H. Reiter, J. Thornton, P. Vennebush, *Using KenKen to Build Reasoning Skills* (odd and even, stacked cages, X-wing). https://webpages.charlotte.edu/~hbreiter/NCTM.pdf
5. T. Davis, *Kenken for Teachers*, 2010 (limits, products, row totals). https://mathcircle.berkeley.edu/sites/default/files/archivedocs/2009_2010/lectures/0910lecturespdf/kenken_tom_davis.pdf
6. D. Levy, KenKen tutorial for experts (testing the two choices of a cage). https://www.kenkenpuzzle.com/howto_hard
7. A. Stuart, *Rule of 21* (row totals on a 6×6). https://www.sudokuwiki.org/Rule_of_21
