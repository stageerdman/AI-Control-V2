/* Edits the three takes (raw/say, raw/board, raw/office from takes.mjs) into Loop Video v2:
   28 s, 7 shots, 30 fps, following updates/2026-12-03 LOOP VIDEO V2 - OPEN/shot-plan.md.
   A headless Chromium canvas composites each output frame twice in one pass:
     FILM  (captioned): the crop sits in a rounded window on a dark stage with the shot's one-liner below.
     CLEAN (no text):   the same crops, full-bleed.
   Frames are piped as JPEG into ffmpeg -> 4K H.264 masters, then 1080p (<= 4 MB) and a 960 VP9 preview.
   Env: SCALE (1 = 3840x2160), FROM / TO (seconds), STEP (render every Nth frame), TEST=1 (write to raw/ only). */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';
import { chromium } from 'playwright';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const RAW = new URL('../raw/', import.meta.url).pathname;
const OUT = new URL('../', import.meta.url).pathname;
const FPS = 30;
const DUR = 28;
const SCALE = Number(env('SCALE', 1));
const W = Math.round(3840 * SCALE);
const H = Math.round(2160 * SCALE);
const FROM = Number(env('FROM', 0));
const TO = Number(env('TO', DUR));
const STEP = Number(env('STEP', 1));
const TEST = env('TEST', '') !== '';

const takes = {};
for (const k of ['say', 'board', 'office']) takes[k] = JSON.parse(readFileSync(`${RAW}${k}/frames.json`, 'utf8'));
const ft = (take, i) => takes[take].frames[i].t;
const M = (take) => takes[take].marks;

/* ---------- the shots (crop in CSS px of the take; kf = [[local s, source time]]) ---------- */
const sayType = M('say').type;
const sayReply = M('say').reply;
const SAY_RT = M('say').sent + 0.25 - sayType + 0.4; // shot 1 plays in real time (local 0 = type - 0.4) until this
const sayLt = (t) => t - sayType + 0.4; // source time -> shot 1 local time, inside the real-time part
const open = ft('board', 72); // the Order form card (40%, 0 of 2 steps) appears
const fern = ft('board', 120); // Fern takes Part 2
const oSent = M('office').sent;
const sB = M('board').sentBack;
const sg = ft('board', 272); // 100%, ✓ and "Signed by Bea" land (the card grows: top 405 -> 395, bottom 697 -> 709)
const flip = ft('office', 687); // ring 67% -> 100%
/* shot 4 rects (board CSS px): tight on "Mo sent back 1x" (x 952-1031, Build row y 543), then the whole card
   from the ribbon (x 346) to its bottom edge, before and after the sign-off re-layout */
