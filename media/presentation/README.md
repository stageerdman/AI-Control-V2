# Shipped features — presentation page

`shipped-features.html` is one self-contained page (inline CSS, JS, images and the live simulator).
It works offline and opens by double-click. Words come from
`updates/2026-12-03 SHIPPED PAGE - OPEN/content.md`; stills from `media/feature-page/`.

Flow: hero → 65 features shipped → four chapters (stills + feature cards) → live simulator → close.
The simulator mounts only on screens 900px and wider, and only as it nears view; phones get a line instead.

## Edit and rebuild

- Edit `src/shipped-features.src.html` (placeholders: `{{img:NAME}}`, `{{logo}}`, `{{icon}}`, `{{sim}}`).
- Build: `node media/presentation/build.mjs`
- Test: `node --test media/presentation/build.test.mjs`
- Look (desktop 1440, laptop 1280 and phone 390 screenshots, console errors, iframe check):
  `npm --prefix media/core-features/capture install` once, then `node media/presentation/look.mjs`
  → `media/presentation/raw/` (not in git).
