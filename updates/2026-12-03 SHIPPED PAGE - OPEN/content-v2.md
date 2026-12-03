# Shipped page v2: story, words and shot list

The page builder works from this doc, word for word. It replaces `content.md` (v1). The plan is in `update v2.md`.

**The one line:** *Ask once. A whole team ships it.*
**The arc:** the promise → the shift → **three acts** (you say it, they finish it, you stay in charge) → the proof
→ your turn → close on the team.
**Rule for every section:** one idea, one picture, and the picture proves the headline. If a picture shows anything
the words don't claim, or the words claim anything the picture doesn't show, the section fails.

---

## 0 · Teardown of v1: what's wrong and why

**The words**
1. **It's a list, not a story.** There are 27 cards across four chapters, and nobody remembers card 14. A keynote
   makes three points. v1 makes 27, so none of them land.
2. **The headlines compete.** "Built your way. Ready in one sentence." packs two ideas into one line. "You said it once.
   That was the last time." is clever, but it's a promise the next image breaks (see the pager below).
   "Press Start. It runs." is strong, but it's buried in chapter four.
3. **The ledes repeat the headline.** Every chapter says its idea twice. Readers skim, and repetition reads as padding.
4. **The card lines sell features, not benefits.** "Two of a kind: invite the same specialist twice." "A line that knows
   your limits." These are true, but small. They explain settings when they should make someone want something.
5. **The weak spots show.** "28% leaner … token use" is inside-baseball. "And 21 more shipped features that make it
   all hold together" apologises at the exact moment the page should be confident.
6. **"65" floats.** It's a big number with no proof under it. It needs to mean something.

**The pictures (where words and images clash)**

| v1 section | Headline says | Picture shows | Verdict |
|---|---|---|---|
| Hero | A team ships it | Office at 1×, soft, whiteboard blank apart from the ring | Right subject, wrong quality. It reads blurry on retina. |
| Your team | "Ready in one sentence" | The Cast gallery (a roster of robots) | **Mismatch.** There's no sentence and no team being built. It's a menu. |
| It runs to done | "That was the last time" | Quest board ✓, **plus a pager reading "Pixel needs you"** | **Contradiction.** The pager shows them asking you again. |
| Safe by design | "Powerful. Never reckless." | Access Vault with masked keys | Matches. Keep the idea, recut it bigger. |
| Always ready | "Press Start. It runs." | The Features list (3 demo rows) | **Mismatch.** There's no Start button and no running app. |

**The fix:** cut to three acts. Each act gets one headline, one support line, one picture that *is* the headline,
and three quiet proof lines under it. That's 9 lines instead of 27 cards. The 65 becomes the proof, the simulator
becomes the "your turn", and the robots take the final bow.

**Voice:** short and sure. Warm, never cute. Every headline is under 8 words and every support line is under 18. Never
use *agentic, orchestration, LLM, framework, autonomous, MCP, API, session, worktree, token, main branch*.

---

## Page flow (7 sections)

| # | Section | Idea | Picture | Asset |
|---|---|---|---|---|
| 1 | Hero | The promise | The office at work, moving | **NEW** (2× recut of the office film) |
| 2 | The shift | Why it matters | Type only, on the motes | none |
| 3 | Act 1 · Say it | One sentence becomes a plan | Chat → Quest Board fills in | **REUSE** `feature-1-say-it` |
| 4 | Act 2 · Finished | Checked, merged, running | Sent back → fixed → signed, then **App running** | **REUSE** `feature-2-team` + **NEW** start shot |
| 5 | Act 3 · In charge | Powerful, never reckless | Access Vault, masked keys | **REUSE/RECUT** `feature-page_access` |
| 6 | Proof + your turn | 65 shipped, then try it | Counting 65 over real feature names, then the live simulator | type + existing simulator |
| 7 | Close | The line, again | The robot crew lineup | **RECUT** `feature-page_cast` |

**Layout of an act:** a small eyebrow in the act's accent color, a big headline, one support line, the picture
large in the rounded window frame (full column width), then three proof lines in a single quiet row (3 columns
on desktop, stacked on a phone). The proof lines have no card boxes and no icons, just a bold name and a short
line. Accents: Act 1 = sky, Act 2 = teal, Act 3 = sun. Grape is kept for the close.

---

## Background: rising motes (the whole page)

The same warm motes that drift up in the app (`app/src/design/prototype.css`, `.sky-motes` / `.mote` /
`@keyframes drift`). Reuse those exact rules so the page and the product feel like one world.

