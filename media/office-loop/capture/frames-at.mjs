/* Review stills: node frames-at.mjs <video> <outDir> <width> <t1> <t2> ...  (seconds) -> outDir/<t>.png */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import ffmpeg from 'ffmpeg-static';

const [input, outDir, width, ...times] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
for (const t of times) {
  const out = `${outDir}/${t}.png`;
  const r = spawnSync(ffmpeg, ['-y', '-ss', t, '-i', input, '-frames:v', '1', '-vf', `scale=${width}:-1`, out], { encoding: 'utf8' });
  console.log(r.status === 0 ? out : r.stderr.slice(-800));
}
