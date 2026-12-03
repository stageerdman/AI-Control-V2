/* Packs the shipped-page v2 visuals as small WebPs in media/shipped-v2/ (embed-ready, one self-contained html).
   Stills come from ../raw/shots/ (shoot.mjs). The crew strip is the seven cut-out robots side by side (alpha kept).
   Posters are the LAST frame of the reused core-feature clips (A1 say it, A2a the review).
   node pack.mjs   (W_<name> env overrides a width, Q env the WebP quality, default 82) */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { statSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const ffmpeg = require('ffmpeg-static');

const here = (p) => new URL(p, import.meta.url).pathname;
const SHOTS = here('../raw/shots/');
const CORE = here('../../core-features/');
const OUT = here('../');
const Q = process.env.Q ?? '82';
const ff = (args) => execFileSync(ffmpeg, ['-y', '-loglevel', 'error', ...args]);
const webp = (w, alpha) => [
  '-vf', `scale='min(${w},iw)':-2:flags=lanczos${alpha ? ',format=yuva420p' : ''}`,
  '-c:v', 'libwebp', '-quality', Q, '-compression_level', '6', ...(alpha ? ['-alpha_quality', '90'] : []),
];
const sizes = [];
const done = (name, file) => {
  const kb = Math.round(statSync(file).size / 1024);
  sizes.push(kb);
  console.log(name.padEnd(36), `${kb} KB`);
};
const width = (name, d) => Number(process.env[`W_${name}`] ?? d);

/* stills */
for (const [name, src, w] of [
  ['hero_office', 'office.png', 2120],
  ['finished_app-running', 'app.png', 1200],
  ['incharge_access', 'access.png', 1600],
]) {
  const out = `${OUT}shipped_${name}_2x.webp`;
  ff(['-i', `${SHOTS}${src}`, ...webp(width(name, w)), out]);
  done(`shipped_${name}_2x.webp`, out);
}

/* C: the crew strip, transparent, in story order */
const crew = ['rivet', 'pixel', 'tinker', 'mo', 'dot', 'fern', 'rex'];
const strip = `${OUT}shipped_close_crew_2x.webp`;
ff([
  ...crew.flatMap((n) => ['-i', `${SHOTS}cast_${n}.png`]),
  '-filter_complex', `${crew.map((_, i) => `[${i}:v]`).join('')}hstack=inputs=${crew.length},scale='min(${width('crew', 1680)},iw)':-2:flags=lanczos,format=yuva420p`,
  '-c:v', 'libwebp', '-quality', Q, '-alpha_quality', '90', '-compression_level', '6', strip,
]);
done('shipped_close_crew_2x.webp', strip);
/* a look at the strip on the page's twilight (its names are cream): ../raw/crew_on_dark.png, not shipped */
ff(['-f', 'lavfi', '-i', 'color=c=0x241a44:s=1680x400', '-i', strip, '-filter_complex', '[0][1]overlay=shortest=1', '-frames:v', '1', here('../raw/crew_on_dark.png')]);

/* posters: the last frame of each reused clip */
for (const [name, clip] of [
  ['sayit', 'feature-1-say-it.mp4'],
  ['finished_review', 'feature-2-team.mp4'],
]) {
  const out = `${OUT}shipped_${name}_poster.webp`;
  ff(['-sseof', '-0.2', '-i', `${CORE}${clip}`, '-frames:v', '1', '-update', '1', ...webp(1600), out]);
  done(`shipped_${name}_poster.webp`, out);
}
console.log('total'.padEnd(36), `${sizes.reduce((a, b) => a + b, 0)} KB`);
