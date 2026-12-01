/* Records one core-feature panel from a FRESH Studio Simulator run as timestamped JPEG frames (CDP screencast).
   SCENE=say|team|pager|alive  → frames in ../raw/<scene>/ plus frames.json with { frames, marks, dpr }.
   Each scene changes sim state for good (a goal ships once), so restart the sim before each scene:
     npm --prefix app run sim        (in another terminal; serves http://127.0.0.1:3568/)
     SCENE=say node rec.mjs
   Marks are named moments (seconds, same clock as frame timestamps) the cut script uses. */
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const SCENE = env('SCENE', 'say');
const BASE = env('URL', 'http://127.0.0.1:3568/');
const DPR = Number(env('DPR', 2));
const OUT = new URL(`../raw/${SCENE}/`, import.meta.url).pathname;

rmSync(OUT, { recursive: true, force: true });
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

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: DPR });
await page.goto(BASE);
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.addStyleTag({ content: '*{caret-color:transparent !important}' });

const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);
const box = page.getByPlaceholder(/Message Pixel/);
const marks = {};
const mark = (k) => {
  marks[k] = Date.now() / 1000;
  log('mark ' + k);
};
const send = async (text) => {
  await box.click();
  await box.pressSequentially(text, { delay: 55 });
  await page.waitForTimeout(350);
  await box.press('Enter');
};
const waitText = (t, ms) =>
  page
    .getByText(t, { exact: false })
    .first()
    .waitFor({ timeout: ms })
    .then(() => true)
    .catch(() => false);

const cdp = await page.context().newCDPSession(page);
const frames = [];
let recording = false;
cdp.on('Page.screencastFrame', async (f) => {
  if (recording) {
    const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
    writeFileSync(OUT + file, Buffer.from(f.data, 'base64'));
    frames.push({ file, t: f.metadata.timestamp });
  }
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
/* CLIP="x,y,w,h" (CSS px): instead of the screencast (which delivers 1x frames), take back-to-back device-pixel
   screenshots of just that region — sharp at DPR 2–3 for close-ups, ~10–20 fps for a small region. */
const CLIP = env('CLIP', '')
  ? (([x, y, width, height]) => ({ x, y, width, height }))(env('CLIP', '').split(',').map(Number))
  : null;
let loop = null;
const start = async () => {
  recording = true;
  if (CLIP) {
    loop = (async () => {
      while (recording) {
        const t = Date.now() / 1000;
        const buf = await page.screenshot({ clip: CLIP, type: 'jpeg', quality: 92, animations: 'allow', caret: 'initial' });
        const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
        writeFileSync(OUT + file, buf);
        frames.push({ file, t });
      }
    })();
    await page.waitForTimeout(300);
    mark('start');
    return;
  }
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: 1920 * DPR,
    maxHeight: 1080 * DPR,
    everyNthFrame: 1,
  });
  await page.waitForTimeout(300);
  mark('start');
};

if (SCENE === 'say') {
  /* past both demo beats (3 s, 45 s) so nothing else lands in the chat; the Quest Board is open beside it */
  await page.waitForTimeout(Number(env('WARM_MS', 55000)));
  await page.getByText('New chat', { exact: false }).first().click();
  await page.waitForTimeout(800);
  await page.mouse.click(660, 290);
  await page.waitForTimeout(1200);
  await start();
  await page.waitForTimeout(1000);
  mark('type');
  await send(env('ASK', 'Build the order form'));
  mark('sent');
  await page.waitForTimeout(Number(env('AFTER_MS', 9000)));
} else if (SCENE === 'team') {
  /* past both demo beats first: two goals starting at once trip each other up in the sim */
  await page.waitForTimeout(Number(env('WARM_MS', 68000)));
  await page.getByText('New chat', { exact: false }).first().click();
  await page.waitForTimeout(800);
  const before = await api('GET', '/projects/lemonade/collaboration');
  console.log('collaboration before:', JSON.stringify(before).slice(0, 600));
  const c = { ...(before.collaboration ?? before) };
  c.gates = [
    {
      after: env('BUILDER', 'front-counter'),
      reviewer: env('REVIEWER', 'a-bea'),
      kind: 'quality',
      why: 'Bea checks the screens and will send it back once if it needs work.',
    },
  ];
  c.maxSendBacks = 2;
  const res = await api('PUT', '/projects/lemonade/collaboration', c);
  console.log('collaboration set:', JSON.stringify(res).slice(0, 600));
  await page.mouse.click(660, 290);
  await page.waitForTimeout(1500);
  await start();
  await send(env('ASK', 'Build the order form'));
  mark('sent');
  /* the sign-off face on the task row: amber ↩ (sent back), then full colour ✓ (signed) */
  const seen = (sel) =>
    page
      .locator(sel)
      .first()
      .waitFor({ timeout: Number(env('MAX_MS', 90000)) })
      .then(() => true)
      .catch(() => false);
  log((await seen('.so-face.s-sent-back')) ? 'sent back' : 'sent back not seen');
  mark('sentBack');
  await page.screenshot({ path: OUT + 'sentback.png' });
  log((await seen('.so-face.s-signed')) ? 'signed' : 'signed not seen');
  mark('signed');
  marks.soBox = await page.locator('.so-face.s-signed').first().boundingBox().catch(() => null);
  await page.waitForTimeout(3000);
} else if (SCENE === 'pager') {
  /* the pager shows OTHER offices' asks: you sit in Lemonade Stand, Recipe Box's director asks you something */
  const pg = page.locator('.o-pg-screen').first();
  await page.waitForTimeout(Number(env('WARM_MS', 4000)));
  marks.pagerBox = await pg.boundingBox();
  await start();
  await page.waitForTimeout(1000);
  await api('POST', '/projects/recipe-box/threads/a-pixel/messages', {
    text: env('ASK', 'Fix the search box and ask me'),
  });
  mark('sent');
  const ok = await pg
    .getByText('Recipe Box', { exact: true })
    .first()
    .waitFor({ timeout: Number(env('MAX_MS', 60000)) })
    .then(() => true)
    .catch(() => false);
  log(ok ? 'pager lit' : 'pager not lit');
  mark('lit');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: OUT + 'lit.png' });
  mark('tap');
  await pg.click();
  await page.waitForTimeout(4000);
} else if (SCENE === 'alive') {
  /* the demo beat ships the price board (ring 33 → 67%); then the order form takes it to 100% */
  const ok67 = await waitText('Price board', 1000);
  log('price board text present: ' + ok67);
  await page.waitForTimeout(Number(env('WARM_MS', 70000)));
  await page.getByText('New chat', { exact: false }).first().click();
  await page.waitForTimeout(800);
  await start();
  await page.waitForTimeout(1000);
  await send(env('ASK', 'Build the order form'));
  mark('sent');
  const ok = await waitText('The goal is done.', Number(env('MAX_MS', 60000)));
  log(ok ? 'done' : 'done not seen');
  mark('done');
  await page.waitForTimeout(2500);
  await page.mouse.click(1370, 1049);
  mark('start-pressed');
  await page.waitForTimeout(5000);
} else throw new Error('unknown SCENE ' + SCENE);

mark('end');
recording = false;
if (loop) await loop;
else await cdp.send('Page.stopScreencast');
marks.clip = CLIP;
await page.screenshot({ path: OUT + 'last.png' });
writeFileSync(OUT + 'frames.json', JSON.stringify({ frames, marks, dpr: DPR }, null, 1));
const span = frames.length ? frames.at(-1).t - frames[0].t : 0;
log(`${frames.length} frames over ${span.toFixed(1)}s`);
await browser.close();
