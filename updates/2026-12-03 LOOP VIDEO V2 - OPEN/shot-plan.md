# Loop Video v2 — shot plan

**The one thing a viewer must leave with:** *I asked once, a whole team built it, checked it, and it's done.*
**End line (the page headline):** *Ask once. A whole team ships it.*

**Length:** 28 s, 7 shots, seamless loop · **Cuts:** 3.5–4.5 s (4 s on average) · **Sound:** none, made to be watched muted

---

## Why 28 seconds and 4-second cuts

1. **It plays muted.** Feed videos autoplay without sound, and so does the page hero, so the words on screen carry the
   whole story. There's no voiceover. Each shot gets one short line.
2. **The hook is in the first second.** No logo, no title card, no fade from black. Frame 1 already shows
   *Just say what you want.*, and the ask starts typing at 0.3 s. Someone flicking past sees the promise before they leave.
3. **The cuts are slower than a feed, on purpose.** Native short-form edits cut every 1.5–2.5 s. That works for faces
   but not for product UI, where the eye has to *find* the thing that changes. Apple's product films hold UI for about
   3–5 s. We hold 3.5–4.5 s: about 1.5 s to read a line of five words or fewer, and about 2 s to watch the one change happen. That's
   the calmer feel the user asked for. Every shot has a job, so it never drags.
4. **The total stays under 30 s.** That fits Reels, Shorts, TikTok, X and LinkedIn autoplay without a trim, and it's short
   enough to watch twice in a hero. Seven ideas at about 4 s each is 28 s, and every second is accounted for below.
5. **It's built to replay.** The last shot dissolves into the first, so the second time round reads as "next ask",
   and a looping hero never shows a seam.

**Reading rule for every line:** on screen for at least 1 s + 0.3 s per word. All seven lines meet this with room to spare.

---

## The shot list

Three acts, following the brief's story order: **ask → the team does it → done (and the wink).**

| # | Time | Length | Shot (what we see) | The one value it proves | On-screen line |
|---|---|---|---|---|---|
| 1 | 0.0–4.0 | 4.0 s | **The ask.** Tight on Pixel's chat. *Build the order form* types at real speed, is sent, and Pixel replies *On it…* | No prompts and no tickets. You talk the way you would to a person. | **Just say what you want.** |
| 2 | 4.0–8.0 | 4.0 s | **The plan.** The Quest Board. The Order form quest opens into its tasks, and each one gets an owner's face and name. | You don't have to project-manage. The plan writes itself, with a name on every part. | **Every part gets an owner.** |
| 3 | 8.0–12.0 | 4.0 s | **The team.** Mid-wide on both desk clusters. Front Counter huddles, Back Office starts, and one robot walks to the whiteboard. | A whole team works at once, not one bot you babysit. | **A whole team builds it.** |
| 4 | 12.0–16.5 | 4.5 s | **The catch.** One Order form card, big. Bea sends it back (amber ↩ *sent back 1×*), the fix lands, and her face turns to ✓ with *Signed by Bea*. | You get finished work, not a draft. Mistakes get caught before you see them. | **They check their own work.** |
| 5 | 16.5–20.0 | 3.5 s | **The quiet.** The pager alone: *All quiet · Nobody needs you*. Nothing moves except the softly blurred office behind it. | Your attention stays free. It only calls when it truly needs you. | **Your time stays yours.** |
| 6 | 20.0–24.5 | 4.5 s | **The payoff.** Tight on the whiteboard ring: 67% → **100%**, both cards tick ✓, the finisher hops, and the *✓ Order form shipped* toast appears. | It actually finishes, and it shows you when it's done. | **Done. Shipped.** |
| 7 | 24.5–28.0 | 3.5 s | **The wink.** One continuous pull-back from the 100% ring to the whole office. The work is done and one robot is still asleep on the couch. The last 0.6 s dissolves into shot 1. | The delight: a living studio that runs without you watching. | **Ask once. A whole team ships it.** |

### Notes per shot, for Shutter
1. **Ask.** The line is up from frame 1. The typing starts at 0.3 s and the message is sent by about 2.2 s. Hold on Pixel's reply until the
   cut. Crop tight enough that the ask reads at 390 px wide. Source: `feature-1-say-it` take (real speed, no speed-up).
