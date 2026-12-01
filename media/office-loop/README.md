# Office loop — 32 s seamless loop of the busy office

Real footage of the Studio Simulator (fake backend, no AI), Lemonade Stand office, 1920x1080 at 2x.

| File | What |
|---|---|
| `office-loop_1080p.mp4` | H.264, 1920x1080, 30 fps, 32 s — the main asset, loops seamlessly |
| `office-loop_4k.mp4` | H.264, 3840x2160 master (retina capture) |
| `office-loop_preview.webm` | VP9, 960x540, light preview |

What happens in one loop: the user opens a new chat and types "Add a lemon emoji to the price board" to
Pixel. Pixel's thinking bubble (…) shows up, Pixel replies "On it". The Front Counter team huddles at the captain's desk (speech
bubbles), splits the work, types at their desks and walks over to the whiteboard. The captain walks to Pixel and back, and Pixel
reports "The goal is done." Three agents sleep on the couch (Z's) the whole time, and everyone settles back to idle, which is
where the loop starts again. The last 0.4 s crossfade into the real frames from just before the start, so looping
animations (Z's, thinking dots) don't jump.

## Remake it

```
npm --prefix media/office-loop/capture install
AI_STUDIO_FAKE_PACE_MS=950 PORT=3568 npm --prefix app run sim      # keep running
node media/office-loop/capture/record.mjs                          # ~3 min; raw frames -> raw/frames (gitignored)
node media/office-loop/capture/cut.mjs                             # cuts cycle 1 -> the three files above
node media/office-loop/capture/sheet.mjs media/office-loop/raw/office-loop_2x_check.mp4 media/office-loop/raw/seam.png 2 946 4x4
```

- `record.mjs`: 60 s warm-up (the seed's own beats play out) plus a warm-up cycle, then 3 identical 32 s chat cycles recorded via a
  CDP screencast with no cursor. Env: `WARM_MS`, `CYCLES`, `CYCLE_MS`, `DPR`, `ASK`.
- `cut.mjs`: resamples one cycle to a constant 30 fps, crossfades the seam and encodes. It also writes `raw/office-loop_2x_check.mp4`
  (the loop played twice) for checking the seam. Env: `CYCLE`, `FPS`, `XFADE_FRAMES`.
- At pace 950 the activity ends about 2 s before the next cycle starts. If you change the pace, check with `sheet.mjs` that
  each cycle ends idle.
