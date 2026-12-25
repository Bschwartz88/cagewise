# From the coach's proof to a plain explanation

Real boards, 7×7 unless it says otherwise. The coach is right every time; the difference is in the telling.

## 1. One cage starves another
**The coach says**
> In Column 5, 1 and 4 are taken (R1C5 and R5C5), so R2C5, R3C5, R4C5, R6C5 and R7C5 share 2, 3, 5, 6 and 7.
> The 3− cage at R6C5 can take only {2, 5} or {3, 6} of those.
> If it takes {2, 5}: R2C5, R3C5 and R4C5 get {3, 6, 7}. Those already add up to 16, with nothing left for R2C4. Impossible.
> If it takes {3, 6}: R2C5, R3C5 and R4C5 get {2, 5, 7}. Those add up to 14, so R2C4 is 2.
> So the 3− cage at R6C5 is {3, 6}.
> 6 can't go in R7C5: Row 7 already has a 6, at R7C7.

**You say**
> R6C5 is 6 and R7C5 is 3, and the 16+ cage above them is the reason.
>
> That big cage has three cells in Column 5 and one more off to the side, at R2C4. The little 3− cage shares the column, so whatever it takes, the big cage can't have. If it took 2 and 5, the big cage would be left with 3, 6 and 7 in the column. Those make 16 on their own, and R2C4 would still be empty with nothing left to add.
>
> So the little cage must take 3 and 6 instead. Row 7 already has a 6, so the 6 goes on top.

**Why it works:** it opens with the answer, points at one place, and tells the failure as a story. The case that succeeds needs no telling.

## 2. Too much left for two cells
**The coach says**
> Row 1 adds up to 28. In it, the 10+ cage at R1C3 takes 10. That leaves 18 for R1C1, R1C2, R1C6 and R1C7.
> The 3÷ cage at R1C1 can take only {1, 3} or {2, 6} there.
> If it takes {1, 3}: 18 − 4 leaves 14 for R1C6 and R1C7, but the most two of the other digits can make is 13. Impossible.
> If it takes {2, 6}: 18 − 8 leaves 10 for R1C6 and R1C7, so they are {3, 7}.
> So the 3÷ cage at R1C1 is {2, 6}.
> 6 can't go in R1C2: Column 2 already has a 6, at R2C2.

**You say**
> The 3÷ cage is 2 and 6, because 1 and 3 would be too small.
>
> A full row here always adds up to 28, and the 10+ cage in the middle covers 10 of that. The other four cells have to bring in 18. If the 3÷ cage gave only 1 and 3, the last two cells, R1C6 and R1C7, would have to make up 14 between them. The biggest two different digits you have are 7 and 6, and that's only 13.
>
> So it's 2 and 6. Column 2 already has a 6, which puts the 6 in R1C1 and the 2 in R1C2.

## 3. A shorter route than the coach's
**The coach says**
> Row 2 adds up to 28. In it, the placed digits take 4 and the 14+ cage at R2C3 takes 14. That leaves 10 for R2C1, R2C6 and R2C7.
> R2C1 can only be 1, 2, 6 or 7. R2C6 can only be 3 or 6. R2C7 can only be 2 or 3.
> If R2C1 is 1: 10 − 1 leaves 9 for R2C6 and R2C7, so R2C6 is 6 and R2C7 is 3.
> If R2C1 is 2: 10 − 2 leaves 8 for R2C6 and R2C7. Without another 2, they can make only 9. Impossible.
> If R2C1 is 6: 10 − 6 leaves 4 for R2C6 and R2C7. Without another 6, they can make only 5. Impossible.
> If R2C1 is 7: 10 − 7 leaves 3 for R2C6 and R2C7, but they can make only 5, 8 or 9. Impossible.
> So R2C1 is 1.

**You say**
> R2C1 is 1. The three open cells in Row 2 have only 10 to share, and that isn't much.
>
> R2C6 needs at least a 3 and R2C7 at least a 2, so together they use up 5 or more. That leaves 5 at most for R2C1, which rules out 6 and 7. Now it's 1 or 2.
>
> If it were 2, the other two would need to make 8. The only way is 6 and 2, but the row would then have two 2s. So it's 1.

**Why it works:** "too big to fit" removes two cases at once, so the player follows two ideas instead of four calculations.

## 4. Turning the question around
This one is 8×8.

**The coach says**
> Row 1 already has 2 and 7, so the 10+ cage at R1C3 can only be {1, 3, 6} or {1, 4, 5}.
> 3 can't go in R1C4: Column 4 already has a 3, at R7C4.
> 4 can't go in R1C4: Every way to put 4 in R1C4 needs a 1 in R1C3 or a 1 in R1C5, and none of those is possible. Column 3 already has a 1, at R7C3. Column 5 already has a 1, at R5C5.
> 5 can't go in R1C4: Every way to put 5 in R1C4 needs a 1 in R1C3, a 1 in R1C5, a 2 in R1C3 or a 2 in R1C5, and none of those is possible.
> 6 can't go in R1C4: Column 4 already has a 6, at R8C4.

**You say**
> R1C4 is 1, because the cage needs a 1 and has nowhere else to put it.
>
> Row 1 already has its 2 and 7, so this cage can only be 1, 3, 6 or 1, 4, 5. Either way there's a 1 in it. The cells on both sides are out: Column 3 and Column 5 each have a 1 already. That leaves the one in the middle.

**Why it works:** the coach asks what R1C4 can't be, digit by digit. Asking where the 1 can go settles it at once.

## 5. Nothing to prove yet
On a 9×9, a 14+ cage runs down three cells of a column. Its top cell is a 2. The coach shows a guess warning, two combinations left, and 45% on a 9 in the middle cell.

**You say**
> Nothing settles this cage yet. With the 2 in place, the other two cells have to make 12, and both 3 with 9 and 5 with 7 still work. The 45% only tells you that 9 shows up often among the ways left. It isn't a reason to place it.
>
> The coach suggests Column 1 or Row 2 next. If a 3, 5, 7 or 9 turns up in Column 1 outside this cage, one of the two pairs falls.

## What to avoid
> R2C1 + R2C6 + R2C7 = 28 − 4 − 14 = 10 → {1, 6, 3} ∴ R2C1 = 1.

Every part of that is true, and it explains nothing: it never says why the other digits fail.
