/* Records the Lemonade Stand office in the Studio Simulator as timestamped JPEG frames (CDP screencast).
   Each cycle: "New chat" with Pixel, the user types a request, Pixel puts it on the whiteboard, the
   Front Counter team splits it and works, then everyone settles. Cycles are identical, so the cut
   script can loop one cycle seamlessly.
   Env: WARM_MS (wait before recording), CYCLES, CYCLE_MS, DPR, Q (jpeg quality), OUT (frames dir). */
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const URL0 = env('URL', 'http://127.0.0.1:3568/');
const WARM_MS = Number(env('WARM_MS', 60000));
const CYCLES = Number(env('CYCLES', 3));
const CYCLE_MS = Number(env('CYCLE_MS', 32000));
const DPR = Number(env('DPR', 2));
const Q = Number(env('Q', 92));
const OUT = env('OUT', new URL('../raw/frames/', import.meta.url).pathname);
const ASK = env('ASK', 'Add a lemon emoji to the price board');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
await page.goto(URL0);
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.addStyleTag({ content: '*{caret-color:transparent !important}' });

const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);

const box = page.getByPlaceholder(/Message Pixel/);
async function cycle(i) {
  const start = Date.now();
  await page.getByText('New chat', { exact: false }).first().click();
  log(`cycle ${i}: new chat`);
  await page.waitForTimeout(1500);
  await box.click();
  await box.pressSequentially(ASK, { delay: 55 });
  await page.waitForTimeout(350);
  await box.press('Enter');
  log(`cycle ${i}: sent`);
  const left = CYCLE_MS - (Date.now() - start);
  if (left > 0) await page.waitForTimeout(left);
}

/* warm-up: the ticker's own beats play out, then one cycle wakes the workers so later cycles match */
log('warm-up');
await page.waitForTimeout(WARM_MS);
await cycle(0);

const cdp = await page.context().newCDPSession(page);
const frames = [];
const marks = [];
cdp.on('Page.screencastFrame', async (f) => {
  const n = frames.length;
  const file = `f${String(n).padStart(5, '0')}.jpg`;
  writeFileSync(OUT + file, Buffer.from(f.data, 'base64'));
  frames.push({ file, t: f.metadata.timestamp });
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
await cdp.send('Page.startScreencast', {
  format: 'jpeg',
  quality: Q,
  maxWidth: 1920 * DPR,
  maxHeight: 1080 * DPR,
  everyNthFrame: 1,
});
await page.waitForTimeout(500);
for (let i = 1; i <= CYCLES; i++) {
  marks.push({ cycle: i, t: Date.now() / 1000 });
  await cycle(i);
}
marks.push({ cycle: CYCLES + 1, t: Date.now() / 1000 });
await cdp.send('Page.stopScreencast');
await page.waitForTimeout(300);
writeFileSync(OUT + 'frames.json', JSON.stringify({ frames, marks, dpr: DPR }, null, 1));
const span = frames.length ? frames.at(-1).t - frames[0].t : 0;
log(`${frames.length} frames over ${span.toFixed(1)}s (${(frames.length / span).toFixed(1)} fps)`);
await browser.close();
