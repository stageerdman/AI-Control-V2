// Builds media/presentation/shipped-features.html: one self-contained file.
// Inlines Shutter's stills (media/feature-page/*.webp), the AI Studio logo and the live
// Studio Simulator (media/prototype/snippet.html) into src/shipped-features.src.html.
//   node media/presentation/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const media = join(here, '..');
const repo = join(media, '..');

export const IMAGES = ['office', 'cast', 'quests', 'pager', 'access', 'features'];

// The app icon (app/assets/icon.svg), trimmed of its outer margin for small sizes.
export function logoSvg() {
  const svg = readFileSync(join(repo, 'app/assets/icon.svg'), 'utf8')
    .replace(/<\?xml[^>]*>/, '')
    .replace('viewBox="0 0 1024 1024"', 'viewBox="64 64 896 896" aria-hidden="true" focusable="false"')
    .replace(/id="(bg|glow)"/g, 'id="logo-$1"')
    .replace(/url\(#(bg|glow)\)/g, 'url(#logo-$1)')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\n\s*/g, '');
  return svg;
}

const ENTITIES = { '&quot;': '"', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&#39;': "'", '&apos;': "'" };

// The simulator's whole document, taken out of the snippet's iframe srcdoc.
export function simulatorDoc() {
  const snippet = readFileSync(join(media, 'prototype/snippet.html'), 'utf8');
  const m = snippet.match(/srcdoc="([\s\S]*?)"><\/iframe>/);
  if (!m) throw new Error('snippet.html: srcdoc not found');
  return m[1].replace(/&(quot|amp|lt|gt|#39|apos);/g, (e) => ENTITIES[e]);
}

// JSON that is safe inside <script>: no "</script", no "<!--".
export function scriptJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function build() {
  let html = readFileSync(join(here, 'src/shipped-features.src.html'), 'utf8');
  for (const name of IMAGES) {
    const b64 = readFileSync(join(media, `feature-page/feature-page_${name}.webp`)).toString('base64');
    html = html.replaceAll(`{{img:${name}}}`, `data:image/webp;base64,${b64}`);
  }
  const logo = logoSvg();
  // Two copies of the logo on the page: give the second its own gradient ids.
  let n = 0;
  html = html.replace(/\{\{logo\}\}/g, () => (n++ ? logo.replace(/logo-(bg|glow)/g, `logo${n}-$1`) : logo));
  html = html.replace('{{icon}}', `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`);
  html = html.replace('{{sim}}', () => scriptJson(simulatorDoc()));
  const left = html.match(/\{\{[a-z:]+\}\}/);
  if (left) throw new Error(`unfilled placeholder ${left[0]}`);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = build();
  const out = join(here, 'shipped-features.html');
  writeFileSync(out, html);
  console.log(`wrote ${out} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
}
