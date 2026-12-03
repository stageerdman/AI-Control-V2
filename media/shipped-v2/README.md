# Shipped page v2: visuals

These visuals come from Steve's shot list in `updates/2026-12-03 SHIPPED PAGE - OPEN/content-v2.md`. Every image is a real capture from the Studio Simulator, which runs the real app on demo data at 2x. Nothing is drawn or edited in. All files are sized to embed in one self-contained html file. The six new files total about 332 KB.

| File | Shot | What it shows | Size |
|---|---|---|---|
| `shipped_hero_office_2x.webp` | H, hero | The Lemonade Stand office room only, 2000×1215. The whiteboard ring is at **100%** with checked lines, both team desks are typing, Pixel is in the glass corner office and one robot naps on the couch. It has no chat panel and no pager. This is the brief's 2x-still fallback (not a loop), taken the moment the order form ships. | 96 KB |
| `shipped_sayit_poster.webp` | A1 poster | The last frame of `media/core-features/feature-1-say-it`. Pixel's chat reads *Build the order form* / *On it*, and the Quest Board shows the Order form steps with a face and name on each part. | 30 KB |
| `shipped_finished_review_poster.webp` | A2a poster | The last frame of `media/core-features/feature-2-team`. Order form is at **100%**, 2 of 2 steps, **Signed by Bea**. | 38 KB |
| `shipped_finished_app-running_2x.webp` | A2b | The Health card's App row: **running** in green, port, **Open app ↗**, the run command `node server.js` (from `.project`) and the line `ready on http://localhost:…`. It has no GitHub row and no chat. 1162×360. | 17 KB |
| `shipped_incharge_access_2x.webp` | A3 | The key cabinet, taken in a 960-wide window, which is tighter than the v1 shot (1100 wide). It shows *Saved once — granted per project* and the two masked accesses (••••0001, ••••0002), with Payments Sandbox opened to **Granted to Lemonade Stand.** and **Secret values never enter the screen, clipboard, or logs.** It contains no real key and no unmasked value. 1600×958. | 60 KB |
| `shipped_close_crew_2x.webp` | C | Rivet, Pixel, Tinker, Mo, Dot, Fern and Rex in one row, with names and roles, on a **transparent** background. Names are cream, so the strip is made for the page's twilight. It has no *STUDIO CREW · REQUIRED* label and no divider lines. 1680×322. | 91 KB |

The clips are reused as they are: `media/core-features/feature-1-say-it.{webm,mp4}` (A1) and `feature-2-team.{webm,mp4}` (A2a).

## How the crew strip is made
`shoot.mjs` opens `#cast` and adds a style tag that clears the page background and hides the floor lines, the crew label and the star canvas. It then takes a screenshot of each robot's card on its own with `omitBackground`, so the PNGs have alpha. `pack.mjs` puts the seven cards side by side (ffmpeg `hstack`). The robots, names and spacing are the app's own. Only the page background behind them was removed.

## How the "running" shot is real
The demo seed (`server/src/demo/seed.ts`) now gives Lemonade Stand a one-file site (`server.js`) and a `.project` file with `run: node server.js`, as the shot list asked. The script presses **Start** in the App row, and the server really spawns the site. The ready line is that process's own output.

## Run it again
1. `npm --prefix app run sim` starts a fresh demo at http://127.0.0.1:3568/. The order form ships once per run, so restart the sim before each take.
2. `node media/shipped-v2/capture/shoot.mjs` takes about 2 minutes and writes PNGs to `raw/shots/` (raw is gitignored). Use `SHOT=access,cast,office,app` to take only some shots. Order matters: `office` needs the first 70 s of the run.
3. `node media/shipped-v2/capture/pack.mjs` writes the WebPs here, plus `raw/crew_on_dark.png` to check the strip on twilight.

`capture/scout.mjs` takes full-window looks at any route, for planning crops. The scripts load playwright and ffmpeg-static from `media/core-features/capture/` (`npm --prefix media/core-features/capture install`).
