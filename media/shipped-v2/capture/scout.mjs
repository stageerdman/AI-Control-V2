/* Scout: full-window looks at a few routes (1x) to plan the crops.
   ROUTES=office/lemonade,cast node scout.mjs  → ../raw/scout/*.png   (URL env: the sim, default http://127.0.0.1:3568/) */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const OUT = new URL('../raw/scout/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const routes = (process.env.ROUTES ?? 'office/lemonade,cast,access').split(',');
const [w, h] = (process.env.VIEW ?? '1440,900').split(',').map(Number);

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
for (const r of routes) {
  await page.goto(`${BASE}#${r}`);
  await page.waitForTimeout(Number(process.env.WAIT ?? 3000));
  const name = r.replaceAll('/', '_');
  await page.screenshot({ path: `${OUT}${name}.png`, fullPage: true });
  console.log(name);
}
await browser.close();
