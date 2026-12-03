/* Shoots the two act clips as they play on the page (1280 wide): poster, then every 2 s until they end.
   node media/presentation/review-clips.mjs → media/presentation/raw/review/clip<n>-<t>.png */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const PAGE = pathToFileURL(new URL('shipped-features.html', import.meta.url).pathname).href;
const OUT = new URL('raw/review/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(PAGE);
const vids = page.locator('video[data-once]');
for (let i = 0; i < (await vids.count()); i++) {
  const v = vids.nth(i);
  await v.scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  const dur = await v.evaluate((el) => new Promise((r) => (el.duration ? r(el.duration) : el.addEventListener('loadedmetadata', () => r(el.duration)))));
  console.log('clip', i, 'duration', dur);
  for (let t = 0; t <= dur + 1; t += 2) {
    await v.screenshot({ path: `${OUT}clip${i}-${String(t).padStart(2, '0')}.png` });
    await page.waitForTimeout(2000);
  }
}
await browser.close();
