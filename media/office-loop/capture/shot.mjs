// One test still: node shot.mjs [url] [out.png] [waitMs]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const url = process.argv[2] ?? 'http://127.0.0.1:3568/';
const out = process.argv[3] ?? new URL('../raw/test.png', import.meta.url).pathname;
const wait = Number(process.argv[4] ?? 4000);
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(url);
await page.waitForTimeout(1500);
if (process.argv[5]) await page.getByText(process.argv[5], { exact: true }).first().click();
await page.waitForTimeout(wait);
await page.screenshot({ path: out });
console.log(page.url(), out);
await browser.close();
