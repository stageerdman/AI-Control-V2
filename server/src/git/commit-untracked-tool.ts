/* The `commit_untracked` studio tool: an agent in its own checkout brings untracked files from the project's
   main folder onto main (see commit-untracked.ts), or first looks at what that would do. */
import type { BridgeTool } from '../room/bridge.ts';
import { commitUntracked, planUntracked, type Refusal } from './commit-untracked.ts';

const SHOWN = 50;

const list = (xs: readonly string[]) =>
  [...xs.slice(0, SHOWN).map((x) => `- ${x}`), ...(xs.length > SHOWN ? [`- …and ${xs.length - SHOWN} more`] : [])];
const refusals = (refused: readonly Refusal[]) =>
  refused.length ? ['Refused (left as they are):', ...list(refused.map((r) => `${r.path}: ${r.why}`))] : [];

const defaultMessage = (files: readonly string[]) =>
  `Commit untracked files from the project folder: ${files.slice(0, 5).join(', ')}${files.length > 5 ? ', …' : ''}`;

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : []);

export function commitUntrackedTool({ repoFor }: { repoFor: () => string }): BridgeTool {
  return {
    name: 'commit_untracked',
    description:
      "Commit files that sit untracked in the project's main folder onto its main branch, so they reach every checkout. Only paths inside the project folder; cache and dependency folders, .env files and files over 100 MB are refused, each with the reason. Nothing anyone has staged is included. Leave out `paths` to see what is untracked and what would be refused, without committing.",
    inputSchema: {
      type: 'object',
      properties: {
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Files or folders, relative to the project folder (e.g. "src", "app.py").',
        },
        message: { type: 'string', description: 'The commit message: what these files are and why.' },
      },
    },
    run: async (a) => {
      const repo = repoFor();
      const paths = strings(a.paths);
      if (!paths.length) {
        const plan = await planUntracked(repo, []);
        return [
          plan.files.length ? 'Untracked and committable:' : 'No untracked file can be committed.',
          ...list(plan.files),
          ...refusals(plan.refused),
        ].join('\n');
      }
      const done = await commitUntracked(repo, paths, String(a.message ?? '').trim() || defaultMessage(paths));
      return [
        `Committed ${done.files.length} file(s) onto ${done.branch} as ${done.commit.slice(0, 7)}:`,
        ...list(done.files),
        ...refusals(done.refused),
        `To see them in your checkout, run \`git merge ${done.branch}\` there.`,
      ].join('\n');
    },
  };
}
