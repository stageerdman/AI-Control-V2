# Shipped features — presentation page (v2)

`shipped-features.html` is one self-contained page (inline CSS, JS, images and clips).
It works offline and opens by double-click. Words come from
`updates/2026-12-03 SHIPPED PAGE - OPEN/content-v2.md`; stills from `media/shipped-v2/shipped_<name>.webp`;
the two clips are the mp4s in `media/core-features/`, inlined as data URLs.

Flow: hero (office at 100%) → "You stop prompting" → three acts (Say it, Finished, In charge) →
65 features shipped (feature names scroll faintly behind the number) → "Your turn." → crew → close.

- Background: rising motes like the app's sky (`#motes`, `.mote` + `.sway`), drawn with CSS only.
  Under `prefers-reduced-motion` they hold still, scroll reveals show at once and clips don't autoplay.
- Clips play once when scrolled into view (`data-once`).
- Two "Experience it" buttons (`.cta`, under the hero line and in "Your turn.") open the live demo,
  `EXPERIENCE_URL` in `build.mjs`, in a new tab. It is the page's only web link; nothing is embedded.

## Edit and rebuild

- Edit `src/shipped-features.src.html` (placeholders: `{{img:NAME}}`, `{{vid:NAME}}`, `{{names}}`,
  `{{logo}}`, `{{icon}}`, `{{experience}}`).
- Build: `node media/presentation/build.mjs`
- Test: `node --test media/presentation/build.test.mjs`
- Look (desktop 1440, laptop 1280 and phone 390 screenshots, console errors, both buttons open the demo in a new tab):
  `npm --prefix media/core-features/capture install` once, then `node media/presentation/look.mjs`
  → `media/presentation/raw/` (not in git).