const CATCH_TIGHT = [855, 468, 330, 186];
const CARD_PRE = [338, 398, 846, 307];
const CARD_POST = [338, 386, 846, 331];
const SWITCH = 3.35; // shot 4 local time the sign-off frame comes up (its kf has [3.2, sg - 0.15], real time after)
const PAGER = { x: 14, y: 986, w: 248, h: 80 };
const shots = [
  /* the chat panel only (say take: 1200x380, panel x 820-1200): composer at the bottom while the ask is typed, then
     one slow pan up to the ask + Pixel's reply (the "New chat" line is above the first crop and gone after the send);
     real time to just after the send, the wait for the reply squeezed, the reply lands at ~3.0 s */
  { n: 1, take: 'say', a: 0, b: 4, crop: [828, 104, 366, 206], push: 0.02,
    cropKf: [[sayLt(sayType + 1.3), [828, 174, 366, 206]], [sayLt(sayType + 1.3) + 1.1, [828, 104, 366, 206]]],
    kf: [[-0.6, sayType - 1.0], [SAY_RT, sayType - 0.4 + SAY_RT], [2.95, sayReply - 0.05], [4.0, sayReply + 1.0]] },
  { n: 2, take: 'board', a: 4, b: 8, crop: [330, 290, 880, 495],
    kf: [[0, open - 0.15], [0.8, open + 0.65], [3.0, fern + 0.1], [4.0, fern + 1.1]] },
  { n: 3, take: 'office', a: 8, b: 12, crop: [170, 172, 907, 510], kf: [[0, oSent + 3.6], [4, oSent + 8.6]] },
  /* close-up matte: the real card pixels drawn sharp and fitted to the frame over a blur of the same board frame;
     tight on "sent back 1x" until 2.0 s, ease out to the whole card by 2.9 s, the sign-off lands at 3.35 s */
  { n: 4, take: 'board', a: 12, b: 16.5, crop: CATCH_TIGHT, push: 0, matte: true,
    cropKf: [[2.0, CATCH_TIGHT], [2.9, CARD_PRE], [SWITCH - 0.001, CARD_PRE], [SWITCH, CARD_POST]],
    kf: [[0, sB - 0.6], [2.2, sB + 1.6], [3.2, sg - 0.15], [4.5, sg + 1.15]] },
  /* close-up: the real pager (bottom-left of the office, x 14-262 y 986-1066) centred at half the frame width,
     over a soft blur of the same frame's desk clusters (Front Counter + Back Office, robots at work) */
  { n: 5, take: 'office', a: 16.5, b: 20, crop: [180, 400, 960, 540], kf: [[0, oSent + 11], [3.5, oSent + 14.5]],
    push: 0.06, pager: PAGER, pagerFrac: 0.5 },
  { n: 6, take: 'office', a: 20, b: 24.5, crop: [450, 180, 420, 236], kf: [[0, flip - 1.5], [1.0, flip], [4.5, flip + 3.0]] },
  { n: 7, take: 'office', a: 24.5, b: 28, crop: [0, 0, 1920, 1080], kf: [[0, flip + 3.0], [3.5, flip + 6.5]], pullBack: 1.5 },
];
const CAPTIONS = [
  ['Just say what you want.'],
  ['Every part gets an owner.'],
  ['A whole team builds it.'],
  ['They check their own work.'],
  ['Your time stays yours.'],
  ['Done. Shipped.'],
  ['Ask once. ', 'A whole team ships it.'],
];
const DISSOLVE = 0.6;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };
const easeOut = (x) => 1 - (1 - clamp01(x)) ** 3;

function srcTime(shot, lt) {
  const k = shot.kf;
  if (lt <= k[0][0]) return k[0][1] + (lt - k[0][0]) * ((k[1][1] - k[0][1]) / (k[1][0] - k[0][0]));
  for (let i = 1; i < k.length; i++) {
    if (lt <= k[i][0]) {
      const u = (lt - k[i - 1][0]) / (k[i][0] - k[i - 1][0]);
      return k[i - 1][1] + u * (k[i][1] - k[i - 1][1]);
    }
  }
  return k.at(-1)[1];
}
/* the frame on screen at source time t */
function frameAt(take, t) {
  const f = takes[take].frames;
  let lo = 0;
  for (let i = 0; i < f.length; i++) if (f[i].t <= t) lo = i; else break;
  return f[lo].file;
}
/* the shot's base crop at local time lt: fixed, or eased between cropKf keys [[lt, [x, y, w, h]], ...]
   (zoom moves at a constant rate in log(width), so a push-in never seems to speed up) */
