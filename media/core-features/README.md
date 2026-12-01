# Core-feature shots

Five close-up clips for the main page's core-feature row. Each one is recorded from the running Studio Simulator
(the real app UI, no mock screens) and cropped to the one moment that matters.
Pitches and shot lists: `updates/2026-12-01 PRESENTATION - OPEN/core-features.md`.

| File | Size | Length | What it shows |
|---|---|---|---|
| `feature-5-your-team.{mp4,webm}` + `_poster.png` | 1600×1000 | 8.1 s | Panel 1. Mo (Front Counter's captain, the order-form builder) on the agent page: robot, name and the Brain field. *"Always check the form on a phone."* is typed into Brain at real speed, then a cut to the office's **How we work**: Mo → ✓ Bea, with the list line **Bea signs off Mo (quality): Bea checks every screen on a phone.** The poster is the panel with the new Brain line. |
| `feature-1-say-it.{mp4,webm}` + `_poster.png` | 1600×980 | 9.4 s | The Quest Board beside Pixel's chat. *"Build the order form"* is typed and sent, Pixel replies *"On it — it's on the whiteboard and the team is briefed."*, and the Order form quest opens into tasks, and parts, each with an owner's face and name. |
| `feature-2-team.{mp4,webm}` + `_poster.png` | 1400×956 | 12.4 s | The Order form card on the Quest Board. Bea, the reviewer, sends the build back (amber **sent back 1×** and the ↩ face), the fix lands, and her face turns to ✓. The card reaches 100% with **Signed by Bea**. |
| `feature-3-pager.{mp4,webm}` + `_poster.png` | 1200×520 | 8.0 s | The pager alone: **All quiet · Nobody needs you**, then the LED lights and it reads **1 OFFICE · Recipe Box · Pixel needs you**. A tap opens that office, and the pager goes back to All quiet. The poster is the All quiet frame. |
| `feature-4-alive.{mp4,webm}` + `_poster.png` | 1320×826 | 12.1 s | The office at work: robots walk to desks and read, someone naps on the couch, and the whiteboard ring goes 67% → **100%**. |

The MP4s are H.264 (yuv420p, faststart, no audio) and each is under 1.2 MB. The WebMs are VP9. Use the poster as `poster=` on the video tag.

## Honest notes (where the shots differ from the shot list)

- **Lengths.** The clips run 8–12 s instead of 6–8 s. Typing plays at real speed. Waits are time-lapsed: 1.5× after the ask (1), 4–16× while the build and review run (2), 3× during the long hold on the lit pager (3) and 3× while the team works (4). The clips are not seamless loops: they end on the finished state.
- **Sharpness.** Clips 2 and 3 are captured as device-pixel screenshots (2× and 3×), at about 5–7 fps, so status changes snap instead of animating. Clips 1 and 4 come from the 1× screencast at 30 fps and are delivered at native size (no upscaling).
- **Pager (3).** The real pager has no answer buttons. It shows which office needs you, and tapping it opens that office, where the question waits in chat. The shot shows that, not a tap-to-answer. The copy line *"answers you can tap"* should be reworded to match.
- **Start (4).** The clip stops at 100%. Pressing Start in the simulator shows *"Nobody has recorded how to start this app yet"*, because the sim's sample projects have no `run:` line, so there is no real "Opened" reveal to film. The report-tray +1 and the robot hop don't happen in this take either.
- **Your team (5).** The sim's seed has no review gates, so `rec.mjs` sets the Mo → Bea quality gate through the
  app's own collaboration API (`PUT /api/projects/lemonade/collaboration`) just before the take. It is captured as
  2× screenshots of two framings (robot + panel, then the How we work card) at about 10 fps, so the typing steps
  a few letters per frame. *Show as a list* is opened off camera, during the cut. The *Saved ✓* in the panel's
  corner is the app's real auto-save, and the line is saved only to the sim's throwaway database.
- **Team (2).** The sim's fake reviewer sends a gate back once when the gate's reason says *"send it back once"* (see `server/src/crew/fake-brain.ts`). That is the only scripted part. The badges, the counts and *Signed by Bea* are the app's own UI.

## How to redo them

```
npm --prefix media/core-features/capture install
npm --prefix app run sim                        # serves http://127.0.0.1:3568/ ; restart it before every scene
SCENE=say   node media/core-features/capture/rec.mjs
SCENE=team  DPR=2 CLIP=360,240,880,660 node media/core-features/capture/rec.mjs
SCENE=pager DPR=3 CLIP=0,800,340,280   node media/core-features/capture/rec.mjs
SCENE=alive node media/core-features/capture/rec.mjs
SCENE=yours node media/core-features/capture/rec.mjs   # 1280x800 @2x; sets its own clip rects
node media/core-features/capture/cut.mjs        # or ONLY=team ...
```

`rec.mjs` writes raw frames and named marks to `raw/<scene>/` (gitignored), plus a `last.png` to check. Each scene
changes the sim for good (a goal ships once), so restart the sim between scenes. `say`, `team` and `alive` warm up
for about 70 s first, so the demo's own scripted steps are finished. `cut.mjs` holds the crops, the speed of each
segment and the poster moments.
