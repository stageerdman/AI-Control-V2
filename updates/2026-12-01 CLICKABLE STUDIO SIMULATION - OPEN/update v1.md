# Clickable Studio Simulation — update v1

**Goal:** a dummy copy of the whole studio that people can click through. No AI anywhere: every agent reply, report, ask and result is scripted and comes from fake data defined once below.

**How to read this:** Roadmap first (what is built in which phase), then the Fake data catalogue (each data set defined once, referenced by name like `[Agents]`), then the Interaction Map (one block per screen). Each interaction has the fake data it needs, the scripted result, and two scores from 1–10: **L** = likelihood people try it, **F** = how often. Sorted inside each block by L+F.

All screens listed are real screens in `app/src/` today (routes in `app/src/shell/router.ts`).

---

## Roadmap

### Phase 1 — the core loop: office, chat, whiteboard, features, Cast, reports

1. **Office world and agents walking** (`#office/:pid`) — robots at desks from `[Agents]` + `[Teams]`, clickable room objects, idle/walk/hop/handoff animations on a fixed script (`[Scripts.Walk]`).
2. **Chat with Pixel and agents** (Panel) — scripted replies from `[Scripts.Chat]`, typing dots, History, New chat, back to Pixel.
3. **Whiteboard** (`#office/:pid/board`) — progress %, features in progress, task list from `[Tasks]`; a typed goal in chat adds a scripted task.
4. **Features list** (`#office/:pid/features`, `feature/:id`) — dossier with stage chips from `[Features]`.
5. **Cast** (`#cast`, `#cast/teams`, `#cast/agent/:id`) — lineup, agent card, teams roll call, invite card (look/name dice) on `[Agents]` + `[Teams]`.
6. **Reports tray** (`#office/:pid/reports`, `report/:id`) — list, open, Copy, Archive, Ask a follow-up from `[Reports]`.
7. **Simulation frame** — the "Simulation" ribbon and Reset button on every screen (see Watch out).

**Phase 1 tests — what gets checked**
- Every Phase 1 interaction in the map below with L+F ≥ 12 works by click and by keyboard, and shows exactly its scripted result.
- No network call leaves the browser (no `/api/*` to the real server, no model call); checked by a test that fails on any fetch outside the fake-data module.
- Reset puts every screen back to the starting fake data.
- Robot walking script plays the same each time (snapshot of positions at fixed ticks).
- Routes `#office/sim/...`, `#cast...` open the right screen and Esc goes back one layer.
- The "Simulation" ribbon is visible on every Phase 1 screen.

### Phase 2 — everything else: pager, Access Vault, workflows editor, team rebuilds, open questions, home screen

1. **Open questions** — AskCard in chat, "!" over the robot, answer chips, from `[Asks]`.
2. **Pager** — bottom-left, one page per office from `[Asks]`, scroll, press to go.
3. **Access Vault** (`#access` + office safe sheet) — cabinet list, editor with fake secrets, grant to project, from `[Access]`.
4. **Workflows editor** (`#office/:pid/how[/:wayId]`) — view and edit the team's way (boxes and arrows), Save, from `[Ways]`.
5. **Team rebuilds** — RebuildCard in Pixel's chat, Rearrange from the principles binder, Keep as is / Rebuild / Undo, from `[RebuildPlan]`.
6. **Home screen** (`#projects`) — project tiles, search, pin, not-adopted shelf, open an office, from `[Projects]`.
7. Remaining office objects that live on Phase 2 data: mailbox, health check, bell, clock, portrait (light versions only).

**Phase 2 tests — what gets checked**
- Every Phase 2 interaction with L+F ≥ 12 works by click and keyboard and shows its scripted result.
- Answering an ask removes the "!" over the robot, the pager page for that office and the AskCard chips, in one step (shared `[Asks]` state).
- Access Vault never shows a real secret: fake values only, saved secrets show as dots, nothing written to disk or keychain.
- Workflows editor: add box, add arrow, remove, Save → "Saved ✓"; reload of the sim keeps the edit until Reset.
- Rebuild → Undo returns `[Teams]` to the exact start state.
- Home → office → back keeps search text and pins.
- Phase 1 tests still pass.

---

## Fake data catalogue (defined once — reference by name)

