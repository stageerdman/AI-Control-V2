/* Shoots the new feature stills from the running Studio Simulator at 2x, cropped to the feature.
   SHOT=cast|access|features (default: all) node shoot.mjs  → ../raw/shots/<shot>.png
   URL env: the sim (default http://127.0.0.1:3569/). */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

const BASE = process.env.URL ?? 'http://127.0.0.1:3569/';
const OUT = new URL('../raw/shots/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

/* union of the boxes of several selectors, padded */
async function around(page, sels, pad = 24) {
  const boxes = [];
  for (const s of sels) boxes.push(await page.locator(s).first().boundingBox());
  const x = Math.min(...boxes.map((b) => b.x)) - pad;
  const y = Math.min(...boxes.map((b) => b.y)) - pad;
  const r = Math.max(...boxes.map((b) => b.x + b.width)) + pad;
  const b = Math.max(...boxes.map((b) => b.y + b.height)) + pad;
  return { x: Math.max(0, x), y: Math.max(0, y), width: r - Math.max(0, x), height: b - Math.max(0, y) };
}

const calm = (page) =>
  page.evaluate(() => {
    document.activeElement?.blur?.();
  });

const SHOTS = {
  async cast(page) {
    await page.setViewportSize({ width: 1200, height: 900 });
    await page.goto(`${BASE}#cast`);
    await page.waitForTimeout(3500);
    await page.mouse.move(5, 5);
    await calm(page);
    /* the crew row and the first team row, title included; stops above the third row */
    const crew = await page.getByText('Studio crew', { exact: false }).first().boundingBox();
    const names = await page.getByText('Research', { exact: true }).first().boundingBox();
    const top = crew.y - 14;
    return { x: 190, y: top, width: 820, height: names.y + names.height + 32 - top };
  },
  async access(page) {
    await page.setViewportSize({ width: 1100, height: 900 });
    await page.goto(`${BASE}#access`);
    await page.waitForTimeout(3000);
    await page.locator('.access-entry').nth(1).getByText(/Details/).click();
    await page.waitForTimeout(900);
    await page.mouse.move(5, 5);
    await calm(page);
    /* starts just below the top bar (it ends at 74 px; its pills reach 60) */
    const box = await around(page, ['.scene-head', '.vault'], 24);
    const top = 64;
    return { ...box, y: top, height: box.y + box.height - top };
  },
  async features(page) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE}#office/lemonade/features`);
    await page.waitForTimeout(3500);
    await page.mouse.move(5, 5);
    await calm(page);
    await page.waitForTimeout(400);
    const card = page.getByRole('heading', { name: 'Features' }).locator('xpath=ancestor::*[contains(@class,"rounded") or contains(@class,"card") or contains(@class,"sheet") or contains(@class,"panel")][1]');
    const box = await card.boundingBox().catch(() => null);
    if (!box) throw new Error('features card not found');
    return { x: box.x - 20, y: box.y - 20, width: box.width + 40, height: box.height + 40 };
  },
};

const only = process.env.SHOT ? process.env.SHOT.split(',') : Object.keys(SHOTS);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
for (const name of only) {
  const clip = await SHOTS[name](page);
  await page.screenshot({ path: `${OUT}${name}.png`, clip });
  console.log(name, JSON.stringify(clip));
}
await browser.close();
