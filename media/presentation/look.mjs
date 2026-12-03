/* Visual check for shipped-features.html: full-page shots at desktop and phone widths, console errors,
   and whether the simulator iframe mounts (desktop only).
   npm --prefix media/core-features/capture install   (once, for playwright)
   node media/presentation/look.mjs                   → media/presentation/raw/*.png */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const PAGE = pathToFileURL(new URL('shipped-features.html', import.meta.url).pathname).href;
const OUT = new URL('raw/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const sizes = [
  { name: 'desktop', width: 1440, height: 900 },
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
  // Scroll through so reveal-on-scroll content is shown.
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += s.height / 2) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(60);
  }
  await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}${s.name}.png`, fullPage: true });
  await page.screenshot({ path: `${OUT}${s.name}-top.png` });
  const iframes = await page.locator('iframe').count();
  if (iframes) {
    await page.locator('iframe').first().scrollIntoViewIfNeeded();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${OUT}${s.name}-sim.png` });
  }
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(s.name, JSON.stringify({ height: h, iframes, horizontalOverflow: overflow, errors }));
  await page.close();
}
await browser.close();
