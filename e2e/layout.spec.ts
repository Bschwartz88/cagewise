import { expect, test } from '@playwright/test';
import { cell, midGame, open, puzzle } from './setup';

for (const n of [7, 8, 9] as const)
  test(`${n}x${n} fits the screen and nothing collides`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const p = puzzle(n);
    await open(page, p, midGame(p));
    await page.evaluate(() => document.fonts.ready);
    const report = await page.evaluate(() => {
      const [w, h] = [innerWidth, innerHeight];
      const box = (e: Element) => e.getBoundingClientRect();
      const out: string[] = [];
      for (const s of ['.board', '.pad', '.top', '.top .btn:last-child', '.status']) {
        const b = box(document.querySelector(s)!);
        if (b.left < -2 || b.right > w + 2 || b.bottom > h + 1) out.push(`${s} leaves the screen: ${JSON.stringify(b)}`);
      }
      const b = box(document.querySelector('.board')!);
      if (Math.abs(b.width - b.height) > 1) out.push('board is not square');
      if (document.documentElement.scrollWidth > w) out.push('page scrolls sideways');
      // Ink boxes: digits have no descenders, so use cap height (0.727em in Inter) about the line box centre.
      const ink = (e: Element) => {
        const r = document.createRange(); r.selectNodeContents(e);
        const q = r.getBoundingClientRect(); const cap = parseFloat(getComputedStyle(e).fontSize) * 0.727;
        const mid = (q.top + q.bottom) / 2;
        return { left: q.left, right: q.right, top: mid - cap / 2, bottom: mid + cap / 2 };
      };
      for (const c of document.querySelectorAll('.cell')) {
        const f = box(c);
        const t = c.querySelector('.target');
        const marks = [...c.querySelectorAll('.digit, .notes i')].map((e) => [e.textContent, ink(e)] as const);
        for (const [d, m] of marks) {
          if (m.bottom > f.bottom - 1 || m.top < f.top || m.right > f.right || m.left < f.left) out.push(`${d} leaves ${c.getAttribute('aria-label')}`);
          if (!t) continue;
          const k = ink(t);
          if (k.right > f.right) out.push(`target leaves ${c.getAttribute('aria-label')}`);
          if (m.left < k.right && m.right > k.left && m.top < k.bottom && m.bottom > k.top) out.push(`${d} hits target in ${c.getAttribute('aria-label')}`);
        }
      }
      return out;
    });
    expect(report).toEqual([]);
    expect(errors).toEqual([]);
    const widths = await page.evaluate(() => ['.digit', '.btn', 'body'].map((s) => {
      const e = document.createElement('span');
      document.querySelector(s)!.append(e);
      const w = (t: string) => { e.textContent = t; return e.getBoundingClientRect().width; };
      const d = Math.abs(w('1111') - w('8888'));
      e.remove();
      return d < 0.1;
    }));
    expect(widths).toEqual([true, true, true]); // digits keep one width everywhere
    await cell(page, n * n - 1).click();
    await expect(cell(page, n * n - 1)).toHaveAttribute('aria-selected', 'true');
  });
