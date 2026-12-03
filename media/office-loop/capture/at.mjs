/* Which take frame is on screen at a time relative to a mark.
   node at.mjs <take> <mark> <offset s> [offset s ...]   e.g. node at.mjs board sentBack -0.6 0 1.2
   Prints offset, frame index, file. */
import { readFileSync } from 'node:fs';

const [take, mark, ...offs] = process.argv.slice(2);
const j = JSON.parse(readFileSync(new URL(`../raw/${take}/frames.json`, import.meta.url), 'utf8'));
const base = j.marks[mark];
if (base === undefined) throw new Error(`no mark ${mark}: ${Object.keys(j.marks).join(' ')}`);
for (const o of offs) {
  const t = base + Number(o);
  let i = 0;
  j.frames.forEach((f, k) => { if (f.t <= t) i = k; });
  console.log(o, i, j.frames[i].file, `(${(j.frames[i].t - base).toFixed(2)})`);
}
