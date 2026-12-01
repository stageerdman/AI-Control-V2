# Core features: four panels for the main page

These four panels sit under the hero (*Ask once. A whole team ships it.*). Each one is a single row on the
website: words on one side and one feature-focused shot on the other, alternating left and right.
They follow the story order from `story-brief.md`: **the ask → the team → the quiet → the payoff.**

| # | Headline | The wow moment |
|---|---|---|
| 1 | **Just say it.** | One sentence becomes a plan with owners before you finish your coffee. |
| 2 | **A team that checks its own work.** | A reviewer sends it back before you ever see it. |
| 3 | **It calls you only when it matters.** | The pager reads *All quiet · Nobody needs you.* |
| 4 | **Watch it come alive. Then press Start.** | The ring hits 100%, a robot hops, and the thing it built opens. |

**Cut on purpose:** *Your cast, your rules, your keys* (Tinker, principles, the Key Cabinet). It's a real
strength, but it's about control, not outcome, and a fifth panel would dilute the story. It belongs on a later
"For people who like to tinker" page.

---

## 1 · Just say it.

**One-liner:** Type what you want in plain words. Seconds later it's a plan, with a name on every part.

**Copy:** No prompts to engineer and no tickets to write. Tell the director what you want, the way you'd
tell a friend. It turns your sentence into a goal on the whiteboard, splits it into tasks and hands
each one to the right person on the team. You said it once, and that's the last time you have to.

**Wow moment:** The chat line *"Build the order form"* turns into three task cards on the whiteboard, each with a face on it.

### Shot list for Shutter
- **Source:** the Studio Simulator (`npm --prefix app run sim`) on the demo seed, the same office and the same
  ask as the 22 s hero loop, so the page feels like one continuous story.
- **Format:** a 6 s muted loop (MP4 + WebM) and a poster still (PNG). 16:10, captured at 2x, delivered at
  1600×1000. File names: `feature-1-say-it.{mp4,webm,png}`.
- **Frame:** crop tight to **Pixel's chat panel and the whiteboard** (if they sit apart in the app, use a
  clean split frame with both, keeping the real UI). No sidebar, no desks,
  no pager, no window chrome. This is a feature shot, not a screenshot of the app.
- **Beats:**
  1. 0.0–1.5 s: the chat input with the cursor blinking. *"Build the order form"* types in, then is sent.
  2. 1.5–2.5 s: Pixel's reply appears ("On it", or the sim's real line, unedited).
  3. 2.5–5.0 s: the goal card lands on the whiteboard, then its tasks appear one by one, each showing an owner's face.
  4. 5.0–6.0 s: hold on the filled board, then crossfade to frame 1.
- **Poster still:** the moment at about 4.5 s, with the sent message on the left and the tasks with faces on the right.
- **Must read at 720 px wide:** the ask text and the task titles. If they don't, crop tighter, not smaller.

---

## 2 · A team that checks its own work.

**One-liner:** One builds, another reviews, and it only lands when it's right.

**Copy:** Behind every task is a small team. Captains split the work, specialists build side by side in their
own copies of your project, and a reviewer signs off or sends it back with notes. When it's good, it's
merged into your real git project on your Mac. You get finished work, not a draft to babysit.

**Wow moment:** The amber **↩ sent back** badge, followed by a fix and a green **✓ signed**. The catch happens without you.

### Shot list for Shutter
- **Source:** the Simulator, the order-form goal, with one task running through review. If the demo script has
  no send-back step yet, ask Pixel for a sim script that does one round of *sent back → fixed → signed*.
  Don't fake it in post.
- **Format:** a 6–8 s muted loop + poster. 16:10, 2x, 1600×1000. `feature-2-team.{mp4,webm,png}`.
- **Frame:** **one task card, big**, centred and scaled up so the sign-off faces (16 px in the app) read
  clearly. Behind it, softly out of focus, two desks with robots working, so it says "team" without explaining.
- **Beats:**
  1. 0–2 s: the task card shows a pending reviewer (hollow grey ring).
  2. 2–3.5 s: the ring turns **amber with ↩** (sent back). Hold long enough to see it.
  3. 3.5–5 s: the builder robot in the background goes back to work.
  4. 5–6.5 s: the ring becomes **full colour with ✓**, then the card moves to done or merged.
  5. 6.5–8 s: hold, then loop.
- **Poster still:** the card at the **✓ signed** moment, with a small inset or the previous state showing ↩ if it
  can be done cleanly. Otherwise use ✓ alone.
- **Don't:** show terminal text, diffs or branch names. The badges carry the story.

---

## 3 · It calls you only when it matters.

**One-liner:** One pager for every project. Most of the time it says: *Nobody needs you.*