- One fixed layer behind all content: `position: fixed; inset: 0; z-index: 0; pointer-events: none;
  aria-hidden="true"`. Sections sit above it with transparent or semi-transparent backgrounds, so the motes show
  through everywhere except inside the window frames.
- Each mote is a radial gradient `rgba(255,224,160,.9) → transparent` at about 0.5 opacity. A quarter of them are
  tinted cream `#fff6e9` for variety. Sizes run 2–6 px, with a rare 8–10 px soft one.
- Motion: they rise linearly from just below the viewport to `-120vh`, with durations randomised between 14 and 32 s
  and negative delays so the field is already full on load. Each one gets a slight horizontal sway (±12 px, a
  separate slow ease-in-out), which keeps it from looking like rain.
- Count: about 40 on desktop and 18 on a phone. The motes are made by a tiny script at load. No canvas, no library.
- Calm, never busy: no mote ever passes over the text at more than 0.6 opacity. When the user asks for reduced motion,
  the motes are shown still (12 of them, static) and nothing moves.
- **Must not:** sparkle, twinkle, follow the cursor or speed up on scroll. It's atmosphere, not an effect.

---

## 1 · Hero

**Eyebrow:** none. Just the AI Studio mark, top left.

# Ask once. A whole team ships it.

A software studio on your Mac. You say what you want. They build it.

**Shot H: office at work** (**NEW**, a recut of `media/office-loop/office-loop-film_1080p.mp4` at 2×)
- **Frame:** the full Lemonade Stand office, 16:10, inside the window frame. The copy sits *above* it, never over it.
- **Must show:** robots at both team desks typing, one walking to the whiteboard, the whiteboard ring climbing to
  **100%**, Pixel in the glass corner office, someone napping on the couch. It's a seamless loop of 8–12 s.
- **Must not show:** the pager, any chat panel, empty desks, a blank-looking whiteboard (the ring and the checked
  list lines must read clearly), or blurry 1× pixels. If a sharp loop isn't possible, use a 2× still of the 100%
  moment.

---

## 2 · The shift

## You stop prompting. You start directing.

**Picture:** none. The line alone, centred, big, on twilight with the motes rising behind it. It takes up the
screen. *"directing"* gets the warm gradient.

*(This is the turn in the story: from doing every step yourself to running a team. It needs no proof yet, because
the next three acts are the proof.)*

---

## 3 · Act 1: Say it

**Eyebrow:** SAY IT · sky
## One sentence. A whole plan.
Type what you want. Seconds later it's on the board, with a name on every part.

**Shot A1: say it** (**REUSE** `media/core-features/feature-1-say-it.{webm,mp4}`, 1600×980)
- **Must show, in order:** *"Build the order form"* typed into Pixel's chat and sent. Pixel replies *"On it — it's
  on the whiteboard and the team is briefed."* The Order form quest opens on the Quest Board with its steps, and a
  face and name on each part.
- It plays once when it scrolls into view and rests on its last frame (the filled board).
- **Must not show:** a long empty wait. If the reply takes longer than 1.5 s on screen, speed it up.
- **Poster:** the last frame, with the board filled in and the chat visible. *Not* the empty-input frame.

**Proof lines**
- **It acts first.** Ask, and the work starts. No essay about what it plans to do.
- **The big thing goes first.** Main quests lead, and quick side quests wait their turn.
- **Need a team? Say so.** One sentence and one yes, and the people and the captain are seated.

*(Features: Act first then speak, Orchestrator Whiteboard Tools, Main Quests & Side Quests, One-Step Team Building.)*

---

## 4 · Act 2: Finished

**Eyebrow:** FINISHED · teal
## Nothing ships unchecked.
A teammate reviews every piece and sends back what isn't right. Then it lands, tested.

**Shot A2a: the review** (**REUSE** `media/core-features/feature-2-team.{webm,mp4}`, 1400×956)
- **Must show:** the Order form card. Bea sends the build back (amber **sent back 1×**, the ↩ face), the fix lands,
  her face turns to ✓, and the card hits **100%** with **Signed by Bea**.
- It plays once on view and rests on *Signed by Bea*. The poster is that final frame.
- **Must not show:** the pager, or any frame where the user is asked for something.

**Shot A2b: it runs** (**NEW**, a 2× still from the Studio Simulator, about 1200×700)
- **Frame:** a tight crop of the office's Health card, App row: **▶ App · running · Open app ↗** with the run
  command line and **ready on http://localhost:…** visible. The `f2-app-running.png` composition (in
  `updates/2026-11-13 APP UI - OPEN/shots/`) is the reference, minus the chat panel.
