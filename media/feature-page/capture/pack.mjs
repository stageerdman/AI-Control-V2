/* Packs the six stills as small WebPs in media/feature-page/ (embed-ready).
   New shots come from ../raw/shots/ (shoot.mjs); office, quests and pager reuse media/core-features/.
   node pack.mjs   (PAGER_AT env: second of the lit pager frame, default 4.2) */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { statSync, mkdirSync } from 'node:fs';

const require = createRequire(new URL('../../core-features/capture/package.json', import.meta.url));
const ffmpeg = require('ffmpeg-static');

const here = (p) => new URL(p, import.meta.url).pathname;
const RAW = here('../raw/');
const CORE = here('../../core-features/');
const OUT = here('../');
mkdirSync(`${RAW}shots`, { recursive: true });

/* the lit pager ("Pixel needs you") is a frame of the pager clip, not its poster */
execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-ss', process.env.PAGER_AT ?? '4.2', '-i', `${CORE}feature-3-pager.mp4`, '-frames:v', '1', `${RAW}shots/pager.png`]);

const JOBS = [
  ['office', `${CORE}feature-4-alive_poster.png`, 1320],
  ['quests', `${CORE}feature-2-team_poster.png`, 1400],
  ['pager', `${RAW}shots/pager.png`, 1200],
  ['features', `${RAW}shots/features.png`, 1280],
  ['access', `${RAW}shots/access.png`, 1600],
  ['cast', `${RAW}shots/cast.png`, 1400],
];

for (const [name, src, w] of JOBS) {
  const out = `${OUT}feature-page_${name}.webp`;
  execFileSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', src, '-vf', `scale='min(${w},iw)':-2:flags=lanczos`, '-c:v', 'libwebp', '-quality', '82', '-compression_level', '6', out]);
  console.log(name, `${Math.round(statSync(out).size / 1024)} KB`);
}