- **`[Projects]`** — `{ id: "lemonade", name: "Lemonade Stand", picture: "🍋", pinned: true, adopted: true, needsYou: 1, newReports: 2 }` ×4 (Lemonade Stand, Bird Watch Log, Recipe Box, Tiny Budget) + 1 not adopted `{ folder: "old-notes", adopted: false }`.
- **`[Agents]`** — `{ id: "pixel", name: "Pixel", role: "Director", team: null, look: {hat:"captain", hue:"sun"}, status: "working"|"idle"|"sleeping"|"needs-input", desk: {x:4,y:2}, recap: "Split the order form into 3 tasks." }` ×8 (Pixel + Mo, Dot, Fern, Rex, Juno, Bea, Kit).
- **`[Teams]`** — `{ id: "front", name: "Front Counter", emblem: "star", captainId: "mo", members: ["mo","dot","fern"], blurb: "Builds what customers see." }` ×2 + Solo list.
- **`[Tasks]`** — `{ id: "t1", title: "Order form", owner: "dot", state: "doing"|"review"|"done"|"stuck", feature: "f-order", pct: 60 }` ×7. Board header `{ targetPct: 42, inProgress: ["f-order","f-menu"] }`.
- **`[Features]`** — `{ id: "f-order", name: "Order form", stage: "now"|"planned"|"shipped", pct: 60, lines: ["Fields for cups and size shipped."] }` ×6.
- **`[Reports]`** — `{ id: "r1", title: "Who buys lemonade?", author: "fern", kind: "research", summary: "Mostly parents on weekends.", body: "# …markdown…", sources: [{title:"Survey", url:"https://example.com"}], read: false, archived: false, at: "09:12" }` ×4.
- **`[Asks]`** — `{ id: "a1", project: "lemonade", agent: "rex", question: "Cups: paper or plastic?", options: ["Paper","Plastic"], free: false, answered: null }` ×3 (2 in Lemonade Stand, 1 in Recipe Box).
- **`[Access]`** — `{ id: "stripe", name: "Payments (fake)", serves: "Take card payments", fields: [{label:"API key", env:"PAY_KEY", secret:true, value:"••••"}], docsUrl: "https://example.com", grantedTo: ["lemonade"], isNew: true }` ×3.
- **`[Ways]`** — `{ id: "front-way", team: "front", nodes: [{id:"mo", kind:"person"}, {id:"dot"}, {id:"fern"}], edges: [{from:"mo", to:"dot", label:"hands work"}, {from:"dot", to:"fern", kind:"sign-off"}] }` ×2.
- **`[RebuildPlan]`** — `{ leaves: ["kit"], moves: [{agent:"bea", from:"Solo", to:"front"}], newTeams: [], alone: ["juno"], reason: "Bea works on the menu with Front Counter all day." }`.
- **`[Mail]`** — `{ id: "m1", from: "Recipe Box", subject: "Shared button style", body: "…", new: true }` ×2.
- **`[Scripts.Chat]`** — keyword → reply table, plus a fallback. Example: `{ match: /menu|page|form/, reply: "Got it — I put “{text}” on the whiteboard as a goal.", effect: "addTask" }`, `{ match: /status|how.*going/, reply: "3 tasks moving, 1 waiting on you." }`, fallback `"(Simulation) In the real studio Pixel would answer here."`. Per-agent canned answers come from `[Agents].recap`.
- **`[Scripts.Walk]`** — timed steps: `{ at: 4s, agent: "dot", do: "walk", to: "fern" }`, `{ at: 8s, agent: "fern", do: "hop" }`, `{ at: 12s, agent: "fern", do: "walk", to: "tray", then: "addReport r4" }`. Loops every 60 s.

---

## Interaction Map

### 1. Office world and agents walking — `#office/:pid` (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Click a robot (working/idle) | `[Agents]` | RecapSheet: name, role, "What I did: {recap}", button Open chat | 10 | 9 | Robots are the most eye-catching thing; people click them first. |
| Click Pixel or a "needs you" robot | `[Agents]`, `[Asks]` | Chat panel opens on that agent (see block 2) | 9 | 9 | The obvious way in; Pixel is the default chat. |
| Watch robots walk / hop / hand off | `[Scripts.Walk]` | Robot walks to another desk, "…" bubble, hop on done; report carried to tray | 9 | 8 | Passive but constant; it is what sells "alive". |
| Click whiteboard | `[Tasks]` | Opens Whiteboard (block 3) | 9 | 8 | Big, labeled, central object. |
| Click reports tray (badge "Reports · 2 new") | `[Reports]` | Opens Reports tray (block 6) | 8 | 7 | Badge pulls attention. |
| Click dossier | `[Features]` | Opens Features list (block 4) | 7 | 6 | Less obvious object; found after exploring. |
| Click door | — | Door animation, back to home (`#projects`) | 7 | 6 | Natural exit; Esc does the same. |
| Poke a sleeping robot | `[Agents]` status `sleeping` | Roll / snug / stretch animation, stays asleep | 7 | 5 | Playful; people try it once or twice. |
| List toggle (ListMirror) | `[Agents]`, `[Teams]` | Groups: Director, each team, Solo, Off shift; rows act like clicking the robot | 5 | 5 | Power users and keyboard users. |
| Arrow keys / Home / End between robots | `[Agents]` | Focus ring moves robot to robot | 4 | 5 | Keyboard users only. |
| ⤢ hide/show chat panel | — | Panel slides away, room widens | 5 | 4 | Tried once to see more room. |
| Click desk notes / clock / portrait | `[Agents]`, `[Projects]` | Read-only sheets: note-to-self text, agent time, project picture + name | 5 | 3 | Curiosity clicks; rarely repeated. |
| Click Start / Running pill | — | Toast: "(Simulation) Start opens the real app in the studio." | 6 | 3 | Looks important, so people try it; see Watch out. |

