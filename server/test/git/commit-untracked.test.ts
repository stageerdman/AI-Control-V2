import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cacheFolderOf, MAX_FILE_BYTES, refusalOf } from '../../src/git/commit-rules.ts';
import { commitUntracked, planUntracked } from '../../src/git/commit-untracked.ts';
import { commitUntrackedTool } from '../../src/git/commit-untracked-tool.ts';
import { tempDir } from '../helpers.ts';

const git = (cwd: string, ...args: string[]) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const write = (root: string, rel: string, text = 'x\n') => {
  mkdirSync(join(root, rel, '..'), { recursive: true });
  writeFileSync(join(root, rel), text);
};

describe('Safe Commits rules', () => {
  it('refuses caches, secrets, git internals and files over 100 MB, with a reason', () => {
    expect(refusalOf('app/node_modules/x/index.js', 1)).toMatch(/cache or dependency/);
    expect(refusalOf('.venv/bin/python', 1)).toMatch(/cache or dependency/);
    expect(refusalOf('src/__pycache__/a.pyc', 1)).toMatch(/cache/);
    expect(refusalOf('api/.env.local', 1)).toMatch(/secrets/);
    expect(refusalOf('data/big.csv', MAX_FILE_BYTES + 1)).toMatch(/over the 100 MB limit/);
    expect(refusalOf('data/ok.csv', MAX_FILE_BYTES)).toBeNull();
    expect(refusalOf('src/environment.ts', 1)).toBeNull();
    expect(cacheFolderOf('app/node_modules/x/y.js')).toBe('app/node_modules');
  });
});

describe('commit untracked files from the main folder', () => {
  let t: ReturnType<typeof tempDir>;
  let repo: string;
  beforeEach(() => {
    t = tempDir();
    repo = join(t.dir, 'proj');
    mkdirSync(repo);
    git(repo, 'init', '-q', '-b', 'main');
    git(repo, 'config', 'user.name', 't');
    git(repo, 'config', 'user.email', 't@t');
    write(repo, 'README.md', 'one\n');
    write(repo, '.gitignore', 'dist/\n');
    git(repo, 'add', '.');
    git(repo, 'commit', '-q', '-m', 'init');
  });
  afterEach(() => t.cleanup());

  it('lists what is committable and what is refused, collapsing a cache folder to one line', async () => {
    write(repo, 'src/app.py');
    write(repo, 'node_modules/a/index.js');
    write(repo, 'node_modules/b/index.js');
    write(repo, '.env', 'SECRET=1\n');
    write(repo, 'dist/bundle.js'); // ignored: not offered at all
    const plan = await planUntracked(repo, []);
    expect(plan.files).toEqual(['src/app.py']);
    expect(plan.refused.map((r) => r.path).sort()).toEqual(['.env', 'node_modules/']);
  });

  it('commits untracked source onto main; the user’s staged change stays staged and out of the commit', async () => {
    write(repo, 'src/app.py', 'print(1)\n');
    write(repo, 'src/__pycache__/app.pyc');
    write(repo, 'README.md', 'two\n');
    git(repo, 'add', 'README.md'); // the user's own work in progress
    const done = await commitUntracked(repo, ['src'], 'Add the app source');
    expect(done.files).toEqual(['src/app.py']);
    expect(done.refused).toEqual([{ path: 'src/__pycache__/', why: expect.stringMatching(/cache/) }]);
    expect(git(repo, 'show', '--name-only', '--format=%s', 'main')).toBe('Add the app source\n\nsrc/app.py');
    expect(git(repo, 'show', 'main:README.md')).toBe('one');
    expect(git(repo, 'status', '--porcelain')).toBe('M  README.md\n?? src/__pycache__/');
  });

  it('an agent in its own checkout gets the files by merging main', async () => {
    const wt = join(t.dir, 'wt');
    git(repo, 'worktree', 'add', '-q', '-b', 'studio/item', wt);
    write(repo, 'lib/core.ts', 'export {}\n');
    const tool = commitUntrackedTool({ repoFor: () => repo });
    const text = await tool.run({ paths: ['lib/core.ts'], message: 'Bring in core' });
    expect(text).toContain('Committed 1 file(s) onto main');
    expect(text).toContain('git merge main');
    git(wt, 'merge', '-q', 'main');
    expect(readFileSync(join(wt, 'lib/core.ts'), 'utf8')).toBe('export {}\n');
  });

  it('refuses paths outside the project folder, tracked files, and commits nothing when nothing is left', async () => {
    write(t.dir, 'outside.txt');
    const plan = await planUntracked(repo, ['../outside.txt', join(t.dir, 'outside.txt'), 'README.md']);
    expect(plan.files).toEqual([]);
    expect(plan.refused.map((r) => r.why)).toEqual([
      expect.stringMatching(/outside the project folder/),
      expect.stringMatching(/outside the project folder/),
      expect.stringMatching(/not an untracked file/),
    ]);
    await expect(commitUntracked(repo, ['README.md'], 'm')).rejects.toThrow(/Nothing to commit/);
    expect(git(repo, 'rev-list', '--count', 'main')).toBe('1');
  });

  it('only while main is checked out in the project folder', async () => {
    git(repo, 'checkout', '-q', '-b', 'other');
    write(repo, 'new.txt');
    await expect(commitUntracked(repo, ['new.txt'], 'm')).rejects.toThrow(/branch other checked out, not main/);
    expect(existsSync(join(repo, 'new.txt'))).toBe(true);
  });
});
