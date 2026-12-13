/* Commit files that sit untracked in a project's main folder onto its main branch, for an agent working in its
   own checkout. Safe by construction:
   - only paths inside the project folder, and only files git sees as untracked (never ignored, never tracked);
   - Safe Commits refusals (commit-rules.ts), each with a reason the agent can pass on;
   - the commit is built in a throwaway index from main's tip, so nothing the user (or anyone) has staged rides
     along, and no other checkout is touched; the main folder's index then learns only the committed paths. */
import { lstatSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { conflict, invalid } from '../errors.ts';
import { resolveInSandbox, SandboxError } from '../fs/sandbox.ts';
import { identityEnv } from '../setter/git.ts';
import { cacheFolderOf, refusalOf } from './commit-rules.ts';
import { git, reason, tryGit } from './run-git.ts';
import { mainBranch } from './worktrees.ts';

export type Refusal = { path: string; why: string };
export type UntrackedPlan = { files: string[]; refused: Refusal[] };
export type UntrackedCommit = UntrackedPlan & { commit: string; branch: string };

/* paths as written, never as globs */
const LITERAL = { GIT_LITERAL_PATHSPECS: '1' };
const CHUNK = 500;
const NOT_UNTRACKED = 'not an untracked file (already committed, ignored by .gitignore, or missing)';

const chunks = <T>(xs: readonly T[]) =>
  Array.from({ length: Math.ceil(xs.length / CHUNK) }, (_, i) => xs.slice(i * CHUNK, (i + 1) * CHUNK));

/** `p` as a path relative to the repo, or a refusal when it lies outside it. '' = the whole folder. */
function relativeInRepo(repo: string, p: string): string | Refusal {
  try {
    return relative(realpathSync(repo), resolveInSandbox(repo, p));
  } catch (e) {
    if (e instanceof SandboxError) return { path: p, why: `outside the project folder (${e.message})` };
    throw e;
  }
}

async function untrackedUnder(repo: string, rels: readonly string[]): Promise<string[]> {
  const found: string[] = [];
  for (const part of chunks(rels.map((r) => r || '.'))) {
    const out = await git(repo, ['ls-files', '--others', '--exclude-standard', '-z', '--', ...part], LITERAL);
    found.push(...out.split('\0').filter(Boolean));
  }
  return [...new Set(found)].sort();
}

const covers = (rel: string, file: string) => rel === '' || file === rel || file.startsWith(`${rel}/`);

/** Why `file` (untracked, relative to repo) can't be committed, or null when it can. */
function refusalFor(repo: string, file: string): string | null {
  /* git lists a nested repository as its folder, with a trailing slash */
  if (file.endsWith('/')) return 'a separate git repository inside the project (commit it in its own folder)';
  return refusalOf(file, lstatSync(join(repo, file)).size);
}

/** One refusal per cache folder, not one per file inside it. */
function collapse(refused: Refusal[]): Refusal[] {
  const seen = new Set<string>();
  return refused.flatMap((r) => {
    const key = cacheFolderOf(r.path) ?? r.path;
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ path: key === r.path ? r.path : `${key}/`, why: r.why }];
  });
}

/** What committing `paths` (relative to the project folder; files or folders) would add, and what it refuses. */
export async function planUntracked(repo: string, paths: readonly string[]): Promise<UntrackedPlan> {
  const refused: Refusal[] = [];
  const rels: string[] = [];
  for (const p of paths.length ? paths : ['.']) {
    const r = relativeInRepo(repo, p);
    if (typeof r === 'string') rels.push(r);
    else refused.push(r);
  }
  const candidates = rels.length ? await untrackedUnder(repo, rels) : [];
  for (const r of rels)
    if (!candidates.some((f) => covers(r, f))) refused.push({ path: r || '.', why: NOT_UNTRACKED });
  const files: string[] = [];
  for (const f of candidates) {
    const why = refusalFor(repo, f);
    if (why) refused.push({ path: f.replace(/\/$/, ''), why });
    else files.push(f);
  }
  return { files, refused: collapse(refused) };
}

/** The tree of `tip` (null = no commit yet) plus `files` from the work tree, built in a throwaway index. */
async function treeWith(repo: string, tip: string | null, files: readonly string[]): Promise<string> {
  const dir = mkdtempSync(join(tmpdir(), 'studio-index-'));
  const env = { ...LITERAL, GIT_INDEX_FILE: join(dir, 'index') };
  try {
    await git(repo, tip ? ['read-tree', tip] : ['read-tree', '--empty'], env);
    for (const part of chunks(files)) await git(repo, ['update-index', '--add', '--', ...part], env);
    return await git(repo, ['write-tree'], env);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function requireMainCheckedOut(repo: string, branch: string): Promise<void> {
  const at = await tryGit(repo, ['symbolic-ref', '-q', '--short', 'HEAD']);
  if (at !== branch)
    throw conflict(
      `The project folder has ${at ? `branch ${at}` : 'a detached HEAD'} checked out, not ${branch}: its untracked files can only be committed onto ${branch} while ${branch} is checked out there`,
      { branch, checkedOut: at },
    );
}

/** Commit the untracked `paths` (see planUntracked) onto main. Throws when nothing is left to commit. */
export async function commitUntracked(
  repo: string,
  paths: readonly string[],
  message: string,
): Promise<UntrackedCommit> {
  const branch = await mainBranch(repo);
  await requireMainCheckedOut(repo, branch);
  const plan = await planUntracked(repo, paths);
  if (!plan.files.length)
    throw invalid('Nothing to commit: none of these paths is an untracked file the studio may commit', plan);
  const tip = await tryGit(repo, ['rev-parse', '--verify', '-q', `refs/heads/${branch}`]);
  const tree = await treeWith(repo, tip, plan.files);
  const env = identityEnv(repo);
  const commit = await git(repo, ['commit-tree', tree, ...(tip ? ['-p', tip] : []), '-m', message], env);
  try {
    await git(repo, ['update-ref', '-m', 'studio: commit untracked', `refs/heads/${branch}`, commit, tip ?? '']);
  } catch (e) {
    throw conflict(`${branch} moved while committing; nothing was committed, try again (${reason(e)})`);
  }
  /* the folder's index now matches the new tip for exactly these paths: they show as committed, not deleted */
  for (const part of chunks(plan.files)) await git(repo, ['reset', '-q', '--', ...part], LITERAL);
  return { ...plan, commit, branch };
}
