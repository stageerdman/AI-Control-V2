/* Memory guard: no single process the studio started may eat the Mac's memory.
   Why: on 2026-12-16 an agent's Playwright probe drove a web page into an endless loop; WebKit's network process
   (com.apple.WebKit.Networking) grew to 42 GB in two minutes and macOS killed 1,600 processes, the studio with them.
   How: every few seconds `top` lists the biggest processes by memory footprint (compressed and swapped memory
   included — `ps` RSS hides it). Only when one is over the cap is the process table read, and the process is
   stopped if it is ours: it carries the studio's owner tag (or sits under one that does), or it is a Playwright
   browser process (macOS launches WebKit's helpers itself, so they carry no tag). Cheap when all is well: one
   `top` call per tick and nothing else. */
import { execFile } from 'node:child_process';
import { totalmem } from 'node:os';
import { promisify } from 'node:util';
import { type Proc, type ProcIO, readProcs, signal } from '../running/processes.ts';
import { ownedBy } from './pick.ts';

const run = promisify(execFile);

export const GUARD_INTERVAL_MS = 5_000;
const GB = 1024 ** 3;
/** The cap per process: 35% of the Mac's memory, between 4 and 12 GB (16 GB Mac → 5.6 GB). */
export const defaultCap = (total = totalmem()): number => Math.min(12 * GB, Math.max(4 * GB, total * 0.35));

const UNIT: Record<string, number> = { B: 1, K: 1024, M: 1024 ** 2, G: GB, T: 1024 ** 4 };

/** `top -stats pid,mem` lines → pid → bytes ("42G+", "745M", "512K-"). Header and odd lines skipped. */
export function parseTopMem(text: string): Map<number, number> {
  const out = new Map<number, number>();
  for (const line of text.split('\n')) {
    const m = /^\s*(\d+)\*?\s+([\d.]+)([BKMGT])[+-]?\s*$/.exec(line);
    if (m) out.set(Number(m[1]), Number(m[2]) * (UNIT[m[3] as string] as number));
  }
  return out;
}

/** The biggest processes by footprint, from `top` (empty if it can't be read: then the guard does nothing). */
export async function readFootprints(): Promise<Map<number, number>> {
  try {
    const { stdout } = await run('top', ['-l', '1', '-o', 'mem', '-n', '20', '-stats', 'pid,mem'], {
      encoding: 'utf8',
      timeout: 10_000,
    });
    return parseTopMem(stdout);
  } catch {
    return new Map();
  }
}

/** A Playwright-installed browser (its helpers live in the ms-playwright cache). */
const isAutomationBrowser = (p: Proc) => p.command.includes('/ms-playwright/');

export type Runaway = { pid: number; bytes: number; command: string };

/** Which processes over `cap` are ours to stop — pure, over one read of each table. */
export function pickRunaways(
  footprints: ReadonlyMap<number, number>,
  procs: readonly Proc[],
  key: string,
  self: number,
  cap: number,
): Runaway[] {
  const ours = new Set(ownedBy(key, procs, self).map((p) => p.pid));
  for (const p of procs) if (isAutomationBrowser(p) && p.pid !== self) ours.add(p.pid);
  const byPid = new Map(procs.map((p) => [p.pid, p]));
  return [...footprints]
    .filter(([pid, bytes]) => bytes > cap && ours.has(pid))
    .map(([pid, bytes]) => ({ pid, bytes, command: byPid.get(pid)?.command.split(' ')[0] ?? '' }));
}

export const gb = (bytes: number) => `${(bytes / GB).toFixed(1)} GB`;

export function createMemoryGuard(deps: {
  key: string;
  self?: number;
  cap?: number;
  footprints?: () => Promise<Map<number, number>>;
  io?: ProcIO;
  onStop?: (r: Runaway, cap: number) => void;
}) {
  const self = deps.self ?? process.pid;
  const cap = deps.cap ?? defaultCap();
  const footprints = deps.footprints ?? readFootprints;
  const io: ProcIO = deps.io ?? { procs: () => readProcs(true), kill: signal };
  let timer: NodeJS.Timeout | null = null;
  let busy = false;

  /** One look: stop (KILL — a runaway has no time for a grace) every process of ours over the cap. */
  async function check(): Promise<Runaway[]> {
    const big = await footprints();
    if (![...big.values()].some((b) => b > cap)) return [];
    const hit = pickRunaways(big, io.procs(), deps.key, self, cap);
    for (const r of hit) {
      io.kill(r.pid, 'SIGKILL');
      deps.onStop?.(r, cap);
    }
    return hit;
  }

  return {
    cap,
    check,
    start(intervalMs = GUARD_INTERVAL_MS) {
      timer ??= setInterval(() => {
        if (busy) return;
        busy = true;
        check()
          .catch((e) => console.error(`[memory-guard] ${(e as Error).message}`))
          .finally(() => {
            busy = false;
          });
      }, intervalMs);
      timer.unref();
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
