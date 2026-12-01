/* Scratch look for the "your team" scene: sets the Mo → Bea gate, shoots the agent panel and How we work.
   node look.mjs   → ../raw/look/*.png */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const OUT = new URL('../raw/look/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const r = await fetch(new URL('api/projects/lemonade/collaboration', BASE));
const c = (await r.json()).collaboration;
c.gates = [{ after: 'a-mo', reviewer: 'a-bea', kind: 'quality', why: 'Bea checks every screen on a phone.' }];
const put = await fetch(new URL('api/projects/lemonade/collaboration', BASE), {
  method: 'PUT',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(c),
});
console.log('put', put.status, (await put.text()).slice(0, 300));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(BASE + '#cast/agent/a-mo');
await page.waitForTimeout(3000);
await page.screenshot({ path: OUT + 'agent.png' });
const panel = await page.locator('.z-panel').first().boundingBox().catch(() => null);
console.log('panel', JSON.stringify(panel));
await page.goto(BASE + '#office/lemonade/how');
await page.waitForTimeout(3000);
await page.screenshot({ path: OUT + 'how.png' });
console.log('canvas', JSON.stringify(await page.locator('.hw-canvas').first().boundingBox().catch(() => null)));
await browser.close();
