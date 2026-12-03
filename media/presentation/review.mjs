/* Section-by-section review shots of shipped-features.html at laptop (1280) and phone (390) widths.
   npm --prefix media/core-features/capture install   (once, for playwright)
   node media/presentation/review.mjs                 → media/presentation/raw/review/<size>-<n>.png */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const PAGE = pathToFileURL(new URL('shipped-features.html', import.meta.url).pathname).href;
const OUT = new URL('raw/review/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const sizes = [
  { name: 'laptop', width: 1280, height: 800 },
  { name: 'phone', width: 390, height: 844 },
];

const browser = await chromium.launch();
for (const s of sizes) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(PAGE);
  await page.waitForTimeout(800);
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  let n = 0;
  for (let y = 0; y < h; y += s.height) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(s.name === 'laptop' && n > 6 ? 2500 : 1200);
    await page.screenshot({ path: `${OUT}${s.name}-${String(n).padStart(2, '0')}.png` });
    n++;
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(s.name, JSON.stringify({ height: h, shots: n, horizontalOverflow: overflow, errors }));
  await page.close();
}
await browser.close();
