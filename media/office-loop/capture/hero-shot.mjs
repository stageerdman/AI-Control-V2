// Stills of the hero mock over the loop: node hero-shot.mjs <hero.html> <outPrefix> [width] [height] [seconds...]
// e.g. node hero-shot.mjs "../../../updates/.../hero-mock.html" ../raw/hero 1440 900 1 10 19.5
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [file, prefix, w = '1440', h = '900', ...times] = process.argv.slice(2);
mkdirSync(dirname(resolve(prefix)), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('requestfailed', (r) => errors.push(`failed: ${r.url()}`));
await page.goto(pathToFileURL(resolve(file)).href);
await page.waitForFunction(() => document.querySelector('video')?.readyState >= 2, null, { timeout: 15000 });
for (const t of times.length ? times : ['1', '10', '19.5']) {
  await page.evaluate(async (s) => {
    const v = document.querySelector('video');
    v.pause();
    v.currentTime = s;
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }));
  }, Number(t));
  await page.waitForTimeout(300);
  const out = `${prefix}_${w}x${h}_${t}s.png`;
  await page.screenshot({ path: out });
  console.log(out);
}
console.log('video src:', await page.evaluate(() => document.querySelector('video').currentSrc));
console.log(errors.length ? errors.join('\n') : 'no errors');
await browser.close();
