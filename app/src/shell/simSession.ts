/* Demo mode only: each simulator start has its own session id (VITE_SIM_SESSION, set by
   vite.sim.config.ts). The first page load of a new session clears what the tab saved last time
   (drafts, seen notes, pager), so every open starts from the seed. Reloads keep this session's state. */
const KEY = 'ai-studio:sim-session';

export function freshSimSession(
  session: string | undefined = import.meta.env.VITE_SIM_SESSION,
  storage: Storage = localStorage,
): void {
  if (!session) return;
  try {
    if (storage.getItem(KEY) === session) return;
    storage.clear();
    storage.setItem(KEY, session);
  } catch {
    /* storage off: nothing to carry over anyway */
  }
}
