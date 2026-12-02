import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Recording } from './recording';
import { createReplay, install, isWork, MemoryStorage } from './replay';

const WALL = Date.parse('2026-01-01T00:00:00.000Z');
const OPEN = Date.parse('2026-06-01T12:00:00.000Z');

const rec = (): Recording => ({
  version: 1,
  start: 1000,
  wall: WALL,
  base: {
    gets: {
      '/projects': [
        { t: 500, status: 200, body: '{"n":1}' },
        { t: 3000, status: 200, body: '{"n":2}' },
      ],
      '/projects/p/office': [{ t: 900, status: 200, body: '{"lastEventId":2,"at":"2026-01-01T00:00:01.000Z"}' }],
    },
    streams: {
      '/projects/p/events': [
        { t: 100, id: 1, type: 'task', data: '{"id":1}' },
        { t: 900, id: 2, type: 'task', data: '{"id":2}' },
        { t: 5000, id: 3, type: 'chat', data: '{"id":3,"text":"later"}' },
      ],
      '/credits/events': [
        { t: 200, id: null, type: 'credits', data: '{"a":1}' },
        { t: 800, id: null, type: 'credits', data: '{"a":2}' },
      ],
    },
    writes: { 'POST /asks/seen': { status: 200, body: '{"ok":true}' } },
  },
  scenes: [
    {
      method: 'POST',
      path: '/projects/p/threads/a/messages',
      text: 'Hello team',
      status: 202,
      body: '{"message":{"text":"Hello team"}}',
      wall: WALL + 10_000,
      gets: { '/projects': [{ t: 2000, status: 200, body: '{"said":"Hello team"}' }] },
      streams: { '/projects/p/events': [{ t: 1000, id: 40, type: 'chat', data: '{"id":40,"text":"Hello team back"}' }] },
      writes: {},
    },
    {
      method: 'POST',
      path: '/projects/p/threads/a/messages',
      text: 'Build the order form',
      status: 202,
      body: '{"message":{"text":"Build the order form"}}',
      wall: WALL + 20_000,
      gets: {},
      streams: { '/projects/p/events': [{ t: 500, id: 50, type: 'goal', data: '{"id":50,"title":"Build the order form"}' }] },
      writes: {},
    },
  ],
});

