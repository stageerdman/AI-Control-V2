/* Records the REAL Studio Simulator for the embeddable prototype (`node scripts/embed/record.mjs`).
   Starts the demo backend, a recording proxy in front of it and the real app (vite.sim.config.ts) pointed at
   the proxy; a headless Chromium walks every main screen while the demo beats play, then sends the chat
   messages a visitor would ("scenes"). Every GET answer and every live event is written down with its time
   → app/embed/recording.json, which app/embed/replay.ts plays back in the page. Nothing here ships. */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import http from 'node:http';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { emptyTrack, pathKey, pushAnswer, sseParser, writeKey } from '../../embed/recording.ts';

const appDir = join(import.meta.dirname, '..', '..');
const serverDir = join(appDir, '..', 'server');
const OUT = join(appDir, 'embed', 'recording.json');
/* the visitor "opens" here: the price-board beat (3 s) and its work (~25 s) are already history */
const OPEN_MS = Number(process.env.OPEN_MS) || 32_000;
const BASE_MS = Number(process.env.BASE_MS) || 45_000; // past the open, so the base ends quiet
const POLL_MS = 2500;
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer();
    s.once('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
const [apiPort, proxyPort, webPort] = [await freePort(), await freePort(), await freePort()];
const api = `http://127.0.0.1:${apiPort}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const log = (m) => console.log(`[rec ${((Date.now() - t0) / 1000).toFixed(1)}s] ${m}`);

/* ---------- the recording ---------- */
const base = emptyTrack();
const scenes = [];
let track = base; // where answers go right now
let trackStart = t0; // its clock
let firstAppAt = null; // base time of the app's first request
let armed = null; // a scene waiting for its trigger: { method, test, text }
const seen = new Map(); // stream key → Set of ids already recorded (any track)
const lastData = new Map(); // stream key → last data (streams without ids)
const getPaths = new Map(); // GET key → a real path to poll it with
const now = () => Date.now() - trackStart;

const isStream = (path) => /\/events(\?|$)/.test(path);

function recordGet(path, status, body) {
  const key = pathKey(path);
  if (!getPaths.has(key)) getPaths.set(key, path);
  track.gets[key] ??= [];
  pushAnswer(track.gets[key], { t: now(), status, body });
}

function recordEvent(key, f) {
  const id = f.id != null && f.id !== '' ? Number(f.id) : null;
  if (id != null) {
    let s = seen.get(key);
    if (!s) seen.set(key, (s = new Set()));
    if (s.has(id)) return;
    s.add(id);
  } else {
    if (lastData.get(key) === f.data) return;
    lastData.set(key, f.data);
  }
  track.streams[key] ??= [];
  track.streams[key].push({ t: now(), id, type: f.event, data: f.data });
}

/** Reads an SSE response into the recording until it ends. */
function readStream(path, res) {
  const key = pathKey(path);
  const parse = sseParser();
  res.setEncoding('utf8');
  res.on('data', (chunk) => {
    for (const f of parse(chunk)) recordEvent(key, f);
  });
}

/* ---------- backend ---------- */
const backend = spawn(npm, ['run', 'demo'], {
  cwd: serverDir,
  stdio: ['ignore', 'inherit', 'inherit'],
  /* only the first beat (the price board): later beats would post in the visitor's name after they open */
  env: { ...process.env, PORT: String(apiPort), AI_STUDIO_DEMO_BEATS: '1' },
});
for (let i = 0; ; i++) {
  const ok = await fetch(`${api}/health`)
    .then((r) => r.ok)
    .catch(() => false);
  if (ok) break;
  if (i > 120) throw new Error('demo backend did not start');
  await wait(250);
}
log(`backend on ${apiPort}`);

/* our own connection to every project's stream, from the first event, so the full log is captured */
const listOf = (j, k) => (Array.isArray(j) ? j : Array.isArray(j?.[k]) ? j[k] : []);
const getJson = (path) => fetch(api + path).then((r) => (r.ok ? r.json() : null));
const projects = listOf(await getJson('/projects'), 'projects').map((p) => p.id);
const watched = new Set();
const watch = (path) => {
  if (watched.has(pathKey(path))) return;
  watched.add(pathKey(path));
  http.get(`${api}${path}`, { headers: { accept: 'text/event-stream' } }, (res) => readStream(path, res));
};
for (const id of projects) watch(`/projects/${encodeURIComponent(id)}/events`);

/* ---------- recording proxy (vite → here → backend) ---------- */
const proxy = http.createServer((req, res) => {
  const path = req.url;
  if (firstAppAt === null) firstAppAt = Date.now() - t0;
  const chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const body = Buffer.concat(chunks);
    /* a scene starts when its message arrives, before the backend sees it: everything it sets off
       (its own thread.message too) lands in the scene, not in the track before */
    const scene = startScene(req.method, path, body.toString('utf8'));
    const headers = { ...req.headers, host: `127.0.0.1:${apiPort}` };
    delete headers.origin;
    delete headers['accept-encoding'];
    const up = http.request(`${api}${path}`, { method: req.method, headers }, (ur) => {
      res.writeHead(ur.statusCode, ur.headers);
      const sse = String(ur.headers['content-type'] ?? '').includes('text/event-stream');
      if (sse) {
        readStream(path, ur);
        ur.pipe(res);
        return;
      }
      const out = [];
      ur.on('data', (c) => out.push(c));
      ur.on('end', () => {
        const text = Buffer.concat(out).toString('utf8');
        res.end(text);
        if (scene) Object.assign(scene, { status: ur.statusCode, body: text });
        else if (req.method === 'GET') recordGet(path, ur.statusCode, text);
        else track.writes[writeKey(req.method, path)] = { status: ur.statusCode, body: text };
      });
    });
    up.on('error', () => res.writeHead(502).end());
    res.on('close', () => up.destroy());
    up.end(body);
  });
});

/** The armed scene's trigger has arrived: switch the recording to a new scene track and return it. */
function startScene(method, path, reqBody) {
  if (!armed || method !== armed.method || !armed.test.test(path)) return null;
  let typed = null;
  try {
    typed = JSON.parse(reqBody).text ?? null;
  } catch {}
  trackStart = Date.now();
  const scene = { ...emptyTrack(), method, path: pathKey(path), text: typed, status: 0, body: '', wall: trackStart };
  scenes.push(scene);
  track = scene;
  armed = null;
  log(`scene ${scenes.length}: ${method} ${path}`);
  return scene;
}
await new Promise((r) => proxy.listen(proxyPort, '127.0.0.1', r));

/* ---------- the real app ---------- */
const web = spawn(npm, ['exec', '--', 'vite', '--config', 'vite.sim.config.ts'], {
  cwd: appDir,
  stdio: ['ignore', 'ignore', 'inherit'],
  env: { ...process.env, PORT: String(webPort), SIM_API_PORT: String(proxyPort) },
});
const WEB = `http://127.0.0.1:${webPort}/`;
for (let i = 0; ; i++) {
  const ok = await fetch(WEB)
    .then((r) => r.ok)
    .catch(() => false);
  if (ok) break;
  if (i > 120) throw new Error('vite did not start');
  await wait(250);
}
log(`app on ${webPort}`);

/* a dense timeline: every GET the app has asked for, re-asked straight from the backend */
let polling = true;
const poller = (async () => {
  while (polling) {
    await wait(POLL_MS);
    for (const [, path] of [...getPaths]) {
      const r = await fetch(api + path).catch(() => null);
      if (r) recordGet(path, r.status, await r.text());
    }
  }
})();

/* ---------- the walk ---------- */
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on('pageerror', (e) => log(`page error: ${e.message}`));
await page.goto(WEB);
await page.waitForTimeout(1500);
const go = async (hash, ms = 1200) => {
  await page.evaluate((h) => {
    location.hash = h;
  }, hash);
  await page.waitForTimeout(ms);
};
const visitAll = async () => {
  await go('#projects');
  for (const id of projects) await go(`#office/${id}`, 1000);
  for (const sub of ['board', 'how', 'health', 'features', 'reports']) await go(`#office/lemonade/${sub}`);
  for (const f of listOf(await getJson('/projects/lemonade/features'), 'features'))
    await go(`#office/lemonade/feature/${encodeURIComponent(f.id)}`, 800);
  for (const r of listOf(await getJson('/projects/lemonade/reports'), 'reports'))
    await go(`#office/lemonade/report/${encodeURIComponent(r.id)}`, 800);
  await go('#cast');
  for (const a of listOf(await getJson('/agents'), 'agents')) await go(`#cast/agent/${encodeURIComponent(a.id)}`, 800);
  await go('#cast/teams');
  for (const t of listOf(await getJson('/teams'), 'teams')) await go(`#cast/teams/${encodeURIComponent(t.id)}`, 800);
  await go('#access');
  await go('#blueprint');
};
await visitAll();
await go('#office/lemonade');
while (Date.now() - t0 < BASE_MS) await page.waitForTimeout(1000);
await visitAll(); // the screens again, now with the beats' goal, features and report
await go('#office/lemonade', 2500);
log(`base done: ${Object.keys(base.gets).length} GET keys, ${Object.keys(base.streams).length} streams`);

/* ---------- scenes: what a visitor's chat message sets off (recorded in the office) ---------- */
const box = page.getByPlaceholder(/Message Pixel/);
const scene = async (text, ms) => {
  armed = { method: 'POST', test: /\/threads\/[^/]+\/messages$/, text };
  await box.click();
  await box.fill(text);
  await box.press('Enter');
  for (let i = 0; i < 40 && armed; i++) await page.waitForTimeout(250);
  if (armed) throw new Error(`scene "${text}" never sent`);
  await page.waitForTimeout(ms);
};
await scene('Hello team', 10_000); // a plain chat: the director answers
await scene('Build the order form', 70_000); // work: a goal, the team builds it, the goal is done

/* ---------- write it ---------- */
polling = false;
await poller;
await browser.close();
/* a scene's poller answers mostly repeat the base: drop the leading ones equal to the base's last answer */
for (const s of scenes)
  for (const [k, list] of Object.entries(s.gets)) {
    const last = base.gets[k]?.at(-1);
    while (last && list.length && list[0].status === last.status && list[0].body === last.body) list.shift();
    if (!list.length) delete s.gets[k];
  }
const recording = { version: 1, start: Math.max(firstAppAt ?? 0, OPEN_MS), wall: t0, base, scenes };
/* the demo backend's temp folder is nobody's business: show a tidy home instead */
const json = JSON.stringify(recording).replace(/[^"\\\s]*ai-studio-sim-[A-Za-z0-9_-]+/g, '~/AI Studio');
writeFileSync(OUT, `${json}\n`);
const kb = Math.round(json.length / 1024);
log(`wrote ${OUT} (${kb} KB): ${scenes.length} scenes`);
proxy.close();
web.kill('SIGTERM');
backend.kill('SIGTERM');
setTimeout(() => process.exit(0), 500);
