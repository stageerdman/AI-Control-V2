/* The embeddable prototype's stand-in for the server: plays app/embed/recording.json back in the page.
   - GET: the newest answer at or before the visitor's time (a playing scene's answers first), else the first
     one recorded, else a 404 — never the network.
   - Streams: one virtual log per stream; recorded events arrive on schedule with fresh, ever-growing ids, so a
     resume (?after=) or an office snapshot's `lastEventId` always lines up.
   - Writes: the chat message plays the matching scene from now, the recorded text swapped for the visitor's;
     any other write gets its recorded answer, else a quiet 204.
   - Recorded timestamps are shifted to the visitor's clock, so "2 min ago" stays true. */
import { afterOf, type Answer, type Ev, pathKey, type Recording, type Scene, writeKey } from './recording';

type Part = { shift: number; startAt: number };
type Playing = Part & { scene: Scene };
type Entry = { at: number; ev: Ev; part: Part; id: number | null };
type Listener = (e: Entry) => void;

/** A work request, the way the demo director tells work from chat. */
const WORK =
  /^(please\s+)?(build|add|make|create|implement|fix|ship|write|set up|setup|research|compare|investigate|find out|review|refactor|design|improve|update|remove|migrate|test|document)\b/i;
export const isWork = (text: string): boolean => WORK.test(text.trim()) && !text.trim().endsWith('?');

const ISO = /"(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z)"/g;
const esc = (s: string) => JSON.stringify(s).slice(1, -1);

export type ReplayOpts = { now?: () => number };

