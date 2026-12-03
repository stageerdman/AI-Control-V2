/* Crop one take frame (device px) for checking a shot's framing.
   node crop.mjs <in.jpg> <out.png> <x> <y> <w> <h> [outWidth=960] */
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const [inp, out, x, y, w, h, ow = 960] = process.argv.slice(2);
const r = spawnSync(ffmpeg, ['-y', '-loglevel', 'error', '-i', inp, '-vf', `crop=${w}:${h}:${x}:${y},scale=${ow}:-1:flags=lanczos`, out], { stdio: 'inherit' });
process.exit(r.status ?? 1);
