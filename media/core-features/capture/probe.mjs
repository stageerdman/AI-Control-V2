/* Quick look at the sim: node probe.mjs <out.png> [click text...]  (each arg clicks that text, 1.2 s apart)
   An arg "wait:5000" waits; "sel:<css>" clicks a selector; "dom:<css>" prints that element's outerHTML (trimmed). */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const [out, ...steps] = process.argv.slice(2);
mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(process.env.URL ?? 'http://127.0.0.1:3568/');
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.waitForTimeout(1200);
for (const s of steps) {
  if (s.startsWith('wait:')) await page.waitForTimeout(Number(s.slice(5)));
  else if (s.startsWith('xy:')) await page.mouse.click(...s.slice(3).split(',').map(Number));
  else if (s.startsWith('sel:')) await page.locator(s.slice(4)).first().click();
  else if (s.startsWith('dom:'))
    console.log((await page.locator(s.slice(4)).first().evaluate((e) => e.outerHTML)).slice(0, 4000));
  else await page.getByText(s, { exact: true }).first().click();
  await page.waitForTimeout(1200);
}
await page.screenshot({ path: out });
console.log(out);
await browser.close();
