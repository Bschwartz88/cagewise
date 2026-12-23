import { test } from '@playwright/test';
import { analyzeCage } from '../src/coach/analyze';
import { midGame, open, puzzle } from './setup';

// Pictures for a person to look at, saved in .taste-skill/shots. Nothing here can fail on looks.
for (const theme of ['light', 'dark'])
  test(`pictures ${theme}`, async ({ page }, info) => {
    const p = puzzle(9, 'hard', 2);
    const g = midGame(p);
    // Sparse play: few digits, some notes, so the odds are worth reading.
    const values = g.values!.map((v, i) => (i % 17 === 0 ? p.solution[i] : 0 * v));
    const notes = g.notes!.map((m, i) => (values[i] || i % 4 === 1 ? 0 : m));
    const mixed = p.cages.find((c) => { const a = analyzeCage(p, { values, notes }, c.id); return a.verdict === (theme === 'light' ? 'guess' : 'lean') && a.leans.length; });
    const at = (s: string) => ({ path: `.taste-skill/shots/${info.project.name}-${theme}-${s}.png` });
    await open(page, p, { values, notes, selected: mixed?.cells[0] ?? 40 }, theme);
    const analyze = page.getByRole('button', { name: 'Analyze cage' });
    const phone = (await analyze.count()) > 0;
    if (phone) { await page.screenshot(at('board')); await analyze.click(); await page.waitForTimeout(350); }
    await page.screenshot(at('coach'));
    await page.locator('.shape-cell li button').first().click();
    await page.screenshot(at('why'));
    await page.locator('.why').getByRole('button', { name: 'Close' }).click();
    await page.locator('.coach').evaluate((e) => { e.parentElement!.scrollTop = 420; });
    await page.screenshot(at('coach-lower'));
    await page.getByRole('button', { name: 'Show a useful step' }).click();
    await page.locator('.coach').evaluate((e) => { e.parentElement!.scrollTop = 0; });
    await page.waitForTimeout(300);
    await page.screenshot(at('step'));
    if (phone) await page.getByRole('button', { name: 'Close coach' }).click();
    await page.waitForTimeout(300);
    await page.getByRole('button', { name: 'New puzzle' }).click();
    await page.screenshot(at('new'));
  });
