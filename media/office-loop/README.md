# Office loop v2 — 28 s, 7 shots: ask once, a whole team ships it

Real footage of the Studio Simulator (fake backend, no AI), Lemonade Stand office, recorded at 2x (chat at 3x) and
cut to Steve's shot plan (`updates/2026-12-03 LOOP VIDEO V2 - OPEN/shot-plan.md`). One timeline, two versions:

| File | What |
|---|---|
| `office-loop_1080p.mp4` | **Clean** (no text, full-bleed): H.264 1920x1080, 30 fps, 28 s, loops seamlessly. The hero background (the page headline sits above it). |
| `office-loop_4k.mp4` | Clean, 3840x2160 master |
| `office-loop_preview.webm` | Clean, VP9 960x540 light preview |
| `office-loop-film_1080p.mp4` | **Captioned film**: the app in a rounded window on studio purple, one line under each shot. H.264 1920x1080, 30 fps, 28 s, loops |
| `office-loop-film_4k.mp4` | Captioned, 3840x2160 master |
| `office-loop-film_preview.webm` | Captioned, VP9 960x540 |
| `v1/` | The previous 22 s single-take loop (1080p, 4K, webm), kept for comparison |

## The cut

| Time | Shot (source take) | Line |
|---|---|---|
| 0–4 s | Chat panel only (say, recorded at 1200x380 DPR 5): "Build the order form" typed in the composer, sent, one slow pan up to the ask + Pixel's reply "On it — it's on the whiteboard and the team is briefed." | Just say what you want. |
| 4–8 s | Quest Board (board): the order form splits into parts, each with a robot owner | Every part gets an owner. |
| 8–12 s | Office (office): whiteboard and both desk clusters, robots walk and huddle | A whole team builds it. |
| 12–16.5 s | Order form card (board, DPR 3): tight on the Build row while "Mo sent back 1×" reads (12.5–14 s), eases out to the whole card (ribbon to "Signed by Bea") by 14.9 s, 100% + ✓ + "Signed by Bea" land at ~15.35 s. The real card pixels sit sharp over a blur of the same board frame | They check their own work. |
| 16.5–20 s | Pager close-up (office): the real pager centred at ~50% of the frame width, sharp, over a soft blur of the same frame's desk clusters with the robots working; slow 6% push-in | Your time stays yours. |
| 20–24.5 s | Whiteboard (office), tight on the ring and the two cards: ring 67% → 100%, both cards tick ✓ | Done. Shipped. |
| 24.5–28 s | Pull back to the whole app; Pixel's chat says the goal is done. 0.6 s dissolve back into shot 1 | Ask once. *A whole team ships it.* |

Each shot has a slow 3.5% push-in (shot 1: 2%, pager 6%, shot 4 none: its camera move is the tight-to-card ease).
Shots 4 and 5 are close-up composites made only of real pixels from the same source frame (sharp crop over its own blur). Captions: SF Pro semibold, white,
fade in 0.3 s after each cut and out 0.25 s before the next one, so each line stays fully up for 2.8–3.8 s.

**Where it differs from the plan (the real app, not edited around):**
- The screencast delivers ~21 fps for the office take (DPR 2) and ~8 fps for the board take (DPR 3, recorded sharper so the
  shot 4 close-up stays readable on a phone), so source frames are held for 2–4 output frames. Camera moves (push-ins, pull-back, dissolve) are rendered at a true 30 fps.
- Nobody sleeps on the couch in these takes, so there's no sleeper in the wide shot.
- The ring snaps 67% → 100% (no sweep), and the "Order form shipped" toast plays between the tight shot 6 and the wide shot 7,
  so it isn't in the film. "Done" reads from the 100% ring, the two ticks and Pixel's chat lines in the wide shot.
- The close-ups are enlarged from the screen recording (the pager about 2x at 1080p, shot 6 about 2.3x), so they're a
  little softer than the wide shots, most of all in the 4K master.

## Remake it

```
npm --prefix media/office-loop/capture install
node media/office-loop/capture/takes.mjs                           # 3 takes (say, board, office), each on a fresh sim -> raw/<take> (gitignored)
node media/office-loop/capture/edit.mjs                            # ~3 min: both 4K masters, 1080p (<= 4 MB), webm, raw/*_2x_check.mp4
TEST=1 SCALE=0.25 STEP=3 node media/office-loop/capture/edit.mjs   # 10 s low-res draft -> raw/*_test.mp4
node media/office-loop/capture/sheet.mjs media/office-loop/office-loop-film_1080p.mp4 media/office-loop/raw/film-sheet.png 30 15 4x7
```

- `take.mjs` records one take through a CDP screencast with no cursor and writes `frames.json` (`frames`, `marks` with
  the sim timestamps of type / sent / reply / sentBack / signed / done, `dpr`, `viewport`). `TAKE=say|board|office`.
- `edit.mjs` holds the whole edit: per shot the take, its crop (CSS px), and time keyframes `[shot-local s, source s]`
  (piecewise linear, so a shot can play in real time, then speed up the wait). It composites in headless Chromium on a
  canvas and pipes JPEG frames into ffmpeg. Env: `SCALE`, `FROM`, `TO`, `STEP`, `TEST`.
- The ask must name an unshipped feature in the sim seed ("Order form") so the fake director links it and the ring moves.
- v1 tools (`record.mjs` one long take, `cut.mjs` resample + crossfade) are still here for the old single-take loop.
