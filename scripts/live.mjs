// Checks the published site: loads, makes a puzzle, opens the coach, reloads offline (Chrome). Run: node scripts/live.mjs
// The address comes from CAGEWISE_URL, or from the GitHub remote of this copy.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.env.PLAYWRIGHT_BROWSERS_PATH = fileURLToPath(new URL('../.browsers', import.meta.url));
const { chromium, webkit, devices } = await import('@playwright/test');
const [, owner, repo] = /github\.com[/:]([^/]+)\/(.+?)(?:\.git)?$/.exec(execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim()) ?? [];
const url = process.env.CAGEWISE_URL ?? `https://${owner.toLowerCase()}.github.io/${repo}/`;
const run = async (name, type, launch, options) => {
  const b = await type.launch(launch);
  const c = await b.newContext(options);
  const p = await c.newPage();
  const errors = [];
  const hosts = new Set();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('request', (r) => hosts.add(new URL(r.url()).host));
  await p.goto(url);
  await p.getByRole('heading', { name: 'Choose a puzzle' }).waitFor(); // a blank profile is a first visit
  await p.getByText('9×9', { exact: true }).click();
  await p.getByText('Expert', { exact: true }).click();
  const t = Date.now();
  await p.getByRole('button', { name: 'Start puzzle' }).click();
  await p.locator('.scope', { hasText: '9×9 Expert' }).waitFor({ timeout: 40000 });
  const made = Date.now() - t;
  const analyze = p.getByRole('button', { name: 'Analyze cage' });
  if (await analyze.count()) await analyze.click();
  await p.getByRole('button', { name: 'Show a useful step' }).click();
  const step = await p.locator('.step p').textContent();
  const policy = await p.locator('meta[http-equiv=Content-Security-Policy]').count() === 1;
  let offline = 'not tried';
  if (type === chromium) {
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.reload();
    await p.waitForFunction(() => navigator.serviceWorker.controller);
    await c.setOffline(true);
    await p.reload();
    offline = await p.locator('.scope').textContent();
  }
  console.log(JSON.stringify({ name, made, policy, step, offline, hosts: [...hosts], errors }));
  await b.close();
};
await Promise.all([
  run('desktop chrome', chromium, { channel: 'chrome' }, { viewport: { width: 1440, height: 900 } }),
  run('iphone webkit', webkit, {}, devices['iPhone 15 Pro Max']),
]);
