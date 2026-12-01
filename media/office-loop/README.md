# Office loop — 22 s seamless loop: ask, a team builds it, done

Real footage of the Studio Simulator (fake backend, no AI), Lemonade Stand office, 1920x1080 at 2x.

| File | What |
|---|---|
| `office-loop_1080p.mp4` | H.264, 1920x1080, 30 fps, 22 s — the main asset, loops seamlessly |
| `office-loop_4k.mp4` | H.264, 3840x2160 master (retina capture) |
| `office-loop_preview.webm` | VP9, 960x540, light preview |

What happens in one loop (times approximate):

| Time | Beat |
|---|---|
| 0–2.5 s | Fresh chat with Pixel, whiteboard ring at 67%, one robot asleep on the couch |
| 2.5–4 s | The user types "Build the order form"; Pixel replies "On it — it's on the whiteboard and the team is briefed." |
| 4–18 s | Both teams work: Front Counter huddles and builds, Back Office reviews and writes it up; robots walk to the whiteboard and to Pixel |
| ~19 s | Order form ships: ring fills 67% → 100%, both cards tick ✓, the finisher hops, "✓ Order form shipped" toast, Pixel says "The goal is done." |
| 19–22 s | The done moment holds, then a 0.6 s crossfade back to the start |

## Remake it

```
npm --prefix media/office-loop/capture install
AI_STUDIO_FAKE_PACE_MS=950 PORT=3568 npm --prefix app run sim      # fresh sim; keep running
node media/office-loop/capture/record.mjs                          # ~90 s; raw frames -> raw/frames (gitignored)
XFADE_FRAMES=18 node media/office-loop/capture/cut.mjs             # whole take -> the three files above
node media/office-loop/capture/sheet.mjs media/office-loop/office-loop_1080p.mp4 media/office-loop/raw/sheet.png 45 0 4x4
node media/office-loop/capture/sheet.mjs media/office-loop/raw/office-loop_2x_check.mp4 media/office-loop/raw/seam.png 4 640 4x3
```

- `record.mjs`: 60 s warm-up (the seed's own beats play out: Price board ships, so the ring sits at 67%), then ONE take recorded
  via a CDP screencast with no cursor: new chat, ask, wait for "The goal is done.", hold 3 s. A feature ships only once, so
  restart the sim before each new take. Env: `WARM_MS`, `LEAD_MS`, `HOLD_MS`, `MAX_MS`, `DPR`, `ASK`.
- `cut.mjs`: resamples the take to a constant 30 fps, crossfades its end into the real frames recorded just before its start and
  encodes. It also writes `raw/office-loop_2x_check.mp4` (the loop played twice) for checking the seam. Env: `FPS`, `XFADE_FRAMES`.
- The ask must name an unshipped feature in the sim seed ("Order form") so the fake director links it and the ring moves.