- **How:** the sim's sample project has no `run:` line, so add one to the demo seed (a one-line node server) for
  the take. Then press **Open app** in the office so the real UI shows *running*. Nothing is faked in pixels.
- **Must show:** the word **running** in green and the **Open app** link. That's the "it runs" moment.
- **Must not show:** *"Nobody has recorded how to start this app yet"*, a GitHub *Not connected* line (crop it
  out), a chat panel, or a terminal larger than the one ready line.
- **Placement:** directly under A2a, at half width, slightly overlapping its bottom edge. It reads as one beat:
  *signed → running*.

**Proof lines**
- **Done means done.** It only counts when real work happened, not a plan alone.
- **Merged for you.** Finished work is tested and lands in your project. You never press merge.
- **Press Start.** The newest version opens in one tap. Nothing to set up.

*(Features: Honest Task Completion, No Endless Review Loops, Workflows, Always Merged, Ready to Test.)*

---

## 5 · Act 3: In charge

**Eyebrow:** IN CHARGE · sun
## Powerful. Never reckless.
The team gets exactly the keys you hand it, and you can stop anything.

**Shot A3: the key cabinet** (**RECUT** `media/feature-page/feature-page_access.webp`, 1600×848 at 2×)
- **Must show:** *Saved once, granted per project.* Two accesses with masked keys (••••0001, ••••0002), one
  opened to read **Granted to Lemonade Stand** and **Secret values never enter the screen, clipboard, or logs.**
  Those two lines must be readable at 1280 wide. Recut tighter if they aren't.
- **Must not show:** any real-looking key, any unmasked value or any URL.

**Proof lines**
- **Your folders, your call.** Share read-only or read and write, for one project or all.
- **Every project is its own room.** Nothing learned in one leaks into another.
- **Stop anything.** One agent or all of them, anytime. Each leaves a note for next time.

*(Features: Folder Access in the Vault, Live Access Sharing, Agents Keep Memory from other Projects, Agents Push &
Deploy, Session Control & Stop All, Menu Bar Studio & Clean Quit.)*

---

## 6 · The proof, then your turn

# 65

**features shipped.** AI Studio built them itself, with its own team.

**Picture:** type only. The 65 counts up once when it scrolls into view. Behind it, faint (cream at 10%), a slow
upward scroll of the **real names of the 44 features** listed in `content.md` (*Always Merged, Ready to Test,
Safe Agent Delete & Restore, …*), drifting the same direction as the motes. They're names only, never a fake screenshot.
- **Must not show:** the 3-row demo Features list (it says "Shipped 2", which undercuts the 65).

## Your turn.
This is the real studio, running on this page. Click anything.

**Shot S: live simulator** (the existing embedded Studio Simulator, 16:10, in the window frame). Below it in small
type: *A demo with made-up data. No AI, no account, nothing leaves this page.*
On a phone: *The live studio needs a bigger screen. Open this page on a laptop to try it.*

*(Features: Studio Simulator (Demo Mode), Embeddable Prototype.)*

---

## 7 · Close

**Shot C: the crew** (**RECUT** `media/feature-page/feature-page_cast.webp`)
- **Frame:** a wide, short strip with the seven robots in one row, Rivet, Pixel, Tinker, Mo, Dot, Fern and Rex, on
  twilight. No window frame, so they stand right on the page with the motes rising around them.
- **Must show:** each robot with its name. Role labels are optional, and get dropped if they make the strip too tall.
- **Must not show:** the *STUDIO CREW · REQUIRED* label or the gallery's divider lines (both are app chrome).

# Ask once. A whole team ships it.

Your team is ready when you are.

*(Footer: the AI Studio mark · Runs on your Mac, on your Claude subscription.)*

---

## Checks (Phase 1 test) ✅
- **Words:** every headline is under 8 words and every support or proof line is under 18. There are no banned words
  (*token* and *main* are gone). "28% leaner" and "and 21 more" are cut.
- **Truth:** every proof line traces to a Shipped feature named under its act. The Start shot uses the real UI with a
  real `run:` line, not a mockup.
- **Match:** each section's picture shows exactly what its headline claims. The v1 clashes are fixed: there's no cast
  under "one sentence", no pager under "never again" and no Features list under "Press Start".
- **Arc:** promise → shift → say it → finished → in charge → proof → your turn → the line again, with one idea per
  section.
- **Brand:** twilight, cream and sun, the system font, the robots and the app's own rising motes. Merlin is not used.
