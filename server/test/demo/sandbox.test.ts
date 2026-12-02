import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEMO_BEATS,
  demoBeats,
  demoConfig,
  demoTicker,
  sweepOldSims,
  writeDemoModules,
} from '../../src/demo/sandbox.ts';
import { demoSeed } from '../../src/demo/seed.ts';
import { testApp } from '../helpers.ts';

describe('demo sandbox', () => {
  afterEach(() => vi.useRealTimers());

  it('lives in a fresh temp folder, never the real studio home, and cleans up', () => {
    const a = demoConfig(4320);
    const b = demoConfig(4320);
    try {
      expect(a.config.home).not.toBe(b.config.home);
      for (const p of [a.config.home, a.config.sandbox, a.config.controlHome, a.config.dbPath])
        expect(p.startsWith(join(homedir(), '.ai-studio'))).toBe(false);
      writeDemoModules(a.config.controlHome);
      expect(existsSync(join(a.config.controlHome, 'modules', 'CODING.md'))).toBe(true);
    } finally {
      a.cleanup();
      b.cleanup();
    }
    expect(existsSync(a.config.controlHome)).toBe(false);
  });

  it('each start is empty: a dead simulator’s leftovers are swept, a running one is kept', () => {
    const base = mkdtempSync(join(tmpdir(), 'sweep-'));
    try {
      const dead = demoConfig(4320, base);
      const live = demoConfig(4320, base);
      writeFileSync(join(dead.config.home, '..', 'owner.pid'), '999999999');
      const other = join(base, 'not-ours');
      mkdirSync(other);
      sweepOldSims(base);
      expect(existsSync(join(dead.config.home, '..'))).toBe(false);
      expect(existsSync(join(live.config.home, '..'))).toBe(true);
      expect(existsSync(other)).toBe(true);
      const next = demoConfig(4320, base);
      expect(readdirSync(join(next.config.home, '..'))).toEqual(['owner.pid']);
    } finally {
      rmSync(base, { recursive: true, force: true });
    }
  });

  it('plays its beats through the real thread route, and stop() cancels the rest', async () => {
    vi.useFakeTimers();
    const inject = vi.fn(async () => ({}));
    const t = demoTicker({ inject } as never, [
      { afterMs: 10, projectId: 'p', agentId: 'a', text: 'one' },
      { afterMs: 1000, projectId: 'p', agentId: 'a', text: 'two' },
    ]);
    t.start();
    await vi.advanceTimersByTimeAsync(20);
    expect(inject).toHaveBeenCalledWith({
      method: 'POST',
      url: '/projects/p/threads/a/messages',
      payload: { text: 'one' },
    });
    t.stop();
    await vi.advanceTimersByTimeAsync(2000);
    expect(inject).toHaveBeenCalledTimes(1);
  });

  it('AI_STUDIO_DEMO_BEATS keeps the first N beats; unset or invalid keeps all', () => {
    expect(demoBeats(undefined)).toEqual(DEMO_BEATS);
    expect(demoBeats('')).toEqual(DEMO_BEATS);
    expect(demoBeats('abc')).toEqual(DEMO_BEATS);
    expect(demoBeats('-1')).toEqual(DEMO_BEATS);
    expect(demoBeats('1')).toEqual(DEMO_BEATS.slice(0, 1));
    expect(demoBeats('0')).toEqual([]);
  });

  it.each(DEMO_BEATS)('the seeded studio accepts the beat “$text”', async (b) => {
    const h = testApp();
    try {
      demoSeed(h.store, h.secrets, h.config.sandbox);
      const res = await h.call('POST', `/projects/${b.projectId}/threads/${b.agentId}/messages`, {
        text: b.text,
      });
      expect(res.status, JSON.stringify(res.body)).toBe(202);
    } finally {
      await h.close();
    }
  });
});