function baseCrop(shot, lt) {
  const k = shot.cropKf;
  if (!k) return shot.crop;
  if (lt <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (lt <= k[i][0]) {
      const e = ease((lt - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
      const a = k[i - 1][1], b = k[i][1];
      const w = Math.exp(Math.log(a[2]) + e * (Math.log(b[2]) - Math.log(a[2])));
      const p = a[2] === b[2] ? e : (w - a[2]) / (b[2] - a[2]);
      return [a[0] + p * (b[0] - a[0]), a[1] + p * (b[1] - a[1]), w, a[3] + p * (b[3] - a[3])];
    }
  }
  return k.at(-1)[1];
}
function pushed(shot, lt) {
  const [x, y, w, h] = baseCrop(shot, lt);
  const s = 1 + (shot.push ?? 0.035) * ease(lt / (shot.b - shot.a));
  const [ax, ay] = shot.anchor ?? [x + w / 2, y + h / 2];
  return [ax - (ax - x) / s, ay - (ay - y) / s, w / s, h / s];
}
function cropAt(shot, lt) {
  if (!shot.pullBack) return pushed(shot, lt);
  const prev = shots[shot.n - 2];
  const c0 = pushed(prev, prev.b - prev.a);
  const c1 = shot.crop;
  /* zoom at a constant rate (log of width), position follows the same progress */
  const e = easeOut(lt / shot.pullBack);
  const w = Math.exp(Math.log(c0[2]) + e * (Math.log(c1[2]) - Math.log(c0[2])));
  const p = (w - c0[2]) / (c1[2] - c0[2]);
  return [c0[0] + p * (c1[0] - c0[0]), c0[1] + p * (c1[1] - c0[1]), w, c0[3] + p * (c1[3] - c0[3])];
}
function layer(shot, lt, alpha) {
  const d = takes[shot.take].dpr;
  const c = cropAt(shot, lt);
  const P = shot.pager;
  return {
    url: `http://f.local/${shot.take}/${frameAt(shot.take, srcTime(shot, lt))}`,
    crop: c.map((v) => v * d),
    alpha,
    /* close-up: the real pager pixels, drawn sharp and centred at frac of the frame width (growing with the
       push), over the blurred crop of the office behind */
    pager: P ? { src: [P.x, P.y, P.w, P.h].map((v) => v * d), frac: shot.pagerFrac * (1 + shot.push * ease(lt / (shot.b - shot.a))), r: 8 * d } : null,
    /* close-up matte (shot 4): crop is drawn whole (contain), with a margin that grows as it gets wider than 16:9 */
    matte: shot.matte ? clamp01((c[2] / c[3] - 16 / 9) / (2.6 - 16 / 9)) : null,
  };
}
function captionAlpha(i, t) {
  const s = shots[i];
  let inA = ease((t - (s.a + 0.3)) / 0.35);
  let outA = ease((s.b - 0.25 - t) / 0.3);
  if (i === 0) inA = 1;
  if (i === 6) outA = ease((27.4 - t) / 0.4);
  return Math.min(inA, outA);
}
function plan(t) {
  const shot = shots.find((s) => t >= s.a && t < s.b) ?? shots.at(-1);
  const layers = [layer(shot, t - shot.a, 1)];
  if (t >= DUR - DISSOLVE) layers.push(layer(shots[0], t - DUR, ease((t - (DUR - DISSOLVE)) / DISSOLVE)));
  const caps = [];
  const i = shot.n - 1;
  const a = captionAlpha(i, t);
  if (a > 0) caps.push({ lines: CAPTIONS[i], alpha: a });
  if (t >= 27.5) caps.push({ lines: CAPTIONS[0], alpha: ease((t - 27.5) / 0.5) });
  return { layers, caps };
}

/* ---------- the page that draws ---------- */
const PAGE = `<!doctype html><html><body style="margin:0;background:#000">
<canvas id="film"></canvas><canvas id="clean"></canvas>
<script>
const W = ${W}, H = ${H}, S = W / 3840;
const film = document.getElementById('film'), clean = document.getElementById('clean');
for (const c of [film, clean]) { c.width = W; c.height = H; }
const WIN = { w: Math.round(2995 * S), h: Math.round(1685 * S) };
WIN.x = Math.round((W - WIN.w) / 2); WIN.y = Math.round(150 * S);
const R = 37 * S;
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
/* static stage: background, shadow, warm glow */
const stage = document.createElement('canvas'); stage.width = W; stage.height = H;
{
  const g = stage.getContext('2d');
  const bg = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.62);
  bg.addColorStop(0, '#2a2346'); bg.addColorStop(1, '#14121f');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.shadowColor = 'rgba(255,170,90,0.10)'; g.shadowBlur = 320 * S;
  rr(g, WIN.x, WIN.y, WIN.w, WIN.h, R); g.fillStyle = '#000'; g.fill(); g.restore();
  g.save(); g.shadowColor = 'rgba(0,0,0,0.62)'; g.shadowBlur = 140 * S; g.shadowOffsetY = 50 * S;
  rr(g, WIN.x, WIN.y, WIN.w, WIN.h, R); g.fillStyle = '#000'; g.fill(); g.restore();
}
const cache = new Map();
async function img(url) {
  if (cache.has(url)) { const v = cache.get(url); cache.delete(url); cache.set(url, v); return v; }
  const im = new Image(); im.src = url; await im.decode();
  cache.set(url, im);
  while (cache.size > 12) cache.delete(cache.keys().next().value);
  return im;
}
function content(ctx, L, im, x, y, w, h) {
  ctx.save(); ctx.globalAlpha = L.alpha;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  const [sx, sy, sw, sh] = L.crop;
  if (L.pager) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.filter = 'blur(' + (w * 0.0028).toFixed(1) + 'px) brightness(0.7) saturate(0.95)';
    ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h); ctx.restore();
    const [px, py, pw, ph] = L.pager.src;
    const dw = w * L.pager.frac, dh = dw * (ph / pw);
    const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
    const r = L.pager.r * (dw / pw);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = dw * 0.06; ctx.shadowOffsetY = dw * 0.02;
    rr(ctx, dx, dy, dw, dh, r); ctx.fillStyle = '#000'; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, dx, dy, dw, dh, r); ctx.clip();
    ctx.drawImage(im, px, py, pw, ph, dx, dy, dw, dh); ctx.restore();
  } else if (L.matte !== null && L.matte !== undefined) {
    /* background: the same frame, a 16:9 region around the crop, heavily blurred */
    const bw = Math.max(sw, sh * 16 / 9) * 1.1, bh = bw * 9 / 16;
    const bx = sx + sw / 2 - bw / 2, by = sy + sh / 2 - bh / 2;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.filter = 'blur(' + (w * 0.006).toFixed(1) + 'px) brightness(0.78)';
    ctx.drawImage(im, bx, by, bw, bh, x - w * 0.02, y - h * 0.02, w * 1.04, h * 1.04); ctx.restore();
    const m = 1 - 0.07 * L.matte;
    const s = Math.min((w * m) / sw, (h * m) / sh);
    const dw = sw * s, dh = sh * s, dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
    const r = dw * 0.012 * L.matte;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,' + (0.4 * L.matte).toFixed(3) + ')'; ctx.shadowBlur = dw * 0.03; ctx.shadowOffsetY = dw * 0.008;
    rr(ctx, dx, dy, dw, dh, r); ctx.fillStyle = '#fbf8ef'; ctx.fill(); ctx.restore();
    ctx.save(); rr(ctx, dx, dy, dw, dh, r); ctx.clip();
    ctx.drawImage(im, sx, sy, sw, sh, dx, dy, dw, dh); ctx.restore();
  } else ctx.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}
function caption(ctx, c) {
  ctx.save(); ctx.globalAlpha = c.alpha;
  ctx.font = '600 ' + Math.round(97 * S) + 'px system-ui, -apple-system, "Helvetica Neue", sans-serif';
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  if ('letterSpacing' in ctx) ctx.letterSpacing = (-0.5 * S).toFixed(2) + 'px';
  const widths = c.lines.map((s) => ctx.measureText(s).width);
  let x = (W - widths.reduce((a, b) => a + b, 0)) / 2;
  const y = Math.round(2010 * S);
  c.lines.forEach((s, i) => {
    if (i === 0) ctx.fillStyle = '#ffffff';
    else { const g = ctx.createLinearGradient(x, 0, x + widths[i], 0); g.addColorStop(0, '#ffd35c'); g.addColorStop(1, '#ff9f6b'); ctx.fillStyle = g; }
    ctx.fillText(s, x, y); x += widths[i];
  });
  ctx.restore();
}
window.draw = async (p) => {
  const ims = await Promise.all(p.layers.map((l) => img(l.url)));
  const f = film.getContext('2d'), c = clean.getContext('2d');
  f.drawImage(stage, 0, 0);
  f.save(); rr(f, WIN.x, WIN.y, WIN.w, WIN.h, R); f.clip();
  f.fillStyle = '#000'; f.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
  p.layers.forEach((l, i) => content(f, l, ims[i], WIN.x, WIN.y, WIN.w, WIN.h));
  f.restore();
  f.save(); rr(f, WIN.x + 0.5, WIN.y + 0.5, WIN.w - 1, WIN.h - 1, R); f.strokeStyle = 'rgba(255,255,255,0.12)'; f.lineWidth = Math.max(1, 2 * S); f.stroke(); f.restore();
  p.caps.forEach((cap) => caption(f, cap));
  c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  p.layers.forEach((l, i) => content(c, l, ims[i], 0, 0, W, H));
  return [film.toDataURL('image/jpeg', 0.95).slice(23), clean.toDataURL('image/jpeg', 0.95).slice(23)];
};
</script></body></html>`;

/* ---------- encoders ---------- */
const suffix = TEST ? '_test' : '';
const dir = TEST ? RAW : OUT;
const master = (name) => `${dir}${name}${TEST ? '' : '_4k'}${suffix}.mp4`;
const outFilm = master('office-loop-film');
const outClean = master('office-loop');
function encoder(out) {
  const p = spawn(ffmpeg, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS / STEP), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', TEST ? 'veryfast' : 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
    { stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((res, rej) => p.on('close', (code) => (code === 0 ? res() : rej(new Error(`ffmpeg ${out} exit ${code}`)))));
  return { p, done };
}
const write = (enc, buf) => new Promise((res) => (enc.p.stdin.write(buf) ? res() : enc.p.stdin.once('drain', res)));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 800, height: 450 } });
page.on('pageerror', (e) => console.error('page:', e));
await page.route('http://f.local/**', (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === '/') return route.fulfill({ contentType: 'text/html', body: PAGE });
  return route.fulfill({ path: RAW + path.slice(1), contentType: 'image/jpeg' });
});
await page.goto('http://f.local/');

