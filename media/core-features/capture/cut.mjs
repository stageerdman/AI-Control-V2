/* Cuts the raw takes from rec.mjs into the four web-ready core-feature clips in media/core-features/.
   Each scene: crop (raw-frame px) → resample to 30 fps by timestamp (waits sped up, key moments real-time)
   → H.264 MP4 (muted, faststart) + VP9 WebM + poster PNG (the moment that matters).
     node cut.mjs            all four
     ONLY=team node cut.mjs  one
   Segments are [from, to, speed] in seconds relative to named marks in raw/<scene>/frames.json. */
import { spawnSync } from 'node:child_process';
import { linkSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const RAW = new URL('../raw/', import.meta.url).pathname;
const OUT = new URL('../', import.meta.url).pathname;
const FPS = 30;

const SCENES = {
  /* 1x screencast 1920x1080: the Quest Board beside the chat, ask typed → quest + owners appear */
  say: {
    name: 'feature-1-say-it',
    crop: [1600, 980, 320, 100],
    size: [1600, 980],
    segs: (m) => [
      [m.start + 0.3, m.sent + 2.5, 1],
      [m.sent + 2.5, m.end, 1.5],
    ],
    poster: (m) => m.end - 0.2,
  },
  /* 2x clip of the Quest Board card: sent back 1× (amber ↩) → signed ✓ → "Signed by Bea" */
  team: {
    name: 'feature-2-team',
    crop: [1640, 1120, 0, 28],
    size: [1400, 956],
    segs: (m) => [
      [m.start, m.sent + 1, 1],
      [m.sent + 1, m.sentBack - 0.5, 16],
      [m.sentBack - 0.5, m.sentBack + 2.2, 1],
      [m.sentBack + 2.2, m.signed - 0.5, 4],
      [m.signed - 0.5, m.end, 1],
    ],
    poster: (m) => m.end - 0.1,
  },
  /* 3x clip of the pager: quiet → another office needs you (LED + name) → tap → back to quiet */
  pager: {
    name: 'feature-3-pager',
    crop: [830, 360, 0, 480],
    size: [1200, 520],
    segs: (m) => [
      [Math.max(m.start, m.lit - 2.2), m.lit + 1.8, 1],
      [m.lit + 1.8, m.tap - 0.6, 3],
      [m.tap - 0.6, m.tap + 2.4, 1],
    ],
    poster: (m) => m.lit - 1, // "All quiet · Nobody needs you", as the shot list asks
  },
  /* 1x screencast: whiteboard ring climbs to 100%, team at desks, someone on the couch, "Order form shipped" */
  alive: {
    name: 'feature-4-alive',
    crop: [1320, 826, 220, 170],
    size: [1320, 826],
    segs: (m) => [
      [m.sent, m.done - 2.5, 3],
      [m.done - 2.5, m.done + 2.3, 1],
    ],
    poster: (m) => m.done + 2.2,
  },
  /* 2x clips of two views (frames already framed, two sizes): Mo's panel → new Brain line typed → How we work,
     Mo → ✓ Bea. crop null = keep each frame whole and scale it to size. */
  yours: {
    name: 'feature-5-your-team',
    crop: null,
    size: [1600, 1000],
    segs: (m) => [
      [m.type - 1.9, m.typed + 0.7, 1],
      [m.how, m.how + 3.2, 1],
    ],
    poster: (m) => m.typed + 0.6,
  },
};

function run(args, label) {
  const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${label}: ${r.stderr.slice(-1500)}`);
  const out = args.at(-1);
  console.log(`  ${label}: ${out.replace(OUT, '')} (${(statSync(out).size / 1e6).toFixed(2)} MB)`);
}

for (const [scene, s] of Object.entries(SCENES)) {
  if (process.env.ONLY && process.env.ONLY !== scene) continue;
  const IN = RAW + scene + '/';
  const { frames, marks } = JSON.parse(readFileSync(IN + 'frames.json', 'utf8'));
  /* output frame i shows the last raw frame at or before its source time */
  const times = [];
  for (const [a, b, speed] of s.segs(marks)) {
    const n = Math.round(((b - a) / speed) * FPS);
    for (let i = 0; i < n; i++) times.push(a + (i / FPS) * speed);
  }
  const at = (t) => {
    let j = 0;
    while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
    return frames[j].file;
  };
  const SEQ = RAW + 'seq-' + scene + '/';
  rmSync(SEQ, { recursive: true, force: true });
  mkdirSync(SEQ, { recursive: true });
  times.forEach((t, i) => linkSync(IN + at(t), SEQ + `s${String(i).padStart(5, '0')}.jpg`));
  console.log(`${scene}: ${times.length} frames, ${(times.length / FPS).toFixed(1)} s`);

  const [w, h] = s.size;
  const crop = s.crop ? `crop=${s.crop[0]}:${s.crop[1]}:${s.crop[2]}:${s.crop[3]},` : '';
  const vf = `${crop}scale=${w}:${h}:flags=lanczos,setsar=1`;
  const input = ['-framerate', String(FPS), '-i', SEQ + 's%05d.jpg', '-vf', vf, '-an'];
  run(
    [...input, '-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT + s.name + '.mp4'],
    'mp4',
  );
  run([...input, '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36', '-row-mt', '1', OUT + s.name + '.webm'], 'webm');
  run(['-i', IN + at(s.poster(marks)), '-vf', vf, '-frames:v', '1', OUT + s.name + '_poster.png'], 'poster');
}