export function createReplay(rec: Recording, opts: ReplayOpts = {}) {
  const now = opts.now ?? (() => Date.now());
  const openAt = now();
  const base: Part = { shift: openAt - (rec.wall + rec.start), startAt: openAt - rec.start };
  const playing: Playing[] = []; // newest last
  const swaps = new Map<string, string>(); // recorded text → what the visitor typed (JSON-escaped both)

  /* ---------- text: shifted dates, swapped words ---------- */
  function dress(body: string, part: Part): string {
    let out = part.shift ? body.replace(ISO, (_, d) => `"${new Date(Date.parse(d) + part.shift).toISOString()}"`) : body;
    for (const [from, to] of swaps) if (from && from !== to) out = out.split(from).join(to);
    return out;
  }

  /* ---------- streams ---------- */
  const logs = new Map<string, Entry[]>(); // arrived, in order
  const lastId = new Map<string, number>();
  const pending: Array<{ key: string; e: Entry }> = []; // sorted by at
  const listeners = new Map<string, Set<Listener>>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const enqueue = (key: string, evs: Ev[] | undefined, part: Part) => {
    for (const ev of evs ?? []) pending.push({ key, e: { at: part.startAt + ev.t, ev, part, id: null } });
    pending.sort((a, b) => a.e.at - b.e.at);
  };
  function pump() {
    const t = now();
    while (pending.length && pending[0].e.at <= t) {
      const { key, e } = pending.shift() as { key: string; e: Entry };
      if (e.ev.id != null) {
        e.id = (lastId.get(key) ?? 0) + 1;
        lastId.set(key, e.id);
      }
      let log = logs.get(key);
      if (!log) logs.set(key, (log = []));
      log.push(e);
      for (const fn of listeners.get(key) ?? []) fn(e);
    }
    if (timer) clearTimeout(timer);
    timer = pending.length ? setTimeout(pump, Math.max(0, pending[0].e.at - now())) : null;
  }
  for (const [key, evs] of Object.entries(rec.base.streams)) enqueue(key, evs, base);

  /** The stream's id as it stood at a moment (what a snapshot taken then had seen). */
  const idAt = (key: string, at: number): number => {
    let id = 0;
    for (const e of logs.get(key) ?? []) if (e.at <= at && e.id != null) id = e.id;
    return id;
  };

  const eventData = (e: Entry): string => {
    let data = dress(e.ev.data, e.part);
    if (e.id != null && /"id"\s*:\s*\d/.test(data)) {
      try {
        const o = JSON.parse(data);
        if (o && typeof o === 'object' && typeof o.id === 'number') data = JSON.stringify({ ...o, id: e.id });
      } catch {}
    }
    return data;
  };

  /* ---------- GET ---------- */
  function lookup(key: string): { a: Answer; part: Part; at: number } | null {
    const t = now();
    for (let i = playing.length - 1; i >= 0; i--) {
      const p = playing[i];
      const a = latest(p.scene.gets[key], t - p.startAt);
      if (a) return { a, part: p, at: p.startAt + a.t };
    }
    const list = rec.base.gets[key];
    const a = latest(list, t - base.startAt) ?? list?.[0];
    if (a) return { a, part: base, at: base.startAt + a.t };
    for (const s of rec.scenes) {
      const first = s.gets[key]?.[0];
      if (first) return { a: first, part: { shift: now() - s.wall - first.t, startAt: t - first.t }, at: t };
    }
    return null;
  }

  function answerGet(key: string): Response {
    const hit = lookup(key);
    if (!hit) return json(404, JSON.stringify({ error: { code: 'not_found', message: `Not in the prototype: ${key}` } }));
    let body = dress(hit.a.body, hit.part);
    const project = /^\/projects\/([^/?]+)/.exec(key)?.[1];
    if (project && body.includes('"lastEventId"')) {
      try {
        const o = JSON.parse(body);
        if (o && typeof o === 'object' && 'lastEventId' in o) {
          o.lastEventId = idAt(`/projects/${project}/events`, Math.min(hit.at, now()));
          body = JSON.stringify(o);
        }
      } catch {}
    }
    return json(hit.a.status, body);
  }

  /* ---------- writes ---------- */
  function play(scene: Scene, typed: string | null): Response {
    const startAt = now();
    const p: Playing = { scene, shift: startAt - scene.wall, startAt };
    if (scene.text != null && typed != null) swaps.set(esc(scene.text), esc(typed));
    const i = playing.findIndex((x) => x.scene === scene);
    if (i >= 0) playing.splice(i, 1);
    playing.push(p);
    for (const [key, evs] of Object.entries(scene.streams)) enqueue(key, evs, p);
    pump();
    return json(scene.status, dress(scene.body, p));
  }

  function answerWrite(method: string, url: string, body: string | null): Response {
    const key = pathKey(url);
    const matching = rec.scenes.filter((s) => s.method === method && s.path === key);
    if (matching.length) {
      let typed: string | null = null;
      try {
        const t = JSON.parse(body ?? '').text;
        if (typeof t === 'string') typed = t;
      } catch {}
      const work = typed != null && isWork(typed);
      const scene =
        matching.find((s) => s.text != null && isWork(s.text) === work) ?? (matching[0] as Scene);
      return play(scene, typed);
    }
    const w = rec.base.writes[writeKey(method, url)];
    return w ? json(w.status, dress(w.body, base)) : new Response(null, { status: 204 });
  }

  /* ---------- the globals ---------- */
  const realFetch = globalThis.fetch;
  async function fetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
    const req = typeof Request !== 'undefined' && input instanceof Request ? input : null;
    const url = req ? req.url : String(input);
    if (/^(data|blob):/.test(url)) return realFetch(input, init);
    const method = (init.method ?? req?.method ?? 'GET').toUpperCase();
    pump();
    if (method === 'GET' || method === 'HEAD') return answerGet(pathKey(url));
    const body = typeof init.body === 'string' ? init.body : req ? await req.text() : null;
    return answerWrite(method, url, body);
  }

  class ReplayEventSource extends EventTarget {
    static readonly CONNECTING = 0;
    static readonly OPEN = 1;
    static readonly CLOSED = 2;
    readonly CONNECTING = 0;
    readonly OPEN = 1;
    readonly CLOSED = 2;
    readonly url: string;
    readonly withCredentials = false;
    readyState = 0;
    onopen: ((e: Event) => void) | null = null;
    onerror: ((e: Event) => void) | null = null;
    onmessage: ((e: MessageEvent) => void) | null = null;
    #key: string;
    #fn: Listener = (e) => this.#send(e);

    constructor(url: string | URL) {
      super();
      this.url = String(url);
      this.#key = pathKey(this.url);
      const after = afterOf(this.url);
      setTimeout(() => {
        if (this.readyState === 2) return;
        pump();
        this.readyState = 1;
        const open = new Event('open');
        this.dispatchEvent(open);
        this.onopen?.(open);
        const log = logs.get(this.#key) ?? [];
        const withIds = log.filter((e) => e.id != null && e.id > after);
        const backlog = log.some((e) => e.id != null) ? withIds : log.slice(-1);
        for (const e of backlog) if (this.readyState === 1) this.#send(e);
        if (this.readyState !== 1) return;
        let set = listeners.get(this.#key);
        if (!set) listeners.set(this.#key, (set = new Set()));
        set.add(this.#fn);
      }, 0);
    }

    #send(e: Entry) {
      const m = new MessageEvent(e.ev.type, { data: eventData(e), lastEventId: e.id == null ? '' : String(e.id) });
      this.dispatchEvent(m);
      if (e.ev.type === 'message') this.onmessage?.(m);
    }

    close() {
      this.readyState = 2;
      listeners.get(this.#key)?.delete(this.#fn);
    }
  }

  return { fetch, EventSource: ReplayEventSource, pump };
}

/** The newest answer at or before t (answers are in time order). */
function latest(list: Answer[] | undefined, t: number): Answer | undefined {
  let hit: Answer | undefined;
  for (const a of list ?? []) {
    if (a.t > t) break;
    hit = a;
  }
  return hit;
}

function json(status: number, body: string): Response {
  if (status === 204 || status === 304) return new Response(null, { status });
  return new Response(body, { status, headers: { 'content-type': 'application/json' } });
}

/** A Storage kept in memory: the prototype never reads or writes the host page's storage. */
export class MemoryStorage implements Storage {
  #m = new Map<string, string>();
  get length() {
    return this.#m.size;
  }
  key(i: number) {
    return [...this.#m.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.#m.get(String(k)) ?? null;
  }
  setItem(k: string, v: string) {
    this.#m.set(String(k), String(v));
  }
  removeItem(k: string) {
    this.#m.delete(String(k));
  }
  clear() {
    this.#m.clear();
  }
}

/** Puts the replay in place of the network and storage (call before the app loads). */
export function install(rec: Recording, target: typeof globalThis = globalThis): ReturnType<typeof createReplay> {
  const r = createReplay(rec);
  const define = (name: string, value: unknown) =>
    Object.defineProperty(target, name, { value, configurable: true, writable: true });
  define('fetch', r.fetch);
  define('EventSource', r.EventSource);
  define('localStorage', new MemoryStorage());
  define('sessionStorage', new MemoryStorage());
  return r;
}
