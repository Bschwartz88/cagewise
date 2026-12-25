// Reads a Cagewise board from the page, for an AI that explains it. Run it in the game's tab.
// It reads only what the player can see. It must never read sessionStorage: the solution is in there.
(() => {
  const cells = [...document.querySelectorAll('[data-cell]')];
  if (!cells.length) return JSON.stringify({ problem: 'No board on this page. Is a puzzle open?' });
  const n = Math.sqrt(cells.length);
  const name = (i) => `R${Math.floor(i / n) + 1}C${(i % n) + 1}`;
  const text = (q) => document.querySelector(q)?.innerText.trim() ?? null;
  const placed = {}, notes = {}, cages = {};
  let selected = null;
  for (const el of cells) {
    const i = Number(el.dataset.cell);
    const label = el.getAttribute('aria-label');
    const digit = /, digit (\d)/.exec(label), noted = /, notes ([\d ]+)/.exec(label);
    if (digit) placed[name(i)] = Number(digit[1]);
    if (noted) notes[name(i)] = noted[1].trim().split(' ').map(Number);
    if (el.classList.contains('is-selected')) selected = name(i);
    const cage = (cages[el.dataset.cage] ??= { target: /, cage ([^,]+)/.exec(label)[1], cells: [] });
    cage.cells.push(name(i));
  }
  return JSON.stringify({
    puzzle: text('.scope'), status: text('.status'), selected, placed, notes,
    cages: Object.values(cages).map((c) => `${c.target}: ${c.cells.join(' ')}`),
    coach: text('.coach') ?? 'The coach is hidden. The C key or the Show coach button brings it back.',
  });
})()
