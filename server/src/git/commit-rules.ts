/* Safe Commits: what the studio refuses to commit for an agent, and why — in words the agent can pass on.
   Pure: a path (relative to the repo) and its size in, a reason or null out. */

/** GitHub refuses files over 100 MB; past that a push would fail for everyone. */
export const MAX_FILE_BYTES = 100 * 1024 * 1024;

/** Folders an install or a tool run recreates: dependencies, virtualenvs and caches. */
export const CACHE_FOLDERS = new Set([
  'node_modules',
  '.venv',
  'venv',
  '__pycache__',
  '.pytest_cache',
  '.mypy_cache',
  '.ruff_cache',
  '.tox',
  '.cache',
  '.parcel-cache',
  '.turbo',
  '.gradle',
]);

/** The cache folder `path` sits in (its own path, e.g. `app/node_modules`), or null. */
export function cacheFolderOf(path: string): string | null {
  const parts = path.split('/');
  const at = parts.findIndex((p) => CACHE_FOLDERS.has(p));
  return at < 0 ? null : parts.slice(0, at + 1).join('/');
}

/** Why `path` (a file, `bytes` long) may not be committed, or null when it may. Matches NEVER_COMMIT. */
export function refusalOf(path: string, bytes: number): string | null {
  const name = path.split('/').pop() ?? path;
  if (path === '.git' || path.startsWith('.git/')) return "git's own folder";
  const cache = cacheFolderOf(path);
  if (cache) return 'a cache or dependency folder (recreated by an install, never committed)';
  if (name === '.env' || name.startsWith('.env.')) return 'a secrets file (.env files are never committed)';
  if (name === '.DS_Store') return 'a macOS system file';
  if (bytes > MAX_FILE_BYTES)
    return `${Math.round(bytes / (1024 * 1024))} MB, over the 100 MB limit (GitHub refuses files that big)`;
  return null;
}
