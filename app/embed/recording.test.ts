import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { afterOf, type Answer, pathKey, pushAnswer, type Recording, sseParser, writeKey } from './recording';

describe('pathKey', () => {
  it('drops /api and the resume id, sorts the query', () => {
    expect(pathKey('/api/projects/x/events?after=9')).toBe('/projects/x/events');
    expect(pathKey('/projects/x?b=2&a=1')).toBe('/projects/x?a=1&b=2');
    expect(pathKey('http://127.0.0.1:5/api/asks?unseen=true')).toBe('/asks?unseen=true');
    expect(pathKey('/api')).toBe('/');
    expect(pathKey('/apiary')).toBe('/apiary');
  });
  it('reads the resume id', () => {
    expect(afterOf('/p/events?after=12')).toBe(12);
    expect(afterOf('/p/events')).toBe(0);
    expect(afterOf('/p/events?after=-3')).toBe(0);
  });
  it('keys writes by method and path', () => {
    expect(writeKey('post', '/api/asks/seen')).toBe('POST /asks/seen');
  });
});

describe('sseParser', () => {
  it('joins frames split across chunks, drops comments', () => {
    const parse = sseParser();
    expect(parse(': hi\n\nid: 3\nevent: task\nda')).toEqual([]);
    expect(parse('ta: {"a":1}\r\n\r\ndata: x\ndata: y\n\n')).toEqual([
      { id: '3', event: 'task', data: '{"a":1}' },
      { id: null, event: 'message', data: 'x\ny' },
    ]);
  });
  it('ignores frames without data', () => {
    expect(sseParser()('retry: 1000\n\n')).toEqual([]);
  });
});

describe('pushAnswer', () => {
  it('keeps only changes', () => {
    const list: Answer[] = [];
    expect(pushAnswer(list, { t: 0, status: 200, body: 'a' })).toBe(true);
    expect(pushAnswer(list, { t: 5, status: 200, body: 'a' })).toBe(false);
    expect(pushAnswer(list, { t: 9, status: 200, body: 'b' })).toBe(true);
    expect(list.map((a) => a.t)).toEqual([0, 9]);
  });
});

describe('the committed recording', () => {
  const rec = JSON.parse(readFileSync(new URL('./recording.json', import.meta.url), 'utf8')) as Recording;
  it('holds the main screens', () => {
    for (const k of ['/projects', '/agents', '/teams', '/projects/lemonade/office', '/projects/lemonade/work'])
      expect(rec.base.gets[k]?.length, k).toBeGreaterThan(0);
  });
  const events = (list: { t: number; data: string }[]) =>
    list.map((e) => ({ t: e.t, ...(JSON.parse(e.data) as { type: string; payload: Record<string, unknown> }) }));
  it('plays one demo beat, all of it history before the visitor opens the page', () => {
    const base = events(rec.base.streams['/projects/lemonade/events']);
    const asks = base.filter((e) => e.type === 'thread.message' && e.payload.from === 'user');
    expect(asks.map((e) => e.payload.text)).toEqual(['Build the price board']);
    expect(JSON.stringify(base)).not.toContain('Research what lemonade costs');
    /* nothing posts in the chat after open: the visitor is the only one who types */
    expect(base.filter((e) => e.type === 'thread.message' && e.t > rec.start)).toEqual([]);
  });
  it('has a chat scene and a goal scene with events', () => {
    expect(rec.scenes.map((s) => s.text)).toEqual(['Hello team', 'Build the order form']);
    for (const s of rec.scenes) expect(s.streams['/projects/lemonade/events']?.length).toBeGreaterThan(0);
  });
  it('ships the order form to 100% within a minute of the ask', () => {
    const scene = events(rec.scenes[1].streams['/projects/lemonade/events']);
    const asks = scene.filter((e) => e.type === 'thread.message' && e.payload.from === 'user');
    expect(asks.map((e) => e.payload.text)).toEqual(['Build the order form']);
    const full = scene.find((e) => e.type === 'project.progress' && e.payload.pct === 100);
    const shipped = scene.find((e) => e.type === 'feature.shipped');
    expect(full?.t).toBeLessThan(60_000);
    expect(shipped?.t).toBeLessThan(60_000);
  });
});
