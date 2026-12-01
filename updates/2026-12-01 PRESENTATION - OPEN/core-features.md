# Core features: five panels for the main page

These panels sit under the hero (*Ask once. A whole team ships it.*). Each one is a single row on the
website: words on one side and one feature-focused shot on the other, alternating left and right.

**The idea under all of them (from the user):** each specialist is yours to shape, and so is the way the work
flows. You put your effort into designing great agents and a good process *once*, and then you rely on the
process. "Ask once" is the payoff of that investment, not a magic trick.

So the row tells three beats, in this order: **design it once → ask once → rely on it.**

| Page order | Beat | Headline | The wow moment | Shot |
|---|---|---|---|---|
| 1 | Design it once | **Your team, built your way.** | You open one specialist, change how they think, and draw the review step their work must pass. | `feature-5-your-team` |
| 2 | Ask once | **Just say it.** | One sentence becomes a plan with owners before you finish your coffee. | `feature-1-say-it` |
| 3 | Rely on it | **A team that checks its own work.** | The reviewer you set up sends it back before you ever see it. | `feature-2-team` |
| 4 | Rely on it | **It calls you only when it matters.** | The pager reads *All quiet · Nobody needs you.* | `feature-3-pager` |
| 5 | Rely on it | **Watch it come alive.** | The ring hits 100%, a robot hops, and someone is still napping on the couch. | `feature-4-alive` |

**Brought back on purpose:** *Your cast, your rules* was cut in the first draft as "control, not outcome".
That was wrong. The user's own words make it the reason the rest works: the team is reliable *because* you
designed it. The Key Cabinet stays off the main page (it's setup, not story).

**Section line above the row:** *Design the team once. Then just ask.*

---

## 0 · Your team, built your way. *(first on the page)*

**One-liner:** Shape every specialist and the way they work together. Do it once, then trust it.

**Copy:** Every agent is yours to tune: how they think, what tools they can use and which team they sit on.
Draw how the work moves: who builds, who reviews, and what has to pass before it lands. It's the one job
worth doing carefully, because after that the studio follows it every time.

**Wow moment:** One specialist's card opens, a line in their **Brain** changes, and then the **How we work**
flow shows the review step their work must pass.

### Shot list for Shutter
- **Source:** the Simulator, demo seed. The Cast page with one agent's panel open (`AgentPanel`: name, Brain,
  tools, teams), then the office's **How we work** flow (`WorkflowEditor`) for the order-form team.
- **Format:** a 6–8 s muted clip + poster. 16:10, 2x, 1600×1000. `feature-5-your-team.{mp4,webm}` + `_poster.png`.
- **Frame:** tight on the agent's panel, the robot and the Brain text. No sidebar and no window chrome.
- **Beats:**
  1. 0–2 s: the agent panel for the builder, with their robot and the Brain field.
  2. 2–4 s: one short line is typed into Brain at real speed, e.g. *"Always check the form on a phone."*
  3. 4–6.5 s: cut to How we work, with the builder → reviewer step and its gate clearly visible.
  4. 6.5–8 s: hold.
- **Poster still:** the agent panel with the new Brain line visible.
- **Must read at 720 px wide:** the agent's name, the Brain line and the gate label.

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

**One-liner:** One builds, another reviews by your rules, and it only lands when it's right.

**Copy:** Behind every task is the team you designed. Captains split the work, specialists build side by side
in their own copies of your project, and the reviewer you chose signs off or sends it back with notes. When
it's good, it's merged into your real git project on your Mac. You get finished work, not a draft to babysit.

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

**Copy:** You don't have to watch over anything. When the team really needs you, the pager lights up and
tells you who needs you and where. One tap takes you straight to the question. Otherwise it stays quiet, and
nothing gets stuck in silence, because a stalled task says so on its own. Go make dinner. The studio will call you.

**Wow moment:** The calm of *All quiet · Nobody needs you*, then *Pixel needs you*, and one tap opens that office.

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

## 4 · Watch it come alive.

**One-liner:** No scrolling logs. A living office shows the work while it happens.

**Copy:** See who's busy, how far along it is and what just shipped, at a glance. The ring on the whiteboard
fills, reports land in the tray, and someone always naps on the couch. When it's done, press **Start** to open
what was built, running on your Mac, from your Claude subscription. No API key needed.

**Wow moment:** The ring fills to **100%** while the team works and the sleeper keeps sleeping.

**Decision (Steve):** the headline no longer says *Then press Start*, because the clip can't show it honestly
(the Simulator's sample projects have no start command, so Start only shows a "nobody has recorded how to
start this app" notice). Start stays as one sentence in the copy, because it's real in the product. A real
Start → Opened reveal should be filmed later from a real project, not faked in the sim.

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
The five shots are in `media/core-features/`: `feature-5-your-team`, `feature-1-say-it`, `feature-2-team`,
`feature-3-pager` and `feature-4-alive`, each as `.mp4`, `.webm` and `_poster.png`. They were all recorded from the Simulator.
`media/core-features/README.md` lists what each one shows, how to redo it and where it differs from the shot
list above. The differences, and what we did about them:
- The real pager has no answer buttons; tapping it opens the office that needs you. Panel 3's copy now says
  exactly that.
- Panel 4 ends at the 100% ring, because Start in the sim has no app to open. Panel 4's headline dropped
  *Then press Start*; the Start beats in its shot list are parked until a real project can be filmed.
- The clips are 8–12 s, with waits time-lapsed. They end on the finished state instead of looping seamlessly,
  so on the page each clip plays once when it scrolls into view and rests on its last frame.
- `feature-5-your-team` (panel 1) is 8.1 s at 1600×1000 and fits its shot list: Mo's panel, *Always check
  the form on a phone.* typed into Brain at real speed, then a cut to the office's How we work, where Mo → ✓ Bea
  and the list line reads *Bea signs off Mo (quality)*. The Mo → Bea gate is set through the app's own
  collaboration API just before the take, because the sim's seed has no gates.

## How the row reads on the page
Section line *Design the team once. Then just ask.*, then the five rows. Each row: headline (large, bold),
one-liner (medium, the wow line), then the copy (regular, three sentences max), next to the shot. Shots
alternate right, left, right, left, right. After the last panel, the page ends on:
**"Design it once. Rely on it every day."**
