/* Record every v2 take, each on a fresh Simulator (a feature ships only once per sim run).
   node takes.mjs [say board office]   (default: all three). Needs PORT free (default 3568). */
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const port = process.env.PORT || '3568';
const takes = process.argv.slice(2).length ? process.argv.slice(2) : ['say', 'board', 'office'];

const up = async () => {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/api/projects/lemonade/collaboration`);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('sim did not come up');
};

for (const take of takes) {
  const sim = spawn('npm', ['--prefix', 'app', 'run', 'sim'], { cwd: root, env: { ...process.env, PORT: port }, detached: true, stdio: 'ignore' });
  try {
    await up();
    console.log(`— ${take} —`);
    spawnSync('node', [fileURLToPath(new URL('take.mjs', import.meta.url))], { stdio: 'inherit', env: { ...process.env, TAKE: take, URL: `http://127.0.0.1:${port}/` } });
  } finally {
    try { process.kill(-sim.pid, 'SIGTERM'); } catch {}
    await new Promise((r) => setTimeout(r, 2500));
  }
}
