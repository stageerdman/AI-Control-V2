/* Cuts one recorded cycle (between two cycle marks) into a seamless loop.
   The screencast delivers frames at an uneven rate, so frames are resampled to a constant FPS by nearest
   timestamp, linked into raw/seq/, then encoded:
     office-loop_1080p.mp4     H.264 1920x1080 (crf 18, yuv420p, faststart)
     office-loop_4k.mp4        H.264 3840x2160 master (only if frames are retina)
     office-loop_preview.webm  VP9 960x540, light preview
     office-loop_2x_check.mp4  (raw/) the loop played twice, for checking the seam
   Env: CYCLE (which mark starts the cut, default 1), FPS (default 30), IN (frames dir). */
import { spawnSync } from 'node:child_process';
import { linkSync, mkdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const env = (k, d) => (process.env[k] === undefined ? d : process.env[k]);
const IN = env('IN', new URL('../raw/frames/', import.meta.url).pathname);
const RAW = new URL('../raw/', import.meta.url).pathname;
const OUTDIR = new URL('../', import.meta.url).pathname;
const CYCLE = Number(env('CYCLE', 1));
const FPS = Number(env('FPS', 30));

const { frames, marks, dpr } = JSON.parse(readFileSync(IN + 'frames.json', 'utf8'));
const a = marks.find((m) => m.cycle === CYCLE).t;
const b = marks.find((m) => m.cycle === CYCLE + 1).t;
const n = Math.round((b - a) * FPS);

/* nearest frame shown at or before each output time (what was on screen then) */
const SEQ = RAW + 'seq/';
rmSync(SEQ, { recursive: true, force: true });
mkdirSync(SEQ, { recursive: true });
let j = 0;
for (let i = 0; i < n; i++) {
  const t = a + i / FPS;
  while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
  linkSync(IN + frames[j].file, SEQ + `s${String(i).padStart(5, '0')}.jpg`);
}
console.log(`cycle ${CYCLE}: ${(b - a).toFixed(2)}s -> ${n} frames at ${FPS} fps (dpr ${dpr})`);

/* The scene at both marks is the same idle state, but small looping animations (sleep Z's, thinking dots)
   are at a different phase. So the last K frames fade into the real frames recorded just before the cut
   start: the final frame then flows into frame 0 exactly as it did on screen. */
const K = Number(env('XFADE_FRAMES', 12));
const LEAD = RAW + 'lead/';
rmSync(LEAD, { recursive: true, force: true });
mkdirSync(LEAD, { recursive: true });
if (frames[0].t > a - K / FPS) throw new Error('not enough frames before the cut start for the crossfade');
j = 0;
for (let k = 0; k < K; k++) {
  const t = a - (K - k) / FPS;
  while (j + 1 < frames.length && frames[j + 1].t <= t) j++;
  linkSync(IN + frames[j].file, LEAD + `l${String(k).padStart(5, '0')}.jpg`);
}

function run(args, label) {
  const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', ...args], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${label}: ${r.stderr.slice(-1500)}`);
  const out = args.at(-1);
  console.log(`${label}: ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`);
}
const fr = String(FPS);
const input = ['-framerate', fr, '-i', SEQ + 's%05d.jpg', '-framerate', fr, '-i', LEAD + 'l%05d.jpg'];
const graph = (scale) =>
  [
    `[0:v]split[x][y]`,
    `[x]trim=end_frame=${n - K},setpts=PTS-STARTPTS[body]`,
    `[y]trim=start_frame=${n - K},setpts=PTS-STARTPTS[tail]`,
    `[tail][1:v]blend=all_expr='A*(1-(N+1)/${K + 1})+B*(N+1)/${K + 1}'[fade]`,
    `[body][fade]concat=n=2:v=1,${scale}[v]`,
  ].join(';');
const enc = (scale) => [...input, '-filter_complex', graph(scale), '-map', '[v]', '-frames:v', String(n)];
const h264 = ['-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart'];

run([...enc('scale=1920:1080:flags=lanczos'), ...h264, '-crf', '18', OUTDIR + 'office-loop_1080p.mp4'], '1080p');
if (dpr >= 2) run([...enc('scale=3840:2160:flags=lanczos'), ...h264, '-crf', '22', OUTDIR + 'office-loop_4k.mp4'], '4k');
run(
  [...enc('scale=960:540:flags=lanczos'), '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38', '-row-mt', '1', '-an', OUTDIR + 'office-loop_preview.webm'],
  'preview',
);
run(['-stream_loop', '1', '-i', OUTDIR + 'office-loop_1080p.mp4', '-c', 'copy', RAW + 'office-loop_2x_check.mp4'], 'seam check');