### 2. Chat with Pixel and agents — Panel (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Type a message + Send (Enter) | `[Scripts.Chat]` | Typing dots ~1 s, then the matching scripted reply | 10 | 10 | Chat is the main way people "talk to the studio". |
| Ask Pixel to build something | `[Scripts.Chat]` effect `addTask`, `[Tasks]` | Reply "Got it — I put “…” on the whiteboard as a goal."; a new task appears on the whiteboard; a robot walks to its desk | 9 | 8 | The core promise; people test it right away. |
| Read the empty state | `[Agents]` | Pixel: "Pixel keeps the big picture. Say what you want built and it goes on the whiteboard." Agent: "Ask {name} about their work." | 8 | 6 | First thing seen in a fresh chat. |
| Chat with an agent (not Pixel) | `[Agents].recap` | Canned reply about their current task; "← Pixel" pill back | 8 | 6 | Natural after clicking a robot. |
| ← Pixel back pill | — | Panel returns to Pixel's chat | 7 | 6 | Needed after every agent chat. |
| 🕘 History → open past chat → Back to chat | 2 fake past chats `{id, startedAt, firstLine}` | List of past chats; opening shows its messages read-only | 5 | 3 | Few explore history in a demo. |
| New chat pill (or type "new chat") | — | "New chat started. Your last chat is in History." | 5 | 3 | Occasional reset by the user. |
| Remove context chip "About: {title}" ✕ | from report follow-up / mail | Chip disappears; next message has no topic | 3 | 2 | Only after a follow-up. |

### 3. Whiteboard — `#office/:pid/board` (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Read progress % and features in progress | `[Tasks]` header | "42% to target", feature chips | 9 | 8 | The "how are we doing" glance. |
| Scan the task list | `[Tasks]` | Rows by state (doing / review / done / stuck) with owner robot | 8 | 8 | Main content of the board. |
| Click a task card | `[Tasks]`, `[Agents]` | Card opens: title, owner, state, linked feature; "Open chat with {owner}" | 7 | 6 | People want detail behind a row. |
| Stuck/side-quest actions on a stopped goal | `[Tasks]` state `stuck` | Buttons (Try again / Drop); scripted: task moves back to doing, or leaves the board | 5 | 3 | Only shows on stuck items. |
| "How we work →" | `[Ways]` | Opens Workflows editor (block 9, Phase 2; in Phase 1 shows read-only drawing) | 5 | 3 | Secondary link. |
| Back (Esc) | — | Back to the office | 7 | 7 | Every visit ends with it. |

### 4. Features list — `#office/:pid/features`, `feature/:id` (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Open list, read features | `[Features]` | Rows: name, stage, pct bar | 7 | 6 | Checking the plan is common but not constant. |
| Stage chips (Now / Planned / Shipped) | `[Features]` | List filters to that stage | 6 | 5 | Simple filter, tried once per visit. |
| Open a feature | `[Features]`, `[Tasks]` | Detail: description lines, pct, linked tasks | 6 | 4 | Detail when something looks interesting. |
| Back (Esc) | — | Back to the office | 6 | 6 | Ends every visit. |

