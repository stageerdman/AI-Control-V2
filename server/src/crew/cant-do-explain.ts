/* Explaining a `cant_do` bounce in plain words (pure): which task came back, what was out of reach, and what would
   fix it. The director reads it in its chat and the user on the pager, so a bounce is never silent. */
import type { Lack } from './handover.ts';

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const sentence = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);

/* Access problems by their cause, first match wins: the reason the builder gave names what was out of reach. */
const ACCESS_FIXES: { when: RegExp; fix: string }[] = [
  {
    when: /untracked|uncommitted|not committed|isn'?t committed|main (project )?folder|not in (my|the) (worktree|checkout)/i,
    fix: 'commit those files onto main with the `commit_untracked` tool (any agent on the project can run it), then hand the task out again',
  },
  {
    when: /credential|api key|token|password|secret|login|sign.?in/i,
    fix: 'add the missing credential to the project’s Access settings, then hand the task out again',
  },
  {
    when: /folder|directory|path|file|outside|read.?only|write/i,
    fix: 'grant the project access to that folder (with write access if it must change it) in its Access settings, then hand the task out again',
  },
];

const FIXES: Record<Lack, string> = {
  access:
    'grant the project the folder or credential it names in its Access settings, then hand the task out again',
  tool: 'give an agent the tool it names, or hand the task to someone who already has it',
  permission: 'allow that command for this project, or hand the task to someone who may run it',
};

/** What would fix a bounce, in plain words. */
export function cantDoFix(lack: Lack, reason: string): string {
  if (lack === 'access') return ACCESS_FIXES.find((f) => f.when.test(reason))?.fix ?? FIXES.access;
  return FIXES[lack];
}

export type Bounce = { task: string; by: string; lack: Lack; reason: string; note: string };

/** The director's chat line: the whiteboard note plus the fix. */
export const bounceChatLine = (b: Bounce): string =>
  `“${b.task}” is back with me, waiting for a new owner. ${sentence(b.note)} What would fix it: ${cantDoFix(b.lack, b.reason)}.`;

/** The user's page: short enough for the pager, still says task, what was missing and the fix. */
export const bouncePage = (b: Bounce): string =>
  `“${clip(b.task, 80)}” came back: ${b.by} had no ${b.lack} — ${sentence(clip(b.reason, 200))} What would fix it: ${cantDoFix(b.lack, b.reason)}.`;
