/* The recording the embeddable prototype plays back (written by scripts/embed/record.mjs, read by replay.ts).
   Shared by Node (record.mjs imports this .ts directly) and the browser bundle: erasable TypeScript only.
   Times are ms: base track from the recorder's start, a scene's track from the moment it was triggered. */

/** One GET answer, as the demo backend gave it. */
export type Answer = { t: number; status: number; body: string };
/** One live event on a stream (`id` null for streams without ids, like the credits forecast). */
export type Ev = { t: number; id: number | null; type: string; data: string };
/** A write's answer (POST/PUT/PATCH/DELETE). */
export type WriteAnswer = { status: number; body: string };

export type Track = {
  gets: Record<string, Answer[]>;
  streams: Record<string, Ev[]>;
  writes: Record<string, WriteAnswer>;
};

/** What a visitor's write sets off: its own answer, then the track it recorded. */
export type Scene = Track & {
  method: string;
  path: string;
  /** The text the walk typed (swapped for what the visitor typed). */
  text: string | null;
  status: number;
  body: string;
  /** Wall clock (epoch ms) when it was triggered: its timestamps are shifted to the visitor's clock. */
  wall: number;
};

export type Recording = {
  version: 1;
  /** Base-track time the app first asked for anything (the visitor's clock starts here). */
  start: number;
  /** Wall clock (epoch ms) at base time 0. */
  wall: number;
  base: Track;
  scenes: Scene[];
};

export const emptyTrack = (): Track => ({ gets: {}, streams: {}, writes: {} });

/** "/projects/x?b=2&a=1&after=9" → "/projects/x?a=1&b=2": a stable key, without the stream resume id
    and without the /api prefix the app's client adds. */
export function pathKey(url: string): string {
  const u = new URL(url, 'http://x');
  let path = u.pathname;
  if (path === '/api' || path.startsWith('/api/')) path = path.slice(4) || '/';
  const q = [...u.searchParams.entries()].filter(([k]) => k !== 'after').sort(([a], [b]) => (a < b ? -1 : 1));
  return q.length ? `${path}?${new URLSearchParams(q).toString()}` : path;
}

/** The resume id a stream URL asks for (?after=), 0 when none. */
export function afterOf(url: string): number {
  const n = Number(new URL(url, 'http://x').searchParams.get('after'));
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

export const writeKey = (method: string, path: string): string => `${method.toUpperCase()} ${pathKey(path)}`;

export type Frame = { id: string | null; event: string; data: string };

/** Incremental SSE parser: feed text chunks, get whole frames (comments and `retry:` dropped). */
export function sseParser(): (chunk: string) => Frame[] {
  let buf = '';
  return (chunk) => {
    buf += chunk.replace(/\r\n?/g, '\n');
    const out: Frame[] = [];
    let cut = buf.indexOf('\n\n');
    while (cut >= 0) {
      const block = buf.slice(0, cut);
      buf = buf.slice(cut + 2);
      cut = buf.indexOf('\n\n');
      let id: string | null = null;
      let event = 'message';
      const data: string[] = [];
      for (const line of block.split('\n')) {
        if (!line || line.startsWith(':')) continue;
        const i = line.indexOf(':');
        const field = i < 0 ? line : line.slice(0, i);
        const value = i < 0 ? '' : line.slice(i + 1).replace(/^ /, '');
        if (field === 'id') id = value;
        else if (field === 'event') event = value;
        else if (field === 'data') data.push(value);
      }
      if (data.length) out.push({ id, event, data: data.join('\n') });
    }
    return out;
  };
}

/** Append an answer unless it repeats the last one (keeps the recording small). */
export function pushAnswer(list: Answer[], a: Answer): boolean {
  const last = list[list.length - 1];
  if (last && last.status === a.status && last.body === a.body) return false;
  list.push(a);
  return true;
}
