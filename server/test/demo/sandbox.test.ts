import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEMO_BEATS, demoConfig, demoTicker, writeDemoModules } from '../../src/demo/sandbox.ts';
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
