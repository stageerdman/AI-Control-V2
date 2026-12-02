#!/usr/bin/env node
/* Folds the embed build (app/embed/dist, from vite.embed.config.ts) into one self-contained html and
   writes the three files people use:
     media/prototype/ai-studio-prototype.html  the prototype: open from disk or point an iframe at it
     media/prototype/snippet.html              copy-paste block: a sandboxed iframe holding the file inline
     media/prototype/example-host.html         a plain page showing both ways
   Run after the build: `npm --prefix app run embed:build` does both. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const dist = join(app, 'embed/dist');
const out = resolve(app, '../media/prototype');

/** The design size the snippet scales down from (the app's desktop layout). */
export const DESIGN = { w: 1280, h: 800 };

/** Text safe inside an inline <script> / <style>: no early close tag. */
const safeIn = (text, tag) => text.replace(new RegExp(`</(${tag})`, 'gi'), '<\\/$1');

/** Inlines the one script and one stylesheet the built html points at. */
export function inline(html, read) {
  const scripts = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*><\/script>/g)];
  const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
  if (scripts.length !== 1) throw new Error(`expected one script in the build, found ${scripts.length}`);
  let shell = html;
  for (const [tag] of [...scripts, ...styles]) shell = shell.replace(tag, '');
  if (/\b(src|href)="(?!data:|#)[^"]+"/.test(shell)) throw new Error('a file reference is left in the html');
  const css = styles.map(([, href]) => `<style>${safeIn(read(href), 'style')}</style>`).join('\n');
  /* the script goes last in <body>, after #root, so it runs once the page is parsed */
  const js = `<script type="module">${safeIn(read(scripts[0][1]), 'script')}</script>`;
  return shell.replace('</head>', () => `${css}\n</head>`).replace('</body>', () => `${js}\n</body>`);
}

/** Escaped for a double-quoted html attribute. */
export const attr = (text) => text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

/** The copy-paste block: a box that keeps the design's shape and an iframe scaled to fit it. Host page
    styles can't reach inside the iframe, and the inline styles keep the host's own rules off the box. */
export function snippet(page) {
  const { w, h } = DESIGN;
  return `<!-- AI Studio prototype: paste anywhere in a page. Self-contained, works offline. -->
<div data-ai-studio-prototype style="all:initial;display:block;position:relative;width:100%;max-width:${w}px;aspect-ratio:${w}/${h};overflow:hidden;">
<iframe title="AI Studio prototype" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" style="all:initial;position:absolute;top:0;left:0;width:${w}px;height:${h}px;border:0;transform-origin:0 0;" srcdoc="${attr(page)}"></iframe>
</div>
<script>(function(s){var b=s.previousElementSibling,f=b.firstElementChild;function fit(){f.style.transform='scale('+Math.min(1,b.clientWidth/${w})+')'}fit();if(window.ResizeObserver)new ResizeObserver(fit).observe(b)})(document.currentScript)</script>
`;
}

/** A plain host page with its own loud styles, to show they stay out of the prototype and back. */
export function exampleHost(snip) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Example host page — AI Studio prototype</title>
<style>
  body { font: 18px/1.5 Georgia, serif; color: #222; background: #fdf8ee; max-width: 960px; margin: 40px auto; padding: 0 20px; }
  div, iframe, button { outline: 1px dashed transparent; }
  h1, h2 { color: #8a2be2; }
  .frame { width: 100%; aspect-ratio: 16 / 10; border: 0; border-radius: 12px; box-shadow: 0 8px 30px #0003; }
</style>
</head>
<body>
<h1 id="host-title">Example host page</h1>
<p>Two ways to put the AI Studio prototype on a page. Neither needs a server or the network.</p>

<h2>1. An iframe pointing at the file</h2>
<p>Keep <code>ai-studio-prototype.html</code> next to this page. The app lays itself out for the frame's size.</p>
<iframe class="frame" id="by-src" title="AI Studio prototype" src="ai-studio-prototype.html"></iframe>

<h2>2. The copy-paste snippet</h2>
<p>The whole of <code>snippet.html</code> pasted below. It shows the desktop layout scaled to the column.</p>
${snip}
<p id="after">The page goes on as usual after the prototype.</p>
</body>
</html>
`;
}

function main() {
  const index = join(dist, 'embed/index.html');
  if (!existsSync(index)) throw new Error(`no build at ${index}: run vite build --config vite.embed.config.ts`);
  const read = (href) => readFileSync(resolve(dirname(index), href), 'utf8');
  const page = inline(readFileSync(index, 'utf8'), read);
  const snip = snippet(page);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'ai-studio-prototype.html'), page);
  writeFileSync(join(out, 'snippet.html'), snip);
  writeFileSync(join(out, 'example-host.html'), exampleHost(snip));
  const kb = (s) => `${Math.round(Buffer.byteLength(s) / 1024)} kB`;
  console.log(`media/prototype/ai-studio-prototype.html ${kb(page)}, snippet.html ${kb(snip)}, example-host.html`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
