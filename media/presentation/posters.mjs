/* Makes the two clip posters from the clips themselves, so the still matches the line beside it.
   Say it → the last frame (the request and Pixel's plan with the team).
   Finished → 6 s in, the moment a reviewer sends work back ("Nothing ships unchecked").
   node media/presentation/posters.mjs → media/shipped-v2/shipped_{sayit,finished_review}_poster.webp */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const require = createRequire(new URL('../core-features/capture/package.json', import.meta.url));
const { chromium } = require('playwright');

// As a data URL: a file:// video would taint the canvas.
const clip = (n) => `data:video/mp4;base64,${readFileSync(new URL(`../core-features/${n}.mp4`, import.meta.url)).toString('base64')}`;
const out = (n) => new URL(`../shipped-v2/shipped_${n}_poster.webp`, import.meta.url).pathname;
const JOBS = [
  { src: clip('feature-1-say-it'), at: 'end', name: 'sayit' },
  { src: clip('feature-2-team'), at: 6, name: 'finished_review' },
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(new URL('.', import.meta.url).pathname).href);
for (const job of JOBS) {
  const data = await page.evaluate(async ({ src, at }) => {
    const v = document.createElement('video');
    v.muted = true; v.src = src;
    await new Promise((r) => v.addEventListener('loadedmetadata', r, { once: true }));
    v.currentTime = at === 'end' ? v.duration - 0.05 : at;
    await new Promise((r) => v.addEventListener('seeked', r, { once: true }));
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    return { url: c.toDataURL('image/webp', 0.86), w: c.width, h: c.height, t: v.currentTime };
  }, job);
  const buf = Buffer.from(data.url.split(',')[1], 'base64');
  writeFileSync(out(job.name), buf);
  console.log(job.name, `${data.w}x${data.h}`, `t=${data.t.toFixed(2)}s`, `${(buf.length / 1024).toFixed(0)} KB`);
}
await browser.close();
