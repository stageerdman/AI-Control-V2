/* Demo mode's throwaway world: a temp config (never the real ~/.ai-studio or ~/dev), a tiny AI
   Control home, and the ticker — scripted things the user didn't type, so the studio is already
   moving when the simulator opens (a goal on the whiteboard, later a research question). */
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import type { Config } from '../config.ts';

const PREFIX = 'ai-studio-sim-';

const alive = (pid: number) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === 'EPERM';
  }
};

/** Wipes what earlier simulators left behind (ones killed before they could clean up). A folder whose
    owner is still running (another simulator, a test) is left alone. */
export function sweepOldSims(base: string = tmpdir()): void {
  let names: string[] = [];
  try {
    names = readdirSync(base);
  } catch {
    return;
  }
  for (const n of names) {
    if (!n.startsWith(PREFIX)) continue;
    const dir = join(base, n);
    let owner = 0;
    try {
      owner = Number(readFileSync(join(dir, 'owner.pid'), 'utf8'));
    } catch {
      /* no owner file: only an old folder counts as left behind (a brand-new one may be mid-setup) */
      try {
        if (Date.now() - statSync(dir).mtimeMs < 60_000) continue;
      } catch {
        continue;
      }
    }
    if (owner && alive(owner)) continue;
    rmSync(dir, { recursive: true, force: true });
  }
}

/** A fresh, empty world each start; cleanup() removes it on close. */
export function demoConfig(port: number, base: string = tmpdir()): { config: Config; cleanup: () => void } {
  const root = realpathSync(mkdtempSync(join(base, PREFIX)));
  writeFileSync(join(root, 'owner.pid'), String(process.pid));
  return {
    config: {
      home: join(root, 'home'),
      sandbox: join(root, 'projects'),
      controlHome: join(root, 'control'),
      dbPath: join(root, 'home', 'studio.db'),
      port,
      host: '127.0.0.1',
    },
    cleanup: () => rmSync(root, { recursive: true, force: true }),
  };
}

/** Two short modules so the Modules screen has something real to show. */
export function writeDemoModules(controlHome: string): void {
  const dir = join(controlHome, 'modules');
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, 'CODING.md'),
    'How code is written.\n\n# Coding\n\n## Keep it minimal\n- Build only what is needed.\n- Tests next to the code.\n',
  );
  writeFileSync(
    join(dir, 'STRUCTURE.md'),
    'How projects are laid out.\n\n# Structure\n\n## Updates\n- One folder per update.\n',
  );
}

export type DemoBeat = { afterMs: number; projectId: string; agentId: string; text: string };

/** What happens by itself: the director gets a building goal, later a research question (→ a report). */
export const DEMO_BEATS: DemoBeat[] = [
  { afterMs: 3_000, projectId: 'lemonade', agentId: 'a-pixel', text: 'Build the price board' },
  {
    afterMs: 45_000,
    projectId: 'lemonade',
    agentId: 'a-pixel',
    text: 'Research what lemonade costs at other stands',
  },
];

/** The beats to play: AI_STUDIO_DEMO_BEATS=N keeps the first N (the prototype recorder plays only the
    first, so nothing is posted in the user's name after the visitor arrives). Unset or invalid: all. */
export function demoBeats(env: string | undefined, beats: DemoBeat[] = DEMO_BEATS): DemoBeat[] {
  if (env === undefined || env.trim() === '') return beats;
  const n = Number(env);
  return Number.isInteger(n) && n >= 0 ? beats.slice(0, n) : beats;
}

/** Plays the beats through the real routes (as if the user had typed them). */
export function demoTicker(app: Pick<FastifyInstance, 'inject'>, beats: DemoBeat[] = DEMO_BEATS) {
  const timers: NodeJS.Timeout[] = [];
  return {
    start: () => {
      for (const b of beats)
        timers.push(
          setTimeout(() => {
            void app
              .inject({
                method: 'POST',
                url: `/projects/${b.projectId}/threads/${b.agentId}/messages`,
                payload: { text: b.text },
              })
              .catch(() => {});
          }, b.afterMs),
        );
    },
    stop: () => {
      for (const t of timers) clearTimeout(t);
      timers.length = 0;
    },
  };
}
