/* Prints the class tree (3 levels) under a route's main area, with boxes, to find crop targets.
   ROUTE=access node dom.mjs */
import { createRequire } from 'node:module';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const BASE = process.env.URL ?? 'http://127.0.0.1:3569/';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${BASE}#${process.env.ROUTE ?? 'access'}`);
await page.waitForTimeout(3000);
for (const c of (process.env.CLICK ?? '').split('|').filter(Boolean)) {
  await page.getByText(c, { exact: true }).first().click();
  await page.waitForTimeout(800);
}
const out = await page.evaluate((depth) => {
  const lines = [];
  const walk = (el, d) => {
    if (d > depth) return;
    const r = el.getBoundingClientRect();
    if (r.width > 40 && r.height > 20)
      lines.push(
        `${'  '.repeat(d)}${el.tagName.toLowerCase()}.${[...el.classList].join('.')} [${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}] ${(el.children.length ? '' : el.textContent).slice(0, 40)}`,
      );
    for (const ch of el.children) walk(ch, d + 1);
  };
  walk(document.body, 0);
  return lines.join('\n');
}, Number(process.env.DEPTH ?? 7));
console.log(out);
await browser.close();
