/* Starts the Studio Simulator with one command (`npm --prefix app run sim`): the demo backend
   (server/src/demo/main.ts — the real server on throwaway data, scripted agents, no AI) on a free port and
   the real app on PORT (vite.sim.config.ts passes /api on to the backend). Reset in the app makes the
   backend exit with 75; it is then started again on fresh data. Ctrl-C stops both. */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { join } from 'node:path';

const RESET_EXIT = 75;
const appDir = join(import.meta.dirname, '..');
const serverDir = join(appDir, '..', 'server');
const port = Number(process.env.PORT) || 3568;
/* the backend gets a free port of its own (unless SIM_API_PORT says), so it never takes a neighbour's */
const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port: p } = s.address();
      s.close(() => resolve(p));
    });
  });
const apiPort = Number(process.env.SIM_API_PORT) || (await freePort());
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

let quitting = false;
let backend = null;

function startBackend() {
  backend = spawn(npm, ['run', 'demo'], {
    cwd: serverDir,
    stdio: 'inherit',
    env: { ...process.env, PORT: String(apiPort) },
  });
  backend.on('exit', (code) => {
    backend = null;
    if (quitting) return;
    if (code === RESET_EXIT) {
      console.log('[sim] reset — starting a fresh simulated studio');
      startBackend();
    } else {
      console.error(`[sim] backend stopped (code ${code}); stopping the simulator`);
      quit(code || 1);
    }
  });
}

const web = spawn(npm, ['exec', '--', 'vite', '--config', 'vite.sim.config.ts'], {
  cwd: appDir,
  stdio: 'inherit',
  env: { ...process.env, PORT: String(port), SIM_API_PORT: String(apiPort) },
});
web.on('exit', (code) => {
  if (!quitting) quit(code || 0);
});

function quit(code) {
  quitting = true;
  backend?.kill('SIGTERM');
  if (web.exitCode === null) web.kill('SIGTERM');
  setTimeout(() => process.exit(code), 300);
}

process.on('SIGINT', () => quit(0));
process.on('SIGTERM', () => quit(0));

startBackend();
console.log(`[sim] Studio Simulator on http://127.0.0.1:${port} (backend on ${apiPort})`);