const encF = encoder(outFilm);
const encC = encoder(outClean);
const first = Math.round(FROM * FPS);
const last = Math.min(DUR * FPS, Math.round(TO * FPS));
const t0 = Date.now();
for (let i = first; i < last; i += STEP) {
  const [fb, cb] = await page.evaluate((p) => window.draw(p), plan(i / FPS));
  await Promise.all([write(encF, Buffer.from(fb, 'base64')), write(encC, Buffer.from(cb, 'base64'))]);
  if ((i - first) % (STEP * 60) === 0) console.log(`frame ${i} / ${last}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
encF.p.stdin.end();
encC.p.stdin.end();
await Promise.all([encF.done, encC.done]);
await browser.close();
const mb = (f) => `${(statSync(f).size / 1e6).toFixed(1)} MB`;
console.log(`${outFilm} ${mb(outFilm)}\n${outClean} ${mb(outClean)}`);
if (TEST) process.exit(0);

/* ---------- derivatives ---------- */
function run(args, label) {
  const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${label}: ${r.stderr.slice(-1500)}`);
  console.log(`${label}: ${args.at(-1)} (${mb(args.at(-1))})`);
}
const h264 = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
for (const [src, name] of [[outFilm, 'office-loop-film'], [outClean, 'office-loop']]) {
  const out1080 = `${OUT}${name}_1080p.mp4`;
  for (const crf of [18, 20, 22, 24, 26]) {
    run(['-i', src, '-vf', 'scale=1920:1080:flags=lanczos', ...h264, '-crf', String(crf), out1080], `1080p crf ${crf}`);
    if (statSync(out1080).size <= 4e6) break;
  }
  run(['-i', src, '-vf', 'scale=960:540:flags=lanczos', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', '-an', `${OUT}${name}_preview.webm`], 'preview');
  run(['-stream_loop', '1', '-i', out1080, '-c', 'copy', `${RAW}${name}_2x_check.mp4`], 'seam check');
}
