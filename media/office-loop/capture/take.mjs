/* v2 takes for the shot plan (updates/2026-12-03 LOOP VIDEO V2 - OPEN/shot-plan.md). One take per sim run:
   restart the sim (npm --prefix app run sim) before each, because a feature ships only once.
     TAKE=say    node take.mjs   shot 1: Pixel's chat, tight. Short viewport so the ask, the reply and the input
                                 box all fit one 16:9 crop; device-pixel clip screenshots (DPR 4) of the chat.
     TAKE=board  node take.mjs   shots 2 + 4: the Quest Board open beside the chat; the ask, the Order form quest
                                 opening into owned tasks, then Bea's send-back (↩) and sign-off (✓).
     TAKE=office node take.mjs   shots 3, 5, 6, 7: the whole office (screencast); the team works, the ring goes
                                 67% → 100%, the toast, the hold; the pager sits in the corner throughout.
   All takes first warm up (the seed's own beats play out: Price board ships, ring at 67%) and set one quality
   gate (Front Counter → Bea, "send it back once"): the fake reviewer's only scripted part, as in core-features.
   Output: ../raw/<take>/ frames + frames.json { frames: [{file, t}], marks: {name: t}, dpr, clip, viewport }.
   Env: WARM_MS, MAX_MS, DPR, Q, ASK, URL. */
import { chromium } from 'playwright';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const TAKE = env('TAKE', 'office');
const BASE = env('URL', 'http://127.0.0.1:3568/');
const ASK = env('ASK', 'Build the order form');
const MAX_MS = Number(env('MAX_MS', 120000));
const Q = Number(env('Q', 93));
const OUT = new URL(`../raw/${env('NAME', TAKE)}/`, import.meta.url).pathname;
const CFG = {
  // the chat panel is 380 CSS px wide from 1200 px up; 380 px tall puts the composer at y 315-380, so the
  // editor's 366x206 crops (inside the panel) hold the composer while typing, then the ask + reply
  say: { vp: [1200, 380], dpr: 5, clip: null },
  // DPR 3 so shot 4 can hold the Order form card's Build row ("sent back 1×") tight and still sharp
  board: { vp: [1920, 1080], dpr: 3, clip: null }, // screencast: clip screenshots only reach ~6 fps here
  office: { vp: [1920, 1080], dpr: 2, clip: null },
}[TAKE];
if (!CFG) throw new Error('unknown TAKE ' + TAKE);
const DPR = Number(env('DPR', CFG.dpr));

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

/* without this flag the CDP screencast sends CSS-size (1x) frames whatever deviceScaleFactor says */
const browser = await chromium.launch({ args: [`--force-device-scale-factor=${DPR}`] });
const page = await browser.newPage({ viewport: { width: CFG.vp[0], height: CFG.vp[1] }, deviceScaleFactor: DPR });
await page.goto(BASE);
await page.waitForTimeout(1500);
await page.getByText('Lemonade Stand', { exact: true }).first().click();
await page.addStyleTag({ content: '*{caret-color:transparent !important}' });

const t0 = Date.now();
const log = (m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);
const marks = {};
const mark = (k) => {
  marks[k] = Date.now() / 1000;
  log('mark ' + k);
};
const box = page.getByPlaceholder(/Message Pixel/);
const seen = (sel, ms = MAX_MS) =>
  page.locator(sel).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
const seenText = (t, ms = MAX_MS) =>
  page.getByText(t, { exact: false }).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);

log('warm-up');
await page.waitForTimeout(Number(env('WARM_MS', 68000)));
const before = await api('GET', '/projects/lemonade/collaboration');
const c = { ...(before.collaboration ?? before) };
c.gates = [{ after: 'front-counter', reviewer: 'a-bea', kind: 'quality', why: 'Bea checks the screens and will send it back once if it needs work.' }];
c.maxSendBacks = 2;
await api('PUT', '/projects/lemonade/collaboration', c);
log('gate set');
await page.getByText('New chat', { exact: false }).first().click();
await page.waitForTimeout(800);
if (TAKE === 'board') {
  await page.mouse.click(660, 290); // the whiteboard opens the Quest Board
  await page.waitForTimeout(1500);
}
await page.mouse.move(CFG.vp[0] / 2, CFG.vp[1] - 2);
await page.waitForTimeout(1200);

/* recording: clip screenshots (sharp device pixels for a small region) or the full-page screencast */
const frames = [];
let recording = true;
let loop = null;
const cdp = await page.context().newCDPSession(page);
if (CFG.clip) {
  loop = (async () => {
    while (recording) {
      const t = Date.now() / 1000;
      const buf = await page.screenshot({ clip: CFG.clip, type: 'jpeg', quality: Q, animations: 'allow', caret: 'initial' }).catch(() => null);
      if (!buf) continue;
      const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
      writeFileSync(OUT + file, buf);
      frames.push({ file, t });
    }
  })();
} else {
  cdp.on('Page.screencastFrame', (f) => {
    if (recording) {
      const file = `f${String(frames.length).padStart(5, '0')}.jpg`;
      writeFileSync(OUT + file, Buffer.from(f.data, 'base64'));
      frames.push({ file, t: f.metadata.timestamp });
    }
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: Q, maxWidth: CFG.vp[0] * DPR, maxHeight: CFG.vp[1] * DPR, everyNthFrame: 1 });
}
await page.waitForTimeout(1500);
mark('start');
await page.waitForTimeout(500);

mark('type');
await box.click();
await page.mouse.move(CFG.vp[0] / 2, CFG.vp[1] - 2);
await box.pressSequentially(ASK, { delay: 55 });
await page.waitForTimeout(300);
await box.press('Enter');
mark('sent');

if (TAKE === 'say') {
  log((await seenText('On it', 20000)) ? 'reply' : 'reply not seen');
  mark('reply');
  await page.waitForTimeout(3500);
} else if (TAKE === 'board') {
  log((await seen('.so-face.s-sent-back')) ? 'sent back' : 'sent back not seen');
  mark('sentBack');
  await page.screenshot({ path: OUT + 'sentback.png' });
  log((await seen('.so-face.s-signed')) ? 'signed' : 'signed not seen');
  mark('signed');
  await page.waitForTimeout(3500);
} else {
  log((await seenText('The goal is done.')) ? 'done' : 'done not seen');
  mark('done');
  await page.waitForTimeout(6000);
}

mark('end');
recording = false;
if (loop) await loop;
else await cdp.send('Page.stopScreencast');
await page.screenshot({ path: OUT + 'last.png' });
writeFileSync(OUT + 'frames.json', JSON.stringify({ frames, marks, dpr: DPR, clip: CFG.clip, viewport: CFG.vp }, null, 1));
const span = frames.length ? frames.at(-1).t - frames[0].t : 0;
log(`${frames.length} frames over ${span.toFixed(1)}s (${(frames.length / span).toFixed(1)} fps)`);
await browser.close();
