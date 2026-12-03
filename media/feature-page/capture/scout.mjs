/* Scout: full-window looks at each route, plus the boxes of a few selectors, to plan the crops.
   node scout.mjs  → ../raw/scout/*.png   (URL env: the sim, default http://127.0.0.1:3569/) */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const BASE = process.env.URL ?? 'http://127.0.0.1:3569/';
const OUT = new URL('../raw/scout/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const routes = (process.env.ROUTES ?? 'projects,cast,access,office/lemonade,office/lemonade/board,office/lemonade/features').split(',');

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const r of routes) {
  await page.goto(`${BASE}#${r}`);
  await page.waitForTimeout(Number(process.env.WAIT ?? 3000));
  const name = r.replaceAll('/', '_');
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log(name);
}
await browser.close();