### 5. Cast — `#cast`, `#cast/teams`, `#cast/agent/:id` (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Browse the lineup | `[Agents]` | Robots in a row with name + role | 8 | 5 | Fun to look at; visited often early, less later. |
| Open an agent card | `[Agents]` | AgentPanel: look, name, role, team, kin; ◀ ▶ (or [ ]) to step | 7 | 5 | Natural next click. |
| Search by name or role | `[Agents]` | Lineup filters as you type | 5 | 4 | Only with many agents. |
| Teams tab → open a team | `[Teams]` | Roll call: members, captain, blurb; team way summary | 6 | 4 | Second tab, found by explorers. |
| Change look (LookRig ◀ ▶, 🎲 Random look, tray) | `[Agents].look` | Robot redraws; Undo line | 7 | 4 | Playful; people love dressing robots. |
| Rename agent / team, change emblem | `[Agents]`, `[Teams]` | Name updates everywhere in the sim until Reset | 5 | 2 | Personalising, rare. |
| Invite another agent like X (InviteCard) | `[Agents]` | Card with dice name + look, Close; Add puts a new robot in lineup | 5 | 2 | Tried once. |
| Delete agent → Recently deleted → Restore | `[Agents]` | Agent moves to Recently deleted; Restore brings it back | 3 | 1 | Rare; kept for trust (see Watch out). |
| Tinker design chat (`#cast/agent/tinker`) | `[Scripts.Chat]` | Scripted reply: "(Simulation) Tinker would draft this agent here." | 3 | 1 | Hidden deep, rare. |

### 6. Reports tray — `#office/:pid/reports`, `report/:id` (Phase 1)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Open the tray, scan rows | `[Reports]` | Rows: title, author, time, "new" dot | 8 | 7 | Reports are the payoff people wait for. |
| Open a report | `[Reports]` | Title, summary, markdown body, sources; marks it read, badge drops by 1 | 8 | 7 | Main action here. |
| Watch a report get delivered | `[Scripts.Walk]` `addReport` | Robot walks to the tray, new row appears, badge +1 | 7 | 4 | Delightful moment, a few times per session. |
| Copy | `[Reports]` | Clipboard gets the full markdown; toast "Copied" | 5 | 4 | Useful for sharing. |
| Ask {author} a follow-up | `[Reports]`, `[Scripts.Chat]` | Chat opens on the author with chip "About: {title}" | 5 | 3 | Natural but less common. |
| Archive / Unarchive | `[Reports]` | Toast "Archived" (with undo), row leaves the list | 4 | 3 | Tidying, occasional. |
| Back (Esc) | — | Back to reports / office | 7 | 7 | Ends every visit. |

### 7. Open questions (asks) — Phase 2

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| See "!" over a robot, click it (or press "!") | `[Asks]`, `[Agents]` | Chat opens on that agent with the AskCard | 9 | 7 | The "!" is designed to pull you in. |
| Pick an option chip | `[Asks]` | Card shows "✓ Paper"; robot hops; "!" goes; pager page goes | 9 | 7 | One click to unblock; the main action. |
| Type a free answer + Answer | `[Asks]` `free: true` | Card shows "✓ {answer}" | 6 | 4 | Only for open questions. |
| Ignore it and leave the office | `[Asks]` | Ask stays; page stays off pager until a new ask (as today) | 5 | 4 | People get distracted. |

### 8. Pager — bottom-left on every screen (Phase 2)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Notice wiggle on new ask | `[Asks]` | Pager wiggles; "2 OFFICES 1/2", project tile + line | 8 | 6 | Motion catches the eye. |
| Press the page | `[Asks]`, `[Projects]` | Goes to that office, robot with "!" in focus | 8 | 6 | The whole point of the pager. |
| Scroll pages (▲▼ / wheel / arrows) | `[Asks]` | Shows next office's page | 5 | 4 | Only with 2+ offices waiting. |
| Tuck away / show (top tab) | — | Pager hides to a tab; shows again | 4 | 2 | Rare. |
| Empty state | `[Asks]` all answered | "PAGER / All quiet / Nobody needs you" | 6 | 3 | Seen after answering everything. |

### 9. Workflows editor — `#office/:pid/how[/:wayId]` (Phase 2)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| View the team's way | `[Ways]` | Drawing of boxes (people) and arrows (hand-offs, sign-offs) | 6 | 3 | Curious once; teams rarely change. |
| Edit → add someone (+ Add someone / Who starts) | `[Ways]`, `[Agents]` | New box on the canvas; "Unsaved" | 4 | 2 | Only users who care about process. |
| Draw / change an arrow, pick kind of sign-off | `[Ways]` | Arrow appears with its words | 4 | 2 | Same group, same moment. |
| Remove a box or arrow (Delete key or ✕) | `[Ways]` | Gone from canvas; problems list updates | 3 | 2 | Correction during edit. |
| Save / Cancel / Keep editing | `[Ways]` | "Saving…" → "Saved ✓"; Cancel asks "Keep editing?" if unsaved | 4 | 2 | Ends every edit. |

