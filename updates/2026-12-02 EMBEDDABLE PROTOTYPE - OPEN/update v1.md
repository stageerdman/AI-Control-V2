# Embeddable Prototype (.html) — update v1

**Goal:** the Studio Simulator (Demo Mode) as ONE self-contained `.html` file: all JS, CSS, fonts, images and
scripted data inlined; no server, no network, no AI. It opens straight from disk, embeds in any webpage (an
`<iframe>` or a copy-paste snippet), scales to its container and never leaks styles into or out of the host.
Output: `media/prototype/`.

**How it works (one line):** the real simulator runs once at build time; a headless browser clicks through it
while a recording proxy writes down every answer the demo backend gives (and every live event, with its
time). The real app is then bundled with a tiny in-page stand-in for the server that plays that recording
back — so the file always matches the current design and the current scripted data.

---

## Roadmap

### Phase 1 — Record the real simulator
1. `app/scripts/embed/record.mjs` starts the demo backend (`server/src/demo/main.ts`), a recording proxy in
   front of it, and the real app (`vite.sim.config.ts`) pointed at the proxy.
2. A Playwright walk opens the main screens (home, office, whiteboard, features, reports, Cast, teams,
   Access) while the scripted beats play (price board goal, research report), then records the writes a
   visitor makes (chat message, answer an ask) as "scenes".
3. Output: `app/embed/recording.json` — timed GET answers, timed live events per stream, scenes.

**Phase 1 tests:** unit tests for the recording's pure parts (SSE chunk parsing, path keys) — the recording
holds the main screens' answers and both beats' events.

### Phase 2 — Play it back in the page
1. `app/embed/replay.ts` — answers the app's `fetch('/api/…')` from the recording by time since open (latest
   answer at or before now, else the first one); a stand-in `EventSource` replays a stream's events up to
   now, then the rest on schedule.
2. Writes play the matching recorded scene from now (its answer, its events, its later GET answers), with the
   recorded text swapped for what the visitor typed; an unknown write gets a quiet empty success.
3. In-memory `localStorage` (never touches the host page's storage; works on `file://` and `srcdoc`).

**Phase 2 tests:** vitest on replay: time lookup, after-id resume, scene playback + text swap, unknown write,
storage isolation; nothing ever reaches the real `fetch`.

### Phase 3 — One file
1. `app/embed/index.html` + `main.ts` (installs replay, then boots the real `src/main.tsx`) and
   `vite.embed.config.ts`.
2. `app/scripts/embed/inline.mjs` folds the built JS/CSS/assets into one `.html`; also writes the
   all-in-one copy-paste snippet (an isolating `iframe srcdoc`).
3. Scaling: the file itself uses the app's own responsive layout for its frame size (CSS zoom would fight
   the app's `max-width: 899px` layout rules); the snippet shows the 1280×800 desktop layout scaled down to
   its column, keeping 16:10.
4. In the snippet's `srcdoc` frame, `#…` links and `history` calls are kept to the frame's own hash
   (`app/embed/srcdoc.ts`); otherwise they would resolve against the host page's address.
5. `npm --prefix app run embed` = record → build → inline → `media/prototype/`.

**Phase 3 tests:** `app/embed/embed.e2e.test.ts` opens the built file from disk in Chromium with ALL network
blocked: it loads with no console errors, home → office → whiteboard → reports → Cast are clickable, a chat
message gets a reply; the same checks inside an iframe and the snippet on a host page whose own styles stay
untouched.

### Phase 4 — README + ship
`media/prototype/README.md` (how to embed, an example host page `example-host.html`), feature notes,
commit, push.

**Phase 4 tests:** full app test suite + the e2e test pass on the committed file.

---

## Status
- [x] Phase 1 · [x] Phase 2 · [x] Phase 3 · [x] Phase 4
- Built file ~1.8 MB; e2e (offline from disk, main screens, chat reply, iframe + snippet on a host page with
  styles kept apart, zero network, zero console errors) and `inline.test.ts` pass; full app + server suites pass.
