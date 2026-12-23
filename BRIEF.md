# Product Requirements Document (PRD): Statistical KenKen Trainer

## 1. Executive Summary

**Product Name:** StatKen (Working Title)  
**Target Platform:** Progressive Web App (PWA) optimized for **Windows Desktop (Chrome)** and **iPhone (Mobile Safari / Chrome)** — Personal Use Only  
**Objective:** Build a lightweight, highly readable KenKen puzzle trainer for larger grids ($7 \times 7$, $8 \times 8$, and $9 \times 9$). The app features an intelligent **Deductive & Statistical Coach** that uses combinatorics, constraint propagation, and probability—*never* brute-force trial and error—to teach the player how to identify high-probability candidates and recognize when a move is a pure guess.

## 2. Core Gameplay Mechanics

* **Grid Sizes:** Focused exclusively on larger, challenging grids: **$7 \times 7$, $8 \times 8$, and $9 \times 9$**.
* **Latin Square Constraint:** Every row and column must contain the digits $1$ through $N$ with no repeats.
* **Arithmetic Cages:** Heavily outlined groups of cells containing a target number and an operator ($+$, $-$, $\times$, $\div$).
* **Pencil Marks (Candidate Notes):** Users can toggle candidate notes (typically 1–4 digits) inside individual cells. These notes actively feed into the Statistical Coach.

## 3. The "Statistical & Deductive Coach" (Core Differentiator)

When a user clicks/taps on any cage, the **Analysis Panel** (sidebar on Desktop, slide-up drawer on iPhone) updates in real time.

### 3.1 Strict Algorithmic Constraint: No Trial-and-Error
* The coaching engine **MUST NOT** use depth-first search (DFS), backtracking, or full-board lookahead.
* It must evaluate the board strictly using human-solvable logic: combinatorics, Latin square eliminations, pencil-mark interactions, and probability.

### 3.2 Mathematical & Statistical Analysis Engine
When a cage is selected, the engine executes a multi-layered filter:

1. **Valid Tuple Generation:** Generate all mathematical combinations of digits $\{1 \dots N\}$ that satisfy the cage's target and operator, strictly respecting cage geometry (e.g., straight-line cages cannot repeat digits; L-shaped or T-shaped cages can repeat digits in non-aligned cells).
2. **Hard Board-State Filtering:** Eliminate any tuple that conflicts with *officially placed* digits in the intersecting rows and columns.
3. **Pencil-Mark Awareness (Soft Constraints & Cross-Cage Odds):**
   * If the clicked cage has pencil notes (typically $\le 4$ candidates per cell), restrict or weight the analysis based on those user-noted candidates.
   * **Row/Column Pencil-Mark Scanning:** Inspect pencil notes in *other* cages sharing the same row or column.
     * *Locked Candidates / Naked Subsets:* If a row/column has a naked pair (e.g., two cells with only `{3, 7}` in pencil), treat `3` and `7` as effectively claimed in that row/column and explain the elimination.
     * *Probabilistic Weighting:* If a digit $d$ appears as a pencil candidate in $k$ other cells in the same row/column (e.g., a cell with `{2, 5}` gives `2` a $50\%$ claim on that cell), factor that contention into the odds of $d$ belonging in the clicked cage.
4. **Frequency & Probability Calculation:**
   * Calculate the marginal probability of each digit appearing in the cage across all remaining valid tuples:
     $$P(d \in C) = \frac{\text{Number of valid tuples containing } d}{\text{Total number of valid tuples}}$$
   * Adjust odds when row/column pencil-mark contention applies, clearly separating **Hard Math** (100% certain eliminations) from **Pencil-Mark Odds** (probabilistic leans based on user notes).
5. **The "Guessing" Detector (Ambiguity Threshold):**
   * If no single digit has a $100\%$ certainty and the probability distribution is flat (high entropy / tied likelihoods), output a **"No Justified Move / Guess Warning"**.
   * *Example Output:* *"There are 4 equally valid combinations remaining for this cage. The math does not justify selecting a candidate here—doing so would be a guess. Try narrowing down candidates in Row 4 or Column 6 first."*

### 3.3 Human-Readable Math Explanations
* **Certainty / Forced Moves:** *"In a $7 \times 7$ grid, a 2-cell $+12$ cage has only one valid combination: $\{5, 7\}$."*
* **Pencil-Mark Interaction:** *"Because Row 3 has a `{4, 8}` pencil pair in another cage, combinations using `4` or `8` in this cell are eliminated, leaving `{2, 6}` as the only valid pair."*
* **Statistical Lean:** *"Out of 6 valid combinations for this $24\times$ cage, `4` appears in 5 of them ($83.3\%$). Combinations using `6` are excluded because `6` is already placed in Column 2."*

## 4. UX, Responsive Design & Readability (Desktop & iPhone)

Because $7 \times 7$, $8 \times 8$, and $9 \times 9$ grids are dense, **readability is a primary engineering requirement**, especially on iPhone screens.

