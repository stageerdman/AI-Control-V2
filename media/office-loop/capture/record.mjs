/* Records the Lemonade Stand office in the Studio Simulator as timestamped JPEG frames (CDP screencast).
   One take: after a warm-up (the ticker's own beats play out: Price board ships, a report is filed), a new
   chat with Pixel opens, the user types a request that needs a team, Pixel splits it across both teams,
   both desk clusters work, the feature ships (whiteboard ring fills, card ticks, report lands), and the
   done moment is held. A feature ships only once, so the take is not repeatable in the same sim run;
   restart the sim for a new take. The cut script crossfades the end of the take into its start.
   Env: WARM_MS (wait before recording), LEAD_MS (idle before typing), HOLD_MS (hold after done),
        MAX_MS (give up waiting for done), DPR, Q (jpeg quality), OUT (frames dir), ASK. */
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const URL0 = env('URL', 'http://127.0.0.1:3568/');
const WARM_MS = Number(env('WARM_MS', 60000));
const LEAD_MS = Number(env('LEAD_MS', 1200));
const HOLD_MS = Number(env('HOLD_MS', 3000));
const MAX_MS = Number(env('MAX_MS', 40000));
const DPR = Number(env('DPR', 2));
const Q = Number(env('Q', 92));
const OUT = env('OUT', new URL('../raw/frames/', import.meta.url).pathname);
const ASK = env('ASK', 'Build the order form');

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

log('warm-up');
await page.waitForTimeout(WARM_MS);
await page.getByText('New chat', { exact: false }).first().click();
log('new chat');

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
/* frames before the start mark feed the crossfade at the seam */
await page.waitForTimeout(1200);
marks.push({ cycle: 1, t: Date.now() / 1000 });
log('take starts');
await page.waitForTimeout(LEAD_MS);
await box.click();
await box.pressSequentially(ASK, { delay: 55 });
await page.waitForTimeout(350);
await box.press('Enter');
log('sent');
await page
  .getByText('The goal is done.', { exact: false })
  .first()
  .waitFor({ timeout: MAX_MS })
  .then(() => log('done'))
  .catch(() => log('done not seen before MAX_MS'));
await page.waitForTimeout(HOLD_MS);
marks.push({ cycle: 2, t: Date.now() / 1000 });
log('take ends');
await cdp.send('Page.stopScreencast');
await page.waitForTimeout(300);
writeFileSync(OUT + 'frames.json', JSON.stringify({ frames, marks, dpr: DPR }, null, 1));
const span = frames.length ? frames.at(-1).t - frames[0].t : 0;
log(`${frames.length} frames over ${span.toFixed(1)}s (${(frames.length / span).toFixed(1)} fps)`);
await browser.close();
