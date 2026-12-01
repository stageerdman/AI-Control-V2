/* Demo mode entry point: the REAL backend on throwaway data. A fresh temp folder holds the db,
   the sandbox and a tiny AI Control home; the free scripted runner plays every agent (no model
   calls); gh, self-install, folder pickers and app launches are off. The real studio's data and
   project folders are never read. POST /demo/reset exits 75 — the launcher (app/scripts/sim.mjs)
   starts a fresh one. */
import { join } from 'node:path';
import { buildApp } from '../app.ts';
import { ensureDirs } from '../config.ts';
import { pacedBrain } from '../crew/fake-brain.ts';
import { openDb } from '../db/connection.ts';
import { createStore } from '../db/store.ts';
import { listen } from '../listen.ts';
import { fakeRunner } from '../runtime/fake.ts';
import { fileSecretStore } from '../secrets/secretStore.ts';
import { demoConfig, demoTicker, RESET_EXIT, writeDemoModules } from './sandbox.ts';
import { demoSeed } from './seed.ts';

const { config, cleanup } = demoConfig(Number(process.env.PORT) || 4320);
ensureDirs(config);
writeDemoModules(config.controlHome);
const db = openDb(config.dbPath);
const store = createStore(db, { sandbox: config.sandbox });
const secrets = fileSecretStore(join(config.controlHome, '.env'));
demoSeed(store, secrets, config.sandbox);

const app = buildApp({
  config,
  db,
  store,
  secrets,
  runner: fakeRunner(pacedBrain(Number(process.env.AI_STUDIO_FAKE_PACE_MS) || 1200)),
  logger: { level: 'warn' },
  gh: null,
  ghRun: null,
  ghBin: null,
  selfInstall: null,
  pickFolder: null,
  userHome: join(config.home, 'user-home'),
  cargoTarget: join(config.home, 'cargo-target'),
  openApp: async () => {},
});

let stopping = false;
const stop = (code: number) => {
  if (stopping) return;
  stopping = true;
  ticker.stop();
  void app
    .close()
    .catch(() => {})
    .finally(() => {
      if (db.isOpen) db.close();
      cleanup();
      process.exit(code);
    });
};
app.post('/demo/reset', async (_req, reply) => {
  setTimeout(() => stop(RESET_EXIT), 50);
  return reply.status(202).send({ resetting: true });
});
const ticker = demoTicker(app);
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

try {
  await listen(app, config.host, config.port);
  console.log(`AI Studio simulator backend on http://${config.host}:${config.port} (data in ${config.home})`);
  ticker.start();
} catch (e) {
  console.error(`\nSimulator backend did NOT start: ${(e as Error).message}\n`);
  stop(1);
}
