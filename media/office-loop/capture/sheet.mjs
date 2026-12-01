/* Contact sheet for review: node sheet.mjs <input (frames pattern or video)> <out.png> [everyN] [start] [cols x rows]
   e.g. node sheet.mjs ../raw/frames/f%05d.jpg ../raw/sheet.png 120 0 4x4 */
import { spawnSync } from 'node:child_process';
import ffmpeg from 'ffmpeg-static';

const [input, out, every = '120', start = '0', grid = '4x4'] = process.argv.slice(2);
const isPattern = input.includes('%');
/* frames pattern: start is the first file number; video: start is the first frame index */
const sel = isPattern ? `not(mod(n\\,${every}))` : `gte(n\\,${start})*not(mod(n-${start}\\,${every}))`;
const args = [
  '-y',
  ...(isPattern ? ['-start_number', start, '-i', input] : ['-i', input]),
  '-vf',
  `select='${sel}',scale=960:-1,drawtext=text='%{n}':x=10:y=10:fontsize=36:fontcolor=white:box=1:boxcolor=black,tile=${grid}`,
  '-frames:v',
  '1',
  '-fps_mode',
  'passthrough',
  out,
];
let r = spawnSync(ffmpeg, args, { encoding: 'utf8' });
if (r.status !== 0) {
  /* drawtext needs a font build; fall back without labels */
  args[args.indexOf('-vf') + 1] = `select='${sel}',scale=960:-1,tile=${grid}`;
  r = spawnSync(ffmpeg, args, { encoding: 'utf8' });
}
console.log(r.status === 0 ? out : r.stderr.slice(-1500));
