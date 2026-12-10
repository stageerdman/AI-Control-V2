/* A project's folder on disk: notice when it's gone, bring it back from the project's saved git origin (the
   `github_repos` row, keyed by folder), and rename it (disk + the project record + its GitHub row, together).
   Clones run with the studio's own permissions; github.com logs in through gh when there is one. */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { promisify } from 'node:util';
import { type Db, tx } from '../db/connection.ts';
import type { Project } from '../db/projects.ts';
import type { Store } from '../db/store.ts';
import { now, row } from '../db/util.ts';
import { AppError, conflict, invalid } from '../errors.ts';
import { resolveInSandbox, SandboxError, toSandboxRelative } from '../fs/sandbox.ts';
import { reason } from '../git/run-git.ts';
import { GH_HELPER_KEY, ghHelper } from '../github/credential.ts';

const execFileP = promisify(execFile);
const CLONE_TIMEOUT_MS = 10 * 60_000;

export type FolderState = 'ok' | 'missing' | 'none';
export type Restored = { projectId: string; folder: string; url: string };

type Log = { info(o: object, msg: string): void; warn(o: object, msg: string): void };

export function createProjectFolders(deps: {
  db: Db;
  store: Store;
  sandbox: string;
  /** Extra env for git (tests point github.com at a local bare repo). */
  gitEnv?: Record<string, string>;
  ghBin?: string | null;
  log?: Log;
}) {
  const { db, store, sandbox } = deps;
  const dirOf = (folder: string) => {
    try {
      return resolveInSandbox(sandbox, folder);
    } catch (e) {
      if (e instanceof SandboxError) throw invalid(e.message, { folder });
      throw e;
    }
  };
  const originOf = (folder: string) =>
    row<{ url: string }>(db.prepare('SELECT url FROM github_repos WHERE folder = ?').get(folder))?.url ?? null;

  function state(p: Project): FolderState {
    if (!p.folder) return 'none';
    return existsSync(dirOf(p.folder)) ? 'ok' : 'missing';
  }

  async function clone(url: string, dir: string) {
    mkdirSync(dirname(dir), { recursive: true });
    const helper = deps.ghBin ? ['-c', `${GH_HELPER_KEY}=${ghHelper(deps.ghBin)}`] : [];
    await execFileP('git', [...helper, 'clone', '--quiet', `${url}.git`, basename(dir)], {
      cwd: dirname(dir),
      timeout: CLONE_TIMEOUT_MS,
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0', ...deps.gitEnv },
    });
  }

  /** Re-download a missing folder from the project's saved origin, into the same place it lived. */
  async function restore(projectId: string): Promise<Restored> {
    const p = store.projects.require(projectId);
    if (!p.folder) throw conflict(`Project '${p.name}' has no folder yet — set it up first`);
    const dir = dirOf(p.folder);
    if (existsSync(dir)) throw conflict(`Project folder '${p.folder}' is already on disk`);
    const url = originOf(p.folder);
    if (!url) throw conflict(`Project '${p.name}' has no saved git origin to restore '${p.folder}' from`);
    try {
      await clone(url, dir);
    } catch (e) {
      throw new AppError('agent_error', `Couldn’t download ${url} into '${p.folder}': ${reason(e)}`, {
        projectId,
        url,
      });
    }
    deps.log?.info({ projectId, folder: p.folder, url }, 'project folder restored from origin');
    return { projectId, folder: p.folder, url };
  }

  /** Every project whose folder is gone but has a saved origin, one at a time. A failure is logged, never thrown. */
  async function restoreAllMissing(): Promise<Restored[]> {
    const done: Restored[] = [];
    for (const p of store.projects.list()) {
      if (!p.folder || state(p) !== 'missing' || !originOf(p.folder)) continue;
      try {
        done.push(await restore(p.id));
      } catch (e) {
        deps.log?.warn({ projectId: p.id, folder: p.folder, err: (e as Error).message }, 'restore failed');
      }
    }
    return done;
  }

  /** Move the folder (when it's on disk) and point the project and its GitHub row at the new name. */
  function rename(projectId: string, to: string): Project {
    const p = store.projects.require(projectId);
    if (!p.folder) throw conflict(`Project '${p.name}' has no folder yet — set it up first`);
    const from = p.folder;
    const target = toSandboxRelative(sandbox, dirOf(to));
    if (!target) throw invalid('A project folder cannot be the sandbox root itself', { folder: to });
    if (target === from) return p;
    const oldDir = dirOf(from);
    const newDir = dirOf(target);
    const moving = existsSync(oldDir);
    if (moving && existsSync(newDir)) throw conflict(`Folder '${target}' already exists`, { folder: target });
    if (originOf(target)) throw conflict(`Folder '${target}' already has a GitHub record`, { folder: target });
    tx(db, () => {
      store.projects.update(projectId, { folder: target }); // checks no other project owns it
      db.prepare('UPDATE github_repos SET folder = ?, updated_at = ? WHERE folder = ?').run(target, now(), from);
      if (moving) {
        mkdirSync(dirname(newDir), { recursive: true });
        renameSync(oldDir, newDir); // last: a throw here rolls the records back
      }
    });
    deps.log?.info({ projectId, from, to: target, moved: moving }, 'project folder renamed');
    return store.projects.require(projectId); // read after the move, so folderMissing is current
  }

  return { state, restore, restoreAllMissing, rename };
}
export type ProjectFolders = ReturnType<typeof createProjectFolders>;
