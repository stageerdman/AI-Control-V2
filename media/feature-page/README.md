# Feature-page stills

Six close-up stills for the one-file feature presentation page. Each one is cropped to a single shipped feature
and comes from the running Studio Simulator, which is the real app UI on throwaway demo data (no mock screens).
They are WebP files, about 236 KB in all, so they can go into one `.html` file as base64 data URIs.

| File | Size | KB | What it shows | Source |
|---|---|---|---|---|
| `feature-page_office.webp` | 1320×826 | 57 | **Office.** The Lemonade Stand office at work: two team desks, the whiteboard ring at 100%, Pixel in the glass corner office, someone napping on the couch. | reused `core-features/feature-4-alive_poster.png` |
| `feature-page_quests.webp` | 1400×956 | 38 | **Whiteboard quests.** The Quest Board: the *Order form* main quest at 100%, its steps and parts each with an owner's face and name, *Signed by Bea*. | reused `core-features/feature-2-team_poster.png` |
| `feature-page_pager.webp` | 1200×520 | 14 | **Pager.** Lit LED: *1 OFFICE · Recipe Box · Pixel needs you*. | frame at 4.2 s of `core-features/feature-3-pager.mp4` |
| `feature-page_features.webp` | 1280×872 | 23 | **Features list.** The office's Features card: search-or-add box, All / Now / Shipped filters, *Order form* now and two shipped features. | new, `shoot.mjs` |
| `feature-page_access.webp` | 1600×848 | 53 | **Access Vault.** *Saved once — granted per project*: two accesses with masked keys (••••0001, ••••0002), one opened to show *Granted to Lemonade Stand* and *Secret values never enter the screen, clipboard, or logs*. | new, `shoot.mjs` |
| `feature-page_cast.webp` | 1400×1042 | 51 | **Cast.** The Studio crew (Rivet, Pixel, Tinker) above the first row of agents (Mo, Dot, Fern, Rex), each one a character with a role. | new, `shoot.mjs` |

If the page wants motion, these existing clips are small enough to embed: `core-features/feature-3-pager.webm`
(87 KB) and `feature-1-say-it.webm` (151 KB).

## Notes

- New shots are 2× device pixels. The office and quest stills are the older posters, and they are softer: the
  office is a 1× capture.
- The cast and access crops start just below the app's top bar. Nothing is hidden or edited. The access card's
  *Details* is opened by a real click.
- All the data is the simulator's demo seed. No real keys, people or URLs appear.

## How to redo them

```
npm --prefix media/core-features/capture install   # playwright + ffmpeg-static (shared)
PORT=3569 npm --prefix app run sim                  # the Studio Simulator
node media/feature-page/capture/shoot.mjs          # SHOT=cast|access|features → raw/shots/*.png (2x)
node media/feature-page/capture/pack.mjs           # → media/feature-page/feature-page_*.webp
```

`scout.mjs` (full-window looks at each route) and `dom.mjs` (class tree with boxes) helped plan the crops. `raw/`
is gitignored.
