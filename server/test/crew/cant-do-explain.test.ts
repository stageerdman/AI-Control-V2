import { describe, expect, it } from 'vitest';
import { bounceChatLine, bouncePage, cantDoFix } from '../../src/crew/cant-do-explain.ts';

describe('cantDoFix: what would fix a bounce, from the reason given', () => {
  it.each([
    ['The app code is untracked in the main project folder, not in my worktree.', /commit_untracked/],
    ['I need the Stripe API key to test payments.', /credential.*Access settings/],
    [
      '/Users/stage/data is outside the project and I cannot read that folder.',
      /grant the project access to that folder/,
    ],
    ['Something is missing.', /grant the project the folder or credential/],
  ])('access: %s', (reason, fix) => {
    expect(cantDoFix('access', reason)).toMatch(fix);
  });

  it('tool and permission have their own fixes', () => {
    expect(cantDoFix('tool', 'no browser')).toMatch(/give an agent the tool/);
    expect(cantDoFix('permission', 'npm install refused')).toMatch(/allow that command/);
  });
});

describe('the bounce messages name the task, what was missing and the fix', () => {
  const b = {
    task: 'Wire the payments API',
    by: 'Uncle Bob',
    lack: 'access' as const,
    reason: 'The source is untracked in the main folder',
    note: "Uncle Bob can't do it — no access: The source is untracked in the main folder",
  };

  it('chat line for the director', () => {
    expect(bounceChatLine(b)).toBe(
      "“Wire the payments API” is back with me, waiting for a new owner. Uncle Bob can't do it — no access: The source is untracked in the main folder. What would fix it: commit those files onto main with the `commit_untracked` tool (any agent on the project can run it), then hand the task out again.",
    );
  });

  it('page for the user, clipped for the pager', () => {
    const page = bouncePage({ ...b, reason: 'x'.repeat(500) });
    expect(page).toMatch(
      /^“Wire the payments API” came back: Uncle Bob had no access — x+… What would fix it: /,
    );
    expect(page.length).toBeLessThan(450);
  });
});
