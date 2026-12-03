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
| 0–4 s | Chat close-up (say): "Build the order form" typed, sent; Pixel: "On it — it's on the whiteboard and the team is briefed." | Just say what you want. |
| 4–8 s | Quest Board (board): the order form splits into parts, each with a robot owner | Every part gets an owner. |
| 8–12 s | Office (office): whiteboard and both desk clusters, robots walk and huddle | A whole team builds it. |
| 12–16.5 s | Order form card (board): "sent back 1×", Bea reviews again, 100% + "Signed by Bea" | They check their own work. |
| 16.5–20 s | Pager (office), office blurred behind it: "All quiet · Nobody needs you" | Your time stays yours. |
| 20–24.5 s | Whiteboard (office): ring 67% → 100%, both cards tick ✓ | Done. Shipped. |
| 24.5–28 s | Pull back to the whole app; Pixel's chat says the goal is done. 0.6 s dissolve back into shot 1 | Ask once. *A whole team ships it.* |

Each shot has a slow 3.5% push-in (the pager shot pushes 12% towards the pager). Captions: SF Pro semibold, white,
fade in 0.3 s after each cut and out 0.25 s before the next one, so each line stays fully up for 2.8–3.8 s.

**Where it differs from the plan (the real app, not edited around):**
- The screencast delivers 12–14 fps at 2x (DPR 1.5 only reached 23 fps and looked soft), so each source frame is held for
  2–3 output frames. Camera moves (push-ins, pull-back, dissolve) are rendered at a true 30 fps.
- Nobody sleeps on the couch in these takes, so there's no sleeper in the wide shot.
- The ring snaps 67% → 100% (no sweep), and the "Order form shipped" toast plays between the tight shot 6 and the wide shot 7,
  so it isn't in the film. "Done" reads from the 100% ring, the two ticks and Pixel's chat lines in the wide shot.
- The close-ups (shots 5 and 6) are about 3x enlarged, so they're a little softer in the 4K master. They're sharp at 1080p.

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
