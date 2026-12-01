/* Scratch look for the "your team" scene: sets the Mo → Bea gate, shoots the agent panel and How we work.
   node look.mjs   → ../raw/look/*.png   (W, H, DPR env: viewport; default 1280x800 @2x = the clip's framing) */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const W = Number(process.env.W ?? 1280);
const H = Number(process.env.H ?? 800);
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
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DPR ?? 1) });
await page.goto(BASE + '#cast/agent/a-mo');
await page.waitForTimeout(3000);
await page.screenshot({ path: OUT + 'agent.png' });
for (const sel of ['.z-panel', '#zpPrompt'])
  console.log(sel, JSON.stringify(await page.locator(sel).first().boundingBox().catch(() => null)));
await page.goto(BASE + '#office/lemonade/how');
await page.waitForTimeout(3000);
await page.screenshot({ path: OUT + 'how.png' });
for (const sel of ['.hw-canvas', '.fe-list'])
  console.log(sel, JSON.stringify(await page.locator(sel).first().boundingBox().catch(() => null)));
await page.getByRole('button', { name: 'Show as a list' }).click().catch((e) => console.log('no list button', e.message));
await page.waitForTimeout(800);
await page.screenshot({ path: OUT + 'how-list.png' });
console.log('.fe-list', JSON.stringify(await page.locator('.fe-list').first().boundingBox().catch(() => null)));
console.log('list text:', await page.locator('.fe-list').first().innerText().catch(() => ''));
await browser.close();
