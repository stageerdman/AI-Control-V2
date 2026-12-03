/* Layout probe for the v2 shot plan: opens Lemonade Stand at 1920x1080, takes stills with and without the
   Quest Board open, and prints the boxes of the elements the shots crop to. node probe.mjs [outDir] */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const OUT = process.argv[2] ?? new URL('../raw/probe/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(BASE);
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.waitForTimeout(2500);
await page.screenshot({ path: OUT + 'office.png' });
const boxes = async (label) => {
  const out = await page.evaluate(() => {
    const pick = (sel) =>
      [...document.querySelectorAll(sel)].slice(0, 3).map((e) => {
        const r = e.getBoundingClientRect();
        return [sel, e.className?.toString?.().slice(0, 60), Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)];
      });
    return [
      '.o-pg-screen', '[class*="pager"]', '[class*="whiteboard"]', '[class*="ring"]', '[class*="quest"]', '[class*="chat"]',
      'textarea', '[class*="couch"]', '[class*="toast"]',
    ].flatMap(pick);
  });
  console.log('--', label);
  for (const b of out) console.log(JSON.stringify(b));
};
await boxes('office');
await page.mouse.click(660, 290);
await page.waitForTimeout(1500);
await page.screenshot({ path: OUT + 'office-click.png' });
await boxes('after click 660,290');
await browser.close();
