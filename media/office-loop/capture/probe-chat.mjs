/* Chat layout probe for shot 1: opens Lemonade Stand at W x H, starts a new chat, prints the chat panel's boxes
   and saves a still. node probe-chat.mjs [W] [H] [outDir] */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.env.URL ?? 'http://127.0.0.1:3568/';
const [W, H] = [Number(process.argv[2] ?? 1920), Number(process.argv[3] ?? 440)];
const OUT = process.argv[4] ?? new URL('../raw/probe/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.goto(BASE);
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.waitForTimeout(2000);
await page.getByText('New chat', { exact: false }).first().click();
await page.waitForTimeout(800);
const box = async () =>
  page.evaluate(() =>
    ['.o-panel', '.op-head', '.op-log', '.op-composer', '.op-log > *'].flatMap((sel) =>
      [...document.querySelectorAll(sel)].map((e) => {
        const r = e.getBoundingClientRect();
        return `${sel} ${String(e.className).slice(0, 30)} ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)} "${e.textContent.slice(0, 40)}"`;
      }),
    ),
  );
console.log((await box()).join('\n'));
await page.screenshot({ path: `${OUT}chat-${W}x${H}-a.png` });
const t = page.getByPlaceholder(/Message Pixel/);
await t.click();
await t.pressSequentially(process.env.ASK ?? 'Build the order form', { delay: 20 });
await t.press('Enter');
await page.getByText('On it', { exact: false }).first().waitFor({ timeout: 20000 }).catch(() => {});
await page.waitForTimeout(1500);
console.log('-- after reply');
console.log((await box()).join('\n'));
await page.screenshot({ path: `${OUT}chat-${W}x${H}-b.png` });
await browser.close();