2. **Plan.** Cut in just as the quest opens, so the motion carries across the cut. The tasks appear one by one, and the last
   one lands by 7.0 s, leaving 1 s to take in the full board. Time-lapse the wait before it at 2x at most.
3. **Team.** This is the only mid-wide shot before the end. Both clusters are in frame, the couch is not (save the sleeper for shot 7).
   Pick the 4 s with the most purposeful movement: a huddle plus one walk. No idle stretch.
4. **Catch.** It needs 4.5 s because it has two states. ↩ appears by 1.0 s and holds for at least 1.2 s so it reads. ✓ and
   *Signed by Bea* land by 3.5 s. Time-lapse the build between them as much as needed. **Re-record at 30 fps**: the current
   clip is 5–7 fps and the badges snap. The one send-back comes from the fake reviewer's *"send it back once"* gate reason,
   as in `media/core-features/README.md`. No faking in post.
5. **Quiet.** This is the film's breath, and the only still shot. Use only the *All quiet* state (the "Recipe Box needs you"
   moment is cut, see below). A slow push-in, no other motion. Re-record at 30 fps.
6. **Payoff.** Open 0.5 s **before** the ring moves, so the viewer sees 67% first. The sweep, the ticks and the hop fall
   within 0.5–2.5 s, the toast by 3.0 s, then hold. This is the money shot, so give it the full 4.5 s.
7. **Wink.** It's the same take as 6, and the pull-back runs about 1.5 s with ease-out. The end line fades in as the pull-back settles. The
   dissolve into shot 1 starts at 27.4 s. The ring reset (100% → 67%) hides under the dissolve, which is fine because it reads as the next ask.

---

## The look (same in every shot)

- **Frame:** the real UI sits in a rounded window floating on studio purple, about 78% of frame width, with the window
  style from `hero-mock.html` (14 px radius at 1440 px, hairline border, soft deep shadow, warm faint glow). The background is
  the hero's radial gradient `#2a2346 → #14121f`. The window never touches the frame edge.
- **The line:** centred under the window, one line only, white, the system font (SF Pro Display), semibold, about 4.5% of
  frame height. Five words or fewer (shot 7's headline is the one exception). It fades in 300 ms after the cut and fades out 250 ms before the next one.
  No kinetic type, no word-by-word reveals, no emoji. The only colour accent is the hero's yellow→orange gradient on
  *A whole team ships it.* in shot 7.
- **Motion:** each shot gets a slow 3–4% push-in with ease-in-out. Straight cuts land on the action. The only exceptions are the 6 → 7 pull-back
  and the 0.6 s loop dissolve. No whip pans, no zoom bounces, no shakes, no transitions from a preset pack.
- **Pixels:** everything comes from the running Simulator at 2x, 30 fps. No cursor, no mock UI, no retouched numbers,
  typing at real speed, and waits time-lapsed at most 16x (only between visible states, never through one).

## Versions (one timeline)

| Version | Use | Spec |
|---|---|---|
| Captioned 16:9 | The film: socials, decks, the presentation | 1920×1080 MP4 (H.264, faststart, no audio, ≤ 4 MB) + 3840×2160 master + WebM |
| Clean 16:9 | The page hero (the headline already sits above it) | Same edit, lines off, shot 7 holds on the wide office |
| Captioned 9:16 and 1:1 | Reels / Shorts / TikTok, feeds | Phase 4: window on top, line below, same timings |

---

## What we cut, and why

- **"Your team, built your way" (editing a Brain line, the How we work flow).** It's setup, not the moment. It needs
  explaining, and the loop's job is to show the payoff. It stays as panel 1 on the page.
- **Start → the app opens.** The Simulator has nothing to open, so it would have to be faked. It's parked until we can film a real project.
- **The reports tray +1.** There's no visible badge in the office, and the write-up lands about 10 s after done. It would
  cost 10 s and prove nothing new.
- **The pager lighting up ("Pixel needs you").** It's true, but it says the opposite of the quiet beat in 3.5 s. One idea per shot.
- **The idle lead-in and the dead air after done.** v1 had 2.5 s of idle up front and 3 s of hold. The hook
  now starts at 0.3 s and the hold is folded into the wink.

## Done looks like
A muted viewer who watches it once can say: *"I asked, a team built it, they checked it, and it's done."* Every line
reads at 390 px wide, and nothing on screen is fake.
