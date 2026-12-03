# Loop Video v2 — update v1

Status: **OPEN** · Opened 2026-12-03 · Lead: Steve (plan) · Shutter (capture and edit)

## Goal

Make the office loop (`media/office-loop/`) feel like an Apple product film: calmer, a little slower, and cut
for people who scroll with the sound off. Every shot proves **one** thing the user gets, and says it in one short line.
It has the same story as the rest of the presentation (`../2026-12-01 PRESENTATION - OPEN/story-brief.md`):
*you direct, a team builds, you see it happen.* The headline is the same too: **Ask once. A whole team ships it.**

**Why v1 isn't enough:** today's 22 s loop is one wide take with no cuts. The UI is small, the chat can't be read,
and the review step, the "plan with owners" and the quiet pager don't appear at all. It works as ambience but not as a story.
A viewer gets "busy office" out of it, not "I asked once and a team shipped it."

## Roadmap (phased)

### Phase 1 — Shot plan ✅
- Choose the total length and the length of each cut on purpose, for today's short-form viewers, and write down why.
- Write a shot list where each shot has one user value, one on-screen line (5 words max), its source, framing and motion.
- Cut every shot that doesn't earn its place, and write down what was cut and why.
- **Done when:** `shot-plan.md` is committed and Shutter can cut from it without asking a question.

### Phase 2 — Capture (Shutter)
- Re-record the shots the plan needs at **30 fps, 2x** from the Simulator. Most come from the same take as the
  office loop: "Build the order form", the ring at 67% → 100%, one sleeper.
- Re-record the review (↩ → ✓) and the pager at 30 fps. The current feature clips run at 5–7 fps and snap, which is below the bar for this film.
- **Done when:** every shot in the plan has clean source footage with no cursor, no personal data and no fake UI.

### Phase 3 — Edit the 16:9 master (Shutter)
- Cut to the timings in the plan: floating window on studio purple, one line of type under it, a slow push-in, and a seamless loop.
- Render two versions from one timeline: **captioned** (the film) and **clean** (the hero background, because the page
  headline already sits above it).
- **Done when:** 1080p MP4, 4K master and WebM preview exist for both versions. A muted viewer who sees it once can say
  "I asked, a team built it, they checked it, it's done." Contact sheets and a seam check are attached.

### Phase 4 — Vertical 9:16 and square 1:1 (Shutter)
- Reframe the same edit for Reels/Shorts/TikTok (9:16) and for feeds (1:1): window on top, line below, same timings.
- **Done when:** both read on a 390 px phone screen with every line legible and nothing important cropped.

### Phase 5 — Review and land (Steve)
- Watch every version full screen, muted, at 1440, 1280 and 390 px. Check type, spelling, the seam and file sizes.
- Swap the hero video and the `media/office-loop/README.md` table to the new cut.
- **Done when:** Steve signs it off and the main page plays the new loop.

## Status
- 2026-12-03: Phase 1 done. `shot-plan.md` is written: 7 shots, 28 s, cuts of 3.5–5 s, one line per shot, and four
  shots cut. Next: Shutter, Phase 2.
- 2026-12-03: Phases 2 and 3 done (Shutter). Three fresh takes (say at 3x, board and office at 2x, no cursor) are cut by
  `media/office-loop/capture/edit.mjs` into the 28 s / 7-shot timeline. Clean: `office-loop_{1080p,4k}.mp4` + `_preview.webm`
  (the hero mock uses these). Captioned film: `office-loop-film_*`. v1 is kept in `media/office-loop/v1/`.
  Deviations (see the README): the source runs at 12–14 fps (the camera moves are at 30); there's no couch sleeper; the ring
  snaps to 100% and the shipped toast falls between shots 6 and 7. Next: Phase 4 (9:16 and 1:1), then Steve's review.
