import { describe, expect, it } from 'vitest';
import {
  createMemoryGuard,
  defaultCap,
  parseTopMem,
  pickRunaways,
  readFootprints,
} from '../../src/reaper/memory-guard.ts';
import type { Proc } from '../../src/running/processes.ts';

const GB = 1024 ** 3;
const KEY = 'abc123def456';
const proc = (pid: number, ppid: number, command: string): Proc => ({ pid, ppid, pgid: pid, elapsedSec: 5, command });
const WEBKIT =
  '/Users/me/Library/Caches/ms-playwright/webkit-2104/Playwright.app/Contents/Frameworks/WebKit.framework/XPCServices/com.apple.WebKit.Networking.xpc/Contents/MacOS/com.apple.WebKit.Networking.Development';

/** The studio (100), an agent's node under it (200, tagged), its child (201, untagged Apple binary),
    the user's own Notion (300), and Playwright's WebKit helper launched by launchd (400). */
const table: Proc[] = [
  proc(100, 1, 'node server/src/main.ts'),
  proc(200, 100, `node tsx probe.ts AI_STUDIO_OWNER=${KEY}`),
  proc(201, 200, '/bin/sh -c sleep 1'),
  proc(300, 1, '/Applications/Notion.app/Contents/MacOS/Notion'),
  proc(400, 1, WEBKIT),
];

describe('parseTopMem', () => {
  it('reads pid and footprint with units and +/- marks, skipping headers', () => {
    const text = 'Processes: 600 total\n\nPID    MEM  \n2905   42G+\n1269   1131M\n402    675M \n7  512K-\n9 12B\n';
    const m = parseTopMem(text);
    expect(m.get(2905)).toBe(42 * GB);
    expect(m.get(1269)).toBe(1131 * 1024 ** 2);
    expect(m.get(402)).toBe(675 * 1024 ** 2);
    expect(m.get(7)).toBe(512 * 1024);
    expect(m.get(9)).toBe(12);
    expect(m.size).toBe(5);
  });
});

describe('pickRunaways', () => {
  const cap = 5 * GB;
  it('stops a tagged process, or one under it, over the cap', () => {
    const big = new Map([
      [200, 6 * GB],
      [201, 7 * GB],
    ]);
    expect(pickRunaways(big, table, KEY, 100, cap).map((r) => r.pid)).toEqual([200, 201]);
  });
  it('stops a Playwright browser helper over the cap though it carries no tag', () => {
    const r = pickRunaways(new Map([[400, 42 * GB]]), table, KEY, 100, cap);
    expect(r).toEqual([{ pid: 400, bytes: 42 * GB, command: WEBKIT }]);
  });
  it('never touches the user’s own apps, the studio itself, or ours under the cap', () => {
    const big = new Map([
      [300, 20 * GB],
      [100, 20 * GB],
      [200, 4 * GB],
    ]);
    expect(pickRunaways(big, table, KEY, 100, cap)).toEqual([]);
  });
});

describe('createMemoryGuard', () => {
  it('reads the process table only when something is over the cap, and KILLs the runaway', async () => {
    let reads = 0;
    const sent: string[] = [];
    const stopped: number[] = [];
    let sizes = new Map([[400, 1 * GB]]);
    const guard = createMemoryGuard({
      key: KEY,
      self: 100,
      cap: 5 * GB,
      footprints: async () => sizes,
      io: {
        procs: () => {
          reads++;
          return table;
        },
        kill: (pid, sig) => {
          sent.push(`${sig}:${pid}`);
          return true;
        },
      },
      onStop: (r) => stopped.push(r.pid),
    });
    expect(await guard.check()).toEqual([]);
    expect(reads).toBe(0);
    sizes = new Map([[400, 42 * GB]]);
    expect((await guard.check()).map((r) => r.pid)).toEqual([400]);
    expect(reads).toBe(1);
    expect(sent).toEqual(['SIGKILL:400']);
    expect(stopped).toEqual([400]);
  });
});

describe('defaultCap', () => {
  it('is 35% of memory, kept between 4 and 12 GB', () => {
    expect(defaultCap(16 * GB)).toBeCloseTo(5.6 * GB);
    expect(defaultCap(8 * GB)).toBe(4 * GB);
    expect(defaultCap(128 * GB)).toBe(12 * GB);
  });
});

describe.runIf(process.platform === 'darwin')('readFootprints (live)', () => {
  it('reads real footprints from top', async () => {
    const m = await readFootprints();
    expect(m.size).toBeGreaterThan(0);
    for (const bytes of m.values()) expect(bytes).toBeGreaterThan(0);
  });
});