### 10. Team rebuilds — RebuildCard in Pixel's chat, Rearrange (Phase 2)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Read the RebuildCard | `[RebuildPlan]` | Groups: Leaves this project / Moves / New teams / Left on their own, plus reason | 5 | 2 | Shows up rarely, but is read fully when it does. |
| Keep as is (or type "no") | `[RebuildPlan]` | "Kept as is."; card closes | 5 | 2 | Safe default. |
| Rebuild (or type "yes") | `[RebuildPlan]`, `[Teams]` | Robots walk to new desks; Undo line "Done … Undo" | 4 | 2 | Bigger step, chosen less. |
| Undo | `[Teams]` | "Undone — the team is back as it was."; robots walk back | 4 | 1 | Safety net. |
| Rearrange from the principles binder | `[RebuildPlan]` | Same card opens on its own sheet | 2 | 1 | Hidden path. |

### 11. Access Vault — `#access` + office safe (Phase 2)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Open the cabinet, read access list | `[Access]` | Cards: name, what it serves, fields, docs link | 5 | 2 | Setup-time screen, not daily. |
| Click the office safe | `[Access]` | Dial spins; sheet: which access this project has; dot if new | 6 | 3 | Fun object; dot invites a click. |
| Add / edit access (Name, fields, secret, Save access) | `[Access]` | Saved; secret shows as dots; "🔒 Saved secrets are never shown again" | 4 | 1 | Rare, but must feel safe. |
| Grant / remove for a project | `[Access]`, `[Projects]` | Project appears/disappears under granted | 3 | 1 | Rare. |
| Delete access… → confirm | `[Access]` | Card removed | 2 | 1 | Very rare. |

### 12. Home screen — `#projects` (Phase 2)

| Interaction | Fake data | Scripted result | L | F | Why |
|---|---|---|---|---|---|
| Click a project tile | `[Projects]` | Opens that office (block 1) | 10 | 8 | The entry point to everything. |
| Scan tiles (needs-you / new reports marks) | `[Projects]` | Tiles with picture, name, badges | 9 | 8 | First screen every visit. |
| Top nav: Projects / Cast / Access (← → keys) | — | Switches stage | 7 | 5 | Global navigation. |
| Pin / unpin a project | `[Projects]` | Tile moves to the top / back | 4 | 2 | Light personalising. |
| Search projects | `[Projects]` | Tiles filter as you type | 4 | 2 | Only with many projects. |
| Adopt from the not-adopted shelf | `[Projects]` `adopted:false` | Toast "(Simulation) Adopted"; tile joins the lot | 2 | 1 | Edge case. |

---

## Top interactions overall (both scores ≥ 7)

Send a chat message · Click a robot · Click a project tile · Ask Pixel to build something · Watch robots walk · Open the whiteboard / read progress · Click "!" and answer an ask · Open and read a report · Press a pager page. These must feel perfect before anything else.

---

## Watch out — things that could make people think the sim is the real studio

1. **Chat that sounds too smart.** A scripted reply that happens to fit makes people believe an AI answered and that work really started. → Every fallback reply starts with "(Simulation)"; the "Simulation" ribbon stays on screen.
2. **"Ask Pixel to build X" puts a task on the board.** People may expect real code to appear. → Task card says "Simulated task — nothing is built".
3. **Start / Running / Run health check / GitHub row.** Look like they run real things. → Toast "(Simulation) …", never a real action.
4. **Access Vault secret fields.** People may paste real keys. → Field placeholder "Fake values only — not saved anywhere"; nothing leaves the page.
5. **Real-looking project names or folders.** Showing the user's real projects would blur the line. → Only `[Projects]` sample names, never read the real lot.
6. **Delete / Rebuild / Archive.** People may fear they changed the real team. → Ribbon has Reset; delete and rebuild lines say "only in the simulation".
7. **Report sources and docs links.** Fake links to real sites may look like real research. → Use `example.com` only.
8. **Pager on other screens.** A wiggling pager could feel like a real alert. → Pager shows "SIM" on its tile.
9. **Mail and "talk about it".** Could look like a real message from another project. → Sender names only from `[Mail]`, marked sample.

---

## Assumptions

- "Pixel" is the director (orchestrator) in the sim, as in the brief.
- Mailbox, health check, bell, clock and portrait are kept as light read-only sheets in Phase 2; they are not in the brief's screen list, so they get no own block.
- Sim lives under its own route (e.g. `#office/sim`) — the build team decides the exact place.