**Copy:** You don't have to watch over anything. When the team really needs you, the pager lights up with a
plain question and answers you can tap. Otherwise it stays quiet, and nothing gets stuck in silence, because
a stalled task says so on its own. Go make dinner. The studio will call you.

**Wow moment:** The calm of *All quiet · Nobody needs you*, then one ask with two tap-to-answer buttons, answered in one tap.

### Shot list for Shutter
- **Source:** the Simulator with an agent question that has options (the sim's `ask` with `options`).
- **Format:** a 6 s muted loop + poster. **Square 1:1**, 2x, 1200×1200, because the pager is a small, compact
  object and a wide crop would be mostly empty. `feature-3-pager.{mp4,webm,png}`.
- **Frame:** **the pager alone**, scaled up, on the studio's dark purple with the office softly blurred behind it.
- **Beats:**
  1. 0–2 s: the pager reads **All quiet · Nobody needs you.** Nothing moves except the blurred office. This
     stillness is the point.
  2. 2–3 s: it lights up with one ask, a short question with two option buttons.
  3. 3–4.5 s: one option is tapped (a soft press, no cursor arrow), and the ask clears.
  4. 4.5–6 s: back to **All quiet**, then loop.
- **Poster still:** **All quiet · Nobody needs you**, which is the line people will remember.

---

## 4 · Watch it come alive. Then press Start.

**One-liner:** No scrolling logs. A living office shows the work, and one button opens what it built.

**Copy:** See who's busy, how far along it is and what just shipped, at a glance. The ring on the whiteboard
fills, a report lands in the tray, and someone always naps on the couch. When it's done, press **Start** and
the app or site opens, built and running on your Mac, from your Claude subscription. No API key needed.

**Wow moment:** The ring fills to **100%**, the finishing robot hops, the tray badge ticks up, and then **Start → Opened**
with the finished order form on screen.

### Shot list for Shutter
- **Source:** the Simulator for the office part, and the real order-form page the demo builds for the reveal.
  If the demo doesn't produce a page to open, use a simple, honest placeholder built in the sim project,
  not a design comp.
- **Format:** an 8 s muted loop + poster. 16:10, 2x, 1600×1000. `feature-4-alive.{mp4,webm,png}`.
- **Frame:** the **whiteboard ring and the Start button** in the foreground, with the office (desks, couch and sleeper)
  filling the back. This is the only panel where the wider office is allowed, because it's the delight.
- **Beats:**
  1. 0–2 s: the ring at 67%, robots working, the sleeper on the couch.
  2. 2–3.5 s: the ring sweeps to **100%**, a ✓ lands, and the robot hops.
  3. 3.5–4.5 s: a report slides into the tray and the badge goes **+1**.
  4. 4.5–5.5 s: **Start** is pressed and the label reads *Starting…* then *Opened*.
  5. 5.5–8 s: a browser window with the order form scales up from the button and holds. Fade back to frame 1.
- **Poster still:** the 100% ring with the robot mid-hop and the Start button visible.
- **The surprise:** keep the sleeper in frame and in focus. That's the wink the page ends on.

---

## Rules for all four shots
- **Real product only.** Every pixel comes from the running Simulator. Don't use mock UI, retouched numbers or
  sped-up typing beyond 2x.
- **One idea per shot.** If a second thing moves, cut it or blur it.
- **Same look as the hero:** studio purple, rounded window frame, same corner radius and same soft shadow as `hero-mock.html`.
- **Muted, looping and seamless.** Each clip opens on its poster frame, so nothing jumps while it loads.
- **Size:** each MP4 under 2 MB, with a WebM next to it. Add `poster=` to each video tag.
- **Check:** each shot at 1440, 1280 and 390 px wide. On a phone, the shot stacks under its words and the key text still reads.

## Where it lives
The four shots are in `media/core-features/`: `feature-1-say-it`, `feature-2-team`, `feature-3-pager` and
`feature-4-alive`, each as `.mp4`, `.webm` and `_poster.png`. They were all recorded from the Simulator.
`media/core-features/README.md` lists what each one shows, how to redo it and where it differs from the shot
list above. The main differences:
- The real pager has no answer buttons; tapping it opens the office that needs you. Panel 3's copy
  ("answers you can tap") should say that instead.
- Panel 4 ends at the 100% ring, because Start in the sim has no app to open.
- The clips are 8–12 s, with waits time-lapsed.

## How the row reads on the page
Headline (large, bold), one-liner (medium, the wow line), then the copy (regular, three sentences max),
next to the shot. Panels 1 and 3 have the shot on the right; panels 2 and 4 have it on the left.
After panel 4, the page ends on the Start button's line: **"Press Start. It runs."**
