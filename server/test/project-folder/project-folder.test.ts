/* A project folder gone from disk comes back from its saved git origin; folders can be renamed. */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { MIGRATIONS } from '../../src/db/migrations.ts';
import { createProjectFolders } from '../../src/project-folder/project-folder.ts';
import { stubGh } from '../github/stub-gh.ts';
import { tempDir, testApp } from '../helpers.ts';

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, stdio: 'pipe' });

/** A studio with project 'kite' in folder 'kite', whose origin (a local bare repo) holds one commit. */
function setup() {
  const t = tempDir('ais-gh-');
  const gh = stubGh(t.dir);
  const h = testApp({ seed: true, gitEnv: gh.gitEnv });
  const remote = gh.remote('kite');
  execFileSync('git', ['init', '-q', '--bare', remote]);
  const work = join(t.dir, 'work');
  mkdirSync(work);
  git(work, 'init', '-q', '-b', 'main');
  writeFileSync(join(work, 'README.md'), 'kite\n');
  git(work, 'add', '.');
  git(work, 'commit', '-q', '-m', 'first');
  git(work, 'push', '-q', remote, 'main');
  execFileSync('git', ['symbolic-ref', 'HEAD', 'refs/heads/main'], { cwd: remote });

  h.store.projects.create({ name: 'Kite', folder: 'kite' }, 'kite');
  const dir = join(h.config.sandbox, 'kite');
  const linkOrigin = (folder: string) =>
    h.db
      .prepare(
        "INSERT INTO github_repos (folder, url, visibility, created_at, updated_at) VALUES (?, 'https://github.com/stub-owner/kite', 'private', '', '')",
      )
      .run(folder);
  const folders = () =>
    createProjectFolders({ db: h.db, store: h.store, sandbox: h.config.sandbox, gitEnv: gh.gitEnv });
  return {
    h,
    dir,
    linkOrigin,
    folders,
    close: async () => {
      await h.close();
      t.cleanup();
    },
  };
}

let close: (() => Promise<void>) | null = null;
afterEach(async () => {
  await close?.();
  close = null;
});

describe('restore a missing project folder', () => {
  it('flags the folder missing and clones it back from its origin', async () => {
    const s = setup();
    close = s.close;
    s.linkOrigin('kite');
    expect((await s.h.call('GET', '/projects/kite')).body.folderMissing).toBe(true);

    const r = await s.h.call('POST', '/projects/kite/folder/restore');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ projectId: 'kite', folder: 'kite', url: 'https://github.com/stub-owner/kite' });
    expect(readFileSync(join(s.dir, 'README.md'), 'utf8')).toBe('kite\n');
    expect((await s.h.call('GET', '/projects/kite')).body.folderMissing).toBe(false);
  });

  it('refuses a folder that is already on disk, or one with no saved origin', async () => {
    const s = setup();
    close = s.close;
    expect((await s.h.call('POST', '/projects/kite/folder/restore')).status).toBe(409); // no origin
    s.linkOrigin('kite');
    mkdirSync(s.dir, { recursive: true });
    expect((await s.h.call('POST', '/projects/kite/folder/restore')).status).toBe(409); // on disk
  });

  it('at boot, restores every missing folder that has an origin and skips the rest', async () => {
    const s = setup();
    close = s.close;
    s.linkOrigin('kite');
    s.h.store.projects.create({ name: 'Orphan', folder: 'orphan' }, 'orphan'); // missing, no origin
    const done = await s.folders().restoreAllMissing();
    expect(done.map((d) => d.projectId)).toEqual(['kite']);
    expect(existsSync(join(s.dir, 'README.md'))).toBe(true);
  });
});

describe('rename a project folder', () => {
  it('moves the folder and points the project and its GitHub record at the new name', async () => {
    const s = setup();
    close = s.close;
    s.linkOrigin('kite');
    await s.h.call('POST', '/projects/kite/folder/restore');

    const r = await s.h.call('POST', '/projects/kite/folder/rename', { folder: 'kite-two' });
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ folder: 'kite-two', folderMissing: false });
    expect(r.body.github.url).toBe('https://github.com/stub-owner/kite');
    expect(existsSync(s.dir)).toBe(false);
    expect(existsSync(join(s.h.config.sandbox, 'kite-two', 'README.md'))).toBe(true);
  });

  it('renames a missing folder in the records only, so restore clones it under the new name', async () => {
    const s = setup();
    close = s.close;
    s.linkOrigin('kite');
    expect((await s.h.call('POST', '/projects/kite/folder/rename', { folder: 'magic' })).status).toBe(200);
    expect((await s.h.call('POST', '/projects/kite/folder/restore')).body.folder).toBe('magic');
    expect(existsSync(join(s.h.config.sandbox, 'magic', 'README.md'))).toBe(true);
  });

  it('refuses a target that already exists and leaves everything as it was', async () => {
    const s = setup();
    close = s.close;
    s.linkOrigin('kite');
    await s.h.call('POST', '/projects/kite/folder/restore');
    mkdirSync(join(s.h.config.sandbox, 'taken'));
    expect((await s.h.call('POST', '/projects/kite/folder/rename', { folder: 'taken' })).status).toBe(409);
    expect(s.h.store.projects.require('kite').folder).toBe('kite');
    expect(existsSync(join(s.dir, 'README.md'))).toBe(true);
  });

  it('rejects a folder outside the sandbox', async () => {
    const s = setup();
    close = s.close;
    expect((await s.h.call('POST', '/projects/kite/folder/rename', { folder: '../out' })).status).toBe(422);
  });
});

describe('migration 59', () => {
  it("moves Magic Cut's folder supercut → magic-cut, with its GitHub record", async () => {
    const h = testApp({ seed: true });
    h.store.projects.create({ name: 'MagicCut', folder: 'supercut' }, 'supercut');
    h.db
      .prepare(
        "INSERT INTO github_repos (folder, url, visibility, created_at, updated_at) VALUES ('supercut', 'https://github.com/x/supercut', 'public', '', '')",
      )
      .run();
    h.db.exec(MIGRATIONS[58] as string);
    expect(h.store.projects.require('supercut')).toMatchObject({
      folder: 'magic-cut',
      github: { url: 'https://github.com/x/supercut' },
    });
    h.db.exec(MIGRATIONS[58] as string); // running again changes nothing
    expect(h.store.projects.require('supercut').folder).toBe('magic-cut');
    await h.close();
  });
});