const get = async (r: ReturnType<typeof createReplay>, path: string) => {
  const res = await r.fetch(`/api${path}`);
  return { status: res.status, body: res.status === 204 ? null : await res.json() };
};
const post = (r: ReturnType<typeof createReplay>, path: string, body: unknown) =>
  r.fetch(`/api${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });

type Got = { type: string; id: string; data: unknown };
function listen(r: ReturnType<typeof createReplay>, url: string, types = ['task', 'chat', 'goal', 'credits']) {
  const got: Got[] = [];
  const es = new r.EventSource(url);
  for (const t of types)
    es.addEventListener(t, (e) => {
      const m = e as MessageEvent;
      got.push({ type: t, id: m.lastEventId, data: JSON.parse(m.data) });
    });
  return { es, got };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(OPEN);
});
afterEach(() => vi.useRealTimers());

describe('GET by time', () => {
  it('answers the newest at or before now, else the first, else 404', async () => {
    const r = createReplay(rec());
    expect((await get(r, '/projects')).body).toEqual({ n: 1 });
    vi.advanceTimersByTime(2100); // base t = 3100
    expect((await get(r, '/projects')).body).toEqual({ n: 2 });
    const miss = await get(r, '/nope');
    expect(miss.status).toBe(404);
    expect(miss.body.error.code).toBe('not_found');
  });

  it('shifts timestamps to the visitor clock and aligns lastEventId with the stream', async () => {
    const r = createReplay(rec());
    const office = (await get(r, '/projects/p/office')).body;
    // recorded at wall+1s, base start is 1s in → that moment is the visitor's open
    expect(office.at).toBe(new Date(OPEN).toISOString());
    expect(office.lastEventId).toBe(2);
  });
});

describe('streams', () => {
  it('replays what has arrived after the resume id, then the rest on schedule', async () => {
    const r = createReplay(rec());
    const { got } = listen(r, '/api/projects/p/events?after=1');
    await vi.advanceTimersByTimeAsync(1);
    expect(got.map((g) => g.id)).toEqual(['2']);
    await vi.advanceTimersByTimeAsync(4000);
    expect(got.map((g) => g.id)).toEqual(['2', '3']);
    expect(got[1]).toMatchObject({ type: 'chat', data: { id: 3, text: 'later' } });
  });

  it('gives an id-less stream its latest state, and stops on close', async () => {
    const r = createReplay(rec());
    const { es, got } = listen(r, '/api/credits/events');
    await vi.advanceTimersByTimeAsync(1);
    expect(got).toEqual([{ type: 'credits', id: '', data: { a: 2 } }]);
    es.close();
    expect(es.readyState).toBe(2);
  });

  it('opens unknown streams quietly', async () => {
    const r = createReplay(rec());
    const es = new r.EventSource('/api/drafts/x/events');
    const opened = vi.fn();
    es.onopen = opened;
    await vi.advanceTimersByTimeAsync(1);
    expect(opened).toHaveBeenCalledOnce();
    expect(es.readyState).toBe(1);
  });
});

describe('scenes', () => {
  it('a chat message plays the chat scene with the visitor’s words', async () => {
    const r = createReplay(rec());
    const { got } = listen(r, '/api/projects/p/events?after=2', ['chat']);
    await vi.advanceTimersByTimeAsync(1);
    const res = await post(r, '/projects/p/threads/a/messages', { text: 'hi "you"' });
    expect(res.status).toBe(202);
    expect(await res.json()).toEqual({ message: { text: 'hi "you"' } });
    await vi.advanceTimersByTimeAsync(1000);
    // fresh id after the base's, the text swapped
    expect(got).toEqual([{ type: 'chat', id: '3', data: { id: 3, text: 'hi "you" back' } }]);
    await vi.advanceTimersByTimeAsync(1000);
    expect((await get(r, '/projects')).body).toEqual({ said: 'hi "you"' });
    // the base keeps playing after it, with ids still growing
    await vi.advanceTimersByTimeAsync(3000);
    expect(got.map((g) => g.id)).toEqual(['3', '4']);
  });

  it('a work request plays the work scene', async () => {
    const r = createReplay(rec());
    const { got } = listen(r, '/api/projects/p/events', ['goal']);
    await post(r, '/projects/p/threads/a/messages', { text: 'add a dark mode' });
    await vi.advanceTimersByTimeAsync(600);
    expect(got.map((g) => g.data)).toEqual([{ id: 3, title: 'add a dark mode' }]);
  });

  it('tells work from chat like the demo director', () => {
    expect(isWork('Build the order form')).toBe(true);
    expect(isWork('please fix the header')).toBe(true);
    expect(isWork('build it?')).toBe(false);
    expect(isWork('Hello team')).toBe(false);
  });
});

describe('writes', () => {
  it('answers a recorded write, else a quiet 204', async () => {
    const r = createReplay(rec());
    expect((await post(r, '/asks/seen', {})).status).toBe(200);
    expect((await post(r, '/projects/p/whatever', {})).status).toBe(204);
  });
});

describe('isolation', () => {
  it('never reaches the real network', async () => {
    const real = vi.fn();
    vi.stubGlobal('fetch', real);
    const r = createReplay(rec());
    await get(r, '/projects');
    await get(r, '/nope');
    await post(r, '/x', {});
    expect(real).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('install swaps fetch, EventSource and storage on its target only', () => {
    const target = {} as typeof globalThis;
    install(rec(), target);
    expect(typeof target.fetch).toBe('function');
    expect(typeof target.EventSource).toBe('function');
    target.localStorage.setItem('k', 'v');
    expect(target.localStorage.getItem('k')).toBe('v');
    expect(target.sessionStorage.getItem('k')).toBeNull();
  });

  it('memory storage behaves like Storage', () => {
    const s = new MemoryStorage();
    s.setItem('a', '1');
    s.setItem('b', '2');
    expect([s.length, s.key(1), s.getItem('a')]).toEqual([2, 'b', '1']);
    s.removeItem('a');
    s.clear();
    expect(s.length).toBe(0);
  });
});

describe('the committed recording', () => {
  const real = JSON.parse(readFileSync(new URL('./recording.json', import.meta.url), 'utf8')) as Recording;
  it('opens the home screen and the lemonade office', async () => {
    const r = createReplay(real);
    for (const p of ['/projects', '/agents', '/projects/lemonade/office']) expect((await get(r, p)).status, p).toBe(200);
  });
});