### 4.1 Visual & Typography Standards
* **High-Contrast Cage Borders:** Distinct, thick solid borders (`2.5px–3px`) for cage boundaries vs. subtle, light-gray hairline borders (`1px`) for internal cells.
* **Cage Target Labels:** Positioned cleanly in the top-left corner of the anchor cell using a crisp, high-legibility sans-serif/tabular font (`Inter` or `JetBrains Mono`) so numbers like `18×` or `12+` never collide with placed digits or pencil marks.
* **Color Palette:** Clean, distraction-free light mode (warm off-white background `#F8F9FA`, crisp dark charcoal text `#1A1A1A`) with an optional Dark Mode. Use a gentle highlight tint for the currently selected cage and its intersecting row/column.
* **Pencil Marks Layout:** Render pencil marks in a structured $3 \times 3$ mini-grid inside each cell so digits `1`–`9` always occupy fixed spatial positions, making them effortless to scan at a glance.

### 4.2 Responsive Layout Strategy
* **Desktop (Chrome PWA):**
  * **Two-Column Split:** Large centered KenKen grid on the left ($65\%$ width), persistent **Statistical Coach Sidebar** on the right ($35\%$ width).
  * Full keyboard support (Arrow keys to navigate, `1-9` to enter, `Shift + 1-9` or `P` toggle for pencil marks, `Backspace` to clear).
* **iPhone (Mobile Safari / Chrome PWA):**
  * **Viewport-Locked Layout:** No accidental page scrolling or pinch-zooming while playing.
  * **Edge-to-Edge Grid:** Maximize horizontal width (`100vw - 16px` padding) so a $9 \times 9$ grid remains tappable and legible.
  * **Compact Number Pad:** Fixed bottom bar with large, thumb-friendly buttons (`1`–`9`, `Pencil Toggle`, `Erase`, and `Analyze Cage`).
  * **Slide-Up Coach Drawer:** Tapping "Analyze Cage" (or double-tapping a cage) opens a clean bottom sheet displaying the statistical breakdown without permanently shrinking the board.

## 5. Screenshot-to-Puzzle Importer (Phase 5 / Mobile Enhancement)

Once core gameplay and performance are validated on iPhone, add the ability to import puzzles from screenshots (e.g., from a KenKen app, newspaper, or website).

* **User Flow:** Tap "Import Screenshot" $\rightarrow$ Select image from iPhone Photo Library (or paste from clipboard on Desktop) $\rightarrow$ Preview & Quick-Edit Grid $\rightarrow$ Play.
* **Architecture Options (Low Resource Usage):**
  * **Option A (Recommended - High Accuracy, Zero Local CPU):** Send the uploaded screenshot to a lightweight multimodal Vision API (e.g., Gemini Flash / Claude Haiku) with a strict JSON schema prompt that returns the grid size $N$, cage cell coordinates, target numbers, and operators.
  * **Option B (100% Offline):** Client-side OpenCV.js + Tesseract.js for grid line detection and OCR. *(Note: Significantly harder to tune for varying cage border thicknesses and fonts; Option A is strongly preferred for personal use).*
* **Verification Step:** Always display a quick "Confirm Grid" overlay where the user can tap any misread operator or target number to fix it before starting the game.

## 6. Technical Architecture & Efficiency

* **Frontend Stack:** **TypeScript + React + Vite**
* **Styling:** **Tailwind CSS**
* **Testing:** **Vitest** (unit tests for combinatorics, pencil-mark logic, and probability math)
* **PWA Configuration:** `vite-plugin-pwa` with proper Apple iOS meta tags (`apple-mobile-web-app-capable`, `viewport-fit=cover`, touch icons) for a native-feeling iPhone Home Screen app.
* **Performance & Memory:**
  * 100% client-side execution for gameplay and math (zero backend needed unless using Vision API for screenshot import).
  * **Memoization:** Cache base valid tuples for `(gridSize, cageSize, operator, target)` so clicking any cage on a $9 \times 9$ board calculates odds in $< 5\text{ms}$.

## 7. Phased Implementation Plan (For Antigravity / Claude Code)

### Phase 1: Pure Math & Combinatorics Engine (`src/engine/`)
* Define strict TypeScript interfaces for `Grid`, `Cell`, `Cage`, and `PencilMarks`.
* Implement valid tuple generation for $7 \times 7$, $8 \times 8$, and $9 \times 9$ grids, respecting cage geometry.
* Write Vitest unit tests for edge cases (L-shaped cages, division/subtraction order, large multiplication targets).

### Phase 2: Statistical Coach & Pencil-Mark Analyzer (`src/coach/`)
* Implement hard board-state filtering (placed numbers).
* Implement row/column pencil-mark scanner (naked subsets + probabilistic contention).
* Implement the probability calculator, "Guess Warning" threshold, and natural language explanation generator.

### Phase 3: Random Puzzle Generator (`src/generator/`)
* Build a fast client-side Latin square generator for $N \in \{7, 8, 9\}$.
* Build a random-walk cage partitioner (cages of size 1–4) with balanced arithmetic operators.

### Phase 4: High-Readability Responsive UI & PWA (`src/components/`)
* Build the Desktop split-view and iPhone mobile-first layout with the $3 \times 3$ pencil-mark cell design.
* Implement touch-friendly controls, keyboard shortcuts, and the slide-up Coach Drawer.
* Configure `vite-plugin-pwa` for Chrome Desktop and iPhone Home Screen installation.

### Phase 5: Screenshot-to-Puzzle Importer (`src/importer/`)
* *(Conditional on Phase 4 iPhone performance testing)*
* Build the image upload UI, Vision-API JSON parser, and quick-edit verification screen.