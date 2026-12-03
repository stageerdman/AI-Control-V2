# Shipped page: update v1

Status: **OPEN** · Opened 2026-12-03 · Lead: Steve

## Goal
Turn what AI Studio has shipped into one short presentation page in the AI Studio brand: **one
self-contained `.html` file** that opens from disk with no server. It should feel like an Apple
keynote page: a big idea, a few chapters, real product shots, lots of space, and a surprise at the end.

The one message: **Ask once. A whole team ships it.** The shipped list is the proof.

Content, wording and page flow: `content.md` (this folder). That doc is what the page builder works from.

## Roadmap (phased)

### Phase 1: Content and structure ✅
- Go through all 65 features marked Shipped, group them into four chapters, and cut the rest. ✅
- Write the page flow, the headline per chapter and one plain line per feature, in the tone of
  `../2026-12-01 PRESENTATION - OPEN/story-brief.md`. ✅
- **Test:** a read-through against the checks at the end of `content.md`. Every claim is traced to its
  feature in the Features list, there's no banned jargon, and every line is under 20 words. ✅

### Phase 2: Build the page
- One file, `media/shipped/ai-studio-shipped.html`. Brand tokens come from `app/src/design/theme.css`
  (twilight stage `#1a1430 → #2e2156`, cream text `#fff6e9`, sun gradient `#ffc24b → #ff9b3d`, the
  system font stack, radii 12/18/26). The hero layout comes from `../2026-12-01 PRESENTATION - OPEN/hero-mock.html`.
- Product shots reuse `media/core-features/*_poster.png` and the office loop, inlined (base64) or swapped
  for posters so the file stays self-contained. Each clip plays once when it scrolls into view and
  rests on its last frame.
- The finale embeds the clickable Studio Simulator (`media/prototype/snippet.html`).
- **Tests:** a Playwright check opens the file from disk with all network blocked. It must show no console
  errors, no broken images or videos, and every chapter visible, at 1440×900, 1280×800 and 390×844. It
  also checks the file size: the target is under 8 MB, with loops dropped to posters if needed.

### Phase 3: Steve's review and polish
- Steve goes through the whole page at all three sizes. He checks for typos, the type scale, spacing,
  motion and contrast (WCAG AA), and that the page works by keyboard.
- **Test:** the Phase 2 check runs green again on the final file, and Steve signs off in this file's status.

## Status
- 2026-12-03: Phase 1 done. There are four chapters: *your team*, *it runs to done*, *safe by design* and
  *always ready*. Each has 6–7 cards, and together the cards and the finale cover 44 features. The other 21 are fixes,
  answers or the presentation assets themselves, so they're cut from the page and shown as one quiet
  line, "and 21 more". The finale is the live, clickable simulator: *Don't take our word for it.*
- 2026-12-03: Phase 3 done. **Steve approved** `media/presentation/shipped-features.html`.
  - **Widths:** checked at 1440×900, 1280×800 and 390×844. No console errors and no sideways scrolling at any width.
    The simulator mounts on desktop and laptop. Phones get a single line in its place instead.
  - **Shipped check:** every feature behind the 27 cards and the finale is marked Shipped in Features.
    The 44 on the page plus the 21 cut make 65, which matches the count in Features.
  - **Copy and brand:** no typos and no banned words. It uses the twilight, cream and warm palette. Each chapter
    keeps to one accent color. The quietest text (cream at 48%) still passes WCAG AA contrast.
  - **Changes:** none were needed in the page itself. `look.mjs` now also checks the 1280×800 laptop size.
- 2026-12-03: **Superseded by `update v2.md`.** User feedback: the text wasn't impactful, and some images didn't match
  their words. The teardown and new story are in `content-v2.md`.
