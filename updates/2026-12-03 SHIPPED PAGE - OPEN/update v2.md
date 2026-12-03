# Shipped page: update v2 (the rework)

Status: **OPEN** · Opened 2026-12-03 · Lead: Steve · Replaces the v1 page, which shipped but didn't land.

## Why v2
User feedback on `media/presentation/shipped-features.html`: **the text isn't impactful, and the images
sometimes don't match the words.** They're right. The teardown is in `content-v2.md` § 0. In short: the v1 page is a
feature list dressed up as a keynote. It has 27 cards, four chapter headlines that compete with each other, and two
pictures that show something other than what their headline says.

## Goal
One self-contained `.html` page that makes someone say *"I want that"* within about 60 seconds. It has three acts, one
idea each, and every picture proves its headline. A field of warm motes drifts up behind the whole page, just like in the app.
**Kept:** the AI Studio brand (twilight, cream, sun, the robots), one file that opens from disk, and the live
simulator. **Not involved:** Merlin.

The one line stays: **Ask once. A whole team ships it.**

Words, page flow and the shot list: `content-v2.md` (this folder). It replaces `content.md`, which is kept for history.

## Roadmap (phased)

### Phase 1: Teardown, story and shot list (Steve) ✅
- A critical pass on the v1 page: what's weak in the words, which pictures don't match, and what to cut. ✅
- A new arc: hero → the shift → three acts → the proof (65) → your turn (live sim) → close on the team. ✅
- Fewer, bolder lines, each under 8 words, with one support line under 18 words. ✅
- An exact shot list for every section: the source, the frame, the state on screen, what it must show and what it
  must *not* show. It also says which shots already exist and which need a new capture. ✅
- A spec for the rising-mote background, taken from the app's own `.sky-motes`. ✅
- **Test:** the checks at the end of `content-v2.md`. Every headline traces to a Shipped feature, every shot
  matches its words, there are no banned words, and no line is over its limit. ✅

### Phase 2: Shots (capture owner)
- Make the shots marked **NEW** in the shot list from the running Studio Simulator, using the real UI and demo data.
  Shots marked **REUSE** are checked against their spec and recut if they miss it.
- Every still is shot at 2× device pixels and saved as WebP. Every clip is a short WebM/MP4 that ends on its
  payoff frame and has a poster taken from that frame.
- **Test:** a contact sheet (`media/presentation/shots/contact.png`) puts each shot next to its section's headline.
  Steve signs off on every pair: does the picture prove the words?

### Phase 3: Build the page
- Rebuild `media/presentation/src/shipped-features.src.html` to the new flow, and add the motes layer
  (CSS only, behind the content, paused when the user asks for reduced motion).
- `build.mjs` inlines everything into `shipped-features.html`. The budget is under 8 MB.
- **Tests:** `build.test.mjs` and `look.mjs`. They open the page from disk with the network blocked at 1440×900,
  1280×800 and 390×844, and check for no console errors, no broken media, no sideways scroll, every section visible
  and the motes layer present with `pointer-events: none`.

### Phase 4: Steve's review and polish
- Steve watches the whole page at all three sizes, the way a first-time visitor would: the words, the type scale,
  how each picture matches its words, the motion, contrast (WCAG AA) and keyboard use.
- **Test:** Phase 3 runs green on the final file, and Steve signs off in this file's status.

## Status
- 2026-12-03: Phase 1 done. `content-v2.md` has the teardown, the new story (7 sections, down from 8; 9 proof lines,
  down from 27 cards) and an exact shot list. Two shots need a new capture: the running app for Act 3 and a sharper
  2× office for the hero. The motes spec reuses the app's `drift` animation.
