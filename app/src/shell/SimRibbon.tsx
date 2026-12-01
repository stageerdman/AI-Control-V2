/* Demo mode only (VITE_SIM=1, set by vite.sim.config.ts): a small "Simulation" pill on every screen,
   so nobody mistakes the simulator for the real studio, with Reset — the demo backend starts over on
   fresh made-up data, then the page reloads onto it. */
import { useState } from 'react';
import { apiBase } from '../api/client';
import { Button } from '../ui';

export const SIM_LINE = 'Simulation — made-up data, no AI';

type Deps = {
  fetch?: typeof fetch;
  reload?: () => void;
  wait?: (ms: number) => Promise<void>;
  /** how many 300 ms tries to give the fresh backend before reloading anyway */
  tries?: number;
};

export function isSim(env: Record<string, unknown> | undefined = import.meta.env): boolean {
  return env?.VITE_SIM === '1';
}

/** Ask the demo backend to start over, wait until a fresh one answers, then reload. */
export async function resetSim({
  fetch: f = fetch,
  reload = () => location.reload(),
  wait = (ms) => new Promise((r) => setTimeout(r, ms)),
  tries = 60,
}: Deps = {}): Promise<void> {
  const base = apiBase();
  await f(`${base}/demo/reset`, { method: 'POST' }).catch(() => {});
  await wait(600); // the old backend lets go of its port first
  for (let i = 0; i < tries; i++) {
    const up = await f(`${base}/projects`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await wait(300);
  }
  reload();
}

export function SimRibbon({ on = isSim(), deps }: { on?: boolean; deps?: Deps }) {
  const [busy, setBusy] = useState(false);
  if (!on) return null;
  return (
    <div className="gate-lost sim-ribbon" role="note" aria-label="Simulation">
      <span className="gate-lost-t">{busy ? 'Starting over…' : SIM_LINE}</span>
      <Button
        small
        disabled={busy}
        onClick={() => {
          setBusy(true);
          void resetSim(deps);
        }}
      >
        Reset
      </Button>
    </div>
  );
}
