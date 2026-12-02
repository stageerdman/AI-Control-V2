# AI Studio prototype — one embeddable .html

The Studio Simulator (Demo Mode) as a single self-contained file. All code, styles, fonts, images and the
scripted demo data are inside it. It needs no server, makes no network calls and uses no AI.

| File | What it is |
| --- | --- |
| `ai-studio-prototype.html` | The prototype. Double-click to open it from disk, or point an iframe at it. |
| `snippet.html` | A copy-paste block that carries the whole prototype inline. Paste it into any page. |
| `example-host.html` | A plain page showing both ways side by side. Open it to see them working. |

## Put it on a page

**1. An iframe pointing at the file.** Keep `ai-studio-prototype.html` next to your page (or anywhere it can
be reached) and add:

```html
<iframe src="ai-studio-prototype.html" title="AI Studio prototype"
        style="width:100%;aspect-ratio:16/10;border:0"></iframe>
```

The app lays itself out for the frame's size, as it would in a browser window of that size (narrow frames
get the phone layout).

**2. The copy-paste snippet.** Paste the whole of `snippet.html` where the prototype should go. Nothing else
needs to be copied. It shows the 1280×800 desktop layout scaled down to fit the column (never scaled up),
and keeps its 16:10 shape. The page must allow inline scripts: a three-line script does the scaling.

Either way the prototype runs in its own frame: your page's styles do not reach it, and its styles do not
reach your page. It keeps its own storage in memory, so it never reads or writes your site's storage.

## How it sits next to the rest of the page

The main page tells one story: **Ask once. A whole team ships it.** The hero loop (`media/office-loop/`)
shows it and the five core-feature clips (`media/core-features/`) explain it. The prototype is where the
visitor **does it themselves**, so it goes after the five panels and before the closing line
*Design it once. Rely on it every day.*

- **Section copy:** headline *Your turn. Ask once.* Sub-line: *A live copy of the studio, right in your
  browser. Tell Pixel what to build and watch the team pick it up.* Don't explain the UI. The prototype
  shows it.
- **Desktop and laptop (column 900 px or wider):** use the **snippet**. It always shows the desktop
  layout (office, whiteboard and chat side by side), which is the picture the clips have already set up.
  Frame it like the hero video: studio purple, the same rounded window and the same soft shadow.
- **Phones and narrow columns:** don't embed it. At 350 px the snippet scales to about a quarter size and
  can't be read. A 16:10 iframe at that width is only about 220 px tall, and the pager covers it. Show the
  `feature-4-alive` poster with an *Open the studio* button that opens `ai-studio-prototype.html` full screen,
  where the phone layout works well.
- **First-time visitor path (keep it under a minute):** click Lemonade Stand, type *Build the order form*
  in Pixel's chat, and watch the reply, the task cards and the ring. It's the same office and the same ask
  as the hero loop and *Just say it*, so the page reads as one continuous story.

Known gaps against the story (sent back to Rauno, 2026-12-02):
1. It opens on the project list, not in the office, so the visitor has to find Lemonade Stand on their own.
2. About 30 s in, a scripted *"Research what lemonade costs at other stands"* shows up as a **You** message
   the visitor never typed, and some of Pixel's replies arrive out of order.
3. There is no payoff yet: the whiteboard ring stays at 67%. It never reaches 100% or shows a *shipped* moment.
4. On the 1280 px home screen the project cards are cramped. *Bird Watch Log* wraps onto three lines and
   collides with its *Needs input* badge.

## What it can and can't do

- It plays back a recording of the real simulator: the screens, the live updates and the crew's work are the
  ones the simulator produced when the file was built, on the same timing.
- It opens in Lemonade Stand's office with Pixel's chat ready (when the address has no `#…`, in the file
  and in the snippet). The price board was already asked for and shipped, so the ring shows 67%. The
  door ("Leave office") goes to the studio home.
- Visitors can click through everything that was recorded: the studio home, a project office with its
  whiteboard, reports and features, the Cast, Access, Blueprint and Projects.
- Nothing is posted in the chat unless the visitor types it: the recorder plays only the first scripted beat
  (`AI_STUDIO_DEMO_BEATS=1`), before the page opens.
- Chat replies are recorded from the simulator. Sending "Build the order form" puts the goal on the whiteboard,
  the crew works it, and the ring reaches 100% with the order form shipped in about 20 seconds. "Hello team"
  gets a short reply. Anything else that wasn't recorded quietly does nothing.

## Rebuild it

The file is made from the real app, so rebuild it whenever the design changes:

```sh
npm --prefix app run embed        # record the simulator again, then build (use after data/script changes)
npm --prefix app run embed:build  # build from the existing recording (use after design changes)
npm --prefix app run test:embed   # open the built file offline in Chromium and click through it
```

How it is made: `app/scripts/embed/record.mjs` runs the simulator and writes `app/embed/recording.json`;
`app/vite.embed.config.ts` bundles the app with an in-page replay of that recording (`app/embed/`); and
`app/scripts/embed/inline.mjs` folds it into these three files.
