/* Shoots the shipped-page v2 stills from a FRESH Studio Simulator run at 2x, cropped to what each headline says.
   SHOT=access,cast,office,app (default: all, in that order) node shoot.mjs  → ../raw/shots/<shot>.png (cast: cast_<name>.png)
   URL env: the sim (default http://127.0.0.1:3568/). "office" ships the order form (once per sim run), so restart
   the sim (npm --prefix app run sim) before a fresh take. "app" presses Start in the Health card's App row: the demo
   seed gives Lemonade Stand a real `.project` run line (node server.js), so the server really runs it. */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const OUT = new URL('../raw/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const api = async (method, path, body) => {
  const r = await fetch(new URL('api' + path, BASE), {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
};

/* union of the boxes of several locators, padded */
async function around(locs, pad = 24) {
  const boxes = [];
  for (const l of locs) boxes.push(await l.first().boundingBox());
  const x = Math.max(0, Math.min(...boxes.map((b) => b.x)) - pad);
  const y = Math.max(0, Math.min(...boxes.map((b) => b.y)) - pad);
  const r = Math.max(...boxes.map((b) => b.x + b.width)) + pad;
  const b = Math.max(...boxes.map((b) => b.y + b.height)) + pad;
  return { x, y, width: r - x, height: b - y };
}

const calm = async (page) => {
  const v = page.viewportSize();
  await page.mouse.move(v.width - 6, v.height - 6); // an empty corner: no hover tooltips
  await page.waitForTimeout(400);
  await page.evaluate(() => document.activeElement?.blur?.());
  await page.addStyleTag({ content: '*{caret-color:transparent !important}' });
};

const shoot = async (page, name, clip) => {
  await page.screenshot({ path: `${OUT}${name}.png`, clip });
  console.log(name, JSON.stringify(clip));
};

const SHOTS = {
  /* A3: the narrowest window that keeps Add new access beside the headline, so the key lines read at 1280 wide */
  async access(page) {
    await page.setViewportSize({ width: Number(process.env.ACCESS_W ?? 960), height: 900 });
    await page.goto(`${BASE}#access`);
    await page.waitForTimeout(3000);
    await page.locator('.access-entry').nth(1).getByText(/Details/).click();
    await page.waitForTimeout(900);
    await calm(page);
    const box = await around([page.locator('.scene-head'), page.locator('.vault')], 20);
    const top = 64; // just below the top bar
    await shoot(page, 'access', { ...box, y: top, height: box.y + box.height - top });
  },

  /* C: each crew robot alone with its name, on a transparent background (composed into one strip by pack.mjs) */
  async cast(page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}#cast`);
    await page.waitForTimeout(3500);
    await calm(page);
    await page.addStyleTag({
      content: `html,body,body *:not(.slot):not(.slot *){background:transparent !important;background-image:none !important;box-shadow:none !important}
        .lineup-floor,.crew-label,canvas{display:none !important}
        .slot,.slot *{transition:none !important}`,
    });
    await page.waitForTimeout(600);
    for (const n of ['Rivet', 'Pixel', 'Tinker', 'Mo', 'Dot', 'Fern', 'Rex']) {
      const slot = page.locator('.slot').filter({ has: page.getByText(n, { exact: true }) }).first();
      await slot.screenshot({ path: `${OUT}cast_${n.toLowerCase()}.png`, omitBackground: true });
      console.log('cast', n, JSON.stringify(await slot.boundingBox()));
    }
  },

  /* H: the office room only (no chat, no pager) at the 100% ring, right after the order form ships */
  async office(page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}#office/lemonade`);
    await page.waitForTimeout(Number(process.env.WARM_MS ?? 70000)); // past both demo beats
    await page.getByText('New chat', { exact: false }).first().click();
    await page.waitForTimeout(800);
    const box = page.getByPlaceholder(/Message Pixel/);
    await box.click();
    await box.pressSequentially('Build the order form', { delay: 40 });
    await box.press('Enter');
    await page.getByText('The goal is done.', { exact: false }).first().waitFor({ timeout: 90000 });
    await page.waitForTimeout(Number(process.env.SETTLE_MS ?? 2500));
    await calm(page);
    await shoot(page, 'office', { x: 0, y: 128, width: 1060, height: 644 });
  },

  /* A2b: the Health card's App row, running, with its run command and ready line */
  async app(page) {
    console.log('app before:', JSON.stringify(await api('GET', '/projects/lemonade/app')).slice(0, 300));
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}#office/lemonade/health`);
    await page.waitForTimeout(3000);
    const row = page.locator('li.ob-app').first();
    await row.waitFor();
    const startBtn = row.getByRole('button', { name: 'Start' });
    if (await startBtn.isVisible()) await startBtn.click(); // a retake finds it already running
    await row.locator('.ob-applink', { hasText: 'Open app' }).waitFor({ timeout: 30000 });
    await row.getByRole('button', { name: 'Details' }).click();
    await page.getByText('ready on', { exact: false }).first().waitFor({ timeout: 15000 });
    await page.waitForTimeout(800);
    await calm(page);
    const b = await row.boundingBox();
    /* inside the card: clear of the Local repo row above and the card's border */
    await shoot(page, 'app', { x: b.x - 12, y: b.y - 8, width: b.width + 22, height: b.height + 16 });
    await page.screenshot({ path: `${OUT}app_context.png` });
  },
};

const only = process.env.SHOT ? process.env.SHOT.split(',') : Object.keys(SHOTS);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const name of only) await SHOTS[name](page);
await browser.close();
