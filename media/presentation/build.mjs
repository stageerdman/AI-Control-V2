// Builds media/presentation/shipped-features.html: one self-contained file.
// Inlines Shutter's v2 stills (media/shipped-v2/*.webp), the two clips (media/core-features/*.mp4),
// the shipped feature names and the AI Studio logo into src/shipped-features.src.html.
// The live demo is linked (EXPERIENCE_URL), not embedded.
//   node media/presentation/build.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const media = join(here, '..');
const repo = join(media, '..');

// Where both "Experience it" buttons go (a new tab).
export const EXPERIENCE_URL = 'https://hr.erdman.xyz/portfolio/p/ai-studio/';

// Shutter's v2 shots: media/shipped-v2/shipped_<name>.webp
export const IMAGES = [
  'hero_office_2x', 'sayit_poster', 'finished_review_poster', 'finished_app-running_2x',
  'incharge_access_2x', 'close_crew_2x',
];
// Clips that play once on view: media/core-features/<name>.mp4
export const VIDEOS = ['feature-1-say-it', 'feature-2-team'];

// The real names of the shipped features behind the 65 (content.md, right column of the card tables).
// "Session Control & Stop All" is left out: "session" is a banned word on the page.
export const FEATURE_NAMES = [
  'One-Step Team Building', 'Cast Agent Design Update', 'Visionary & Worlds Agent Pack',
  'Invite Multiple Cast Agents of Same Type', 'Team Rebuilding', 'Agent Description',
  'Agent Description Improvement', 'Safe Agent Delete & Restore', 'Act first, then speak',
  'Orchestrator Whiteboard Tools', 'Revise Tasks on Whiteboard', 'Main Quests & Side Quests', 'Workflows',
  'Honest Task Completion', 'Always Merged', 'No Silent Stuck Tasks', 'Stall Alerts & Task Order',
  'No Endless Review Loops', 'Checklist Item Handoffs', 'Smooth Hand-offs to Pixel',
  "Pixel answers agents' questions", "A reply in an agent's chat can start work", 'Agent Chat History',
  'Folder Access in the Vault', 'Automatic App Data Access for Mac Projects', 'Live Access Sharing',
  'Agents Keep Memory from other Projects', 'Agents Push & Deploy', 'Native Mac Project Builds',
  'Menu Bar Studio & Clean Quit', 'Ready to Test', 'Always-Fresh Mac App',
  'Home Screen: Pinned & Today', 'Project Office Icons', 'AI Credits Tracker', 'Agent Performance',
  'Time estimates', 'Context Window Management', 'Reliable Reports Tray', 'Copy Full Report',
  'Studio Simulator', 'Embeddable Prototype',
];

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;');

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

export function build() {
  let html = readFileSync(join(here, 'src/shipped-features.src.html'), 'utf8');
  for (const name of IMAGES) {
    const b64 = readFileSync(join(media, `shipped-v2/shipped_${name}.webp`)).toString('base64');
    html = html.replaceAll(`{{img:${name}}}`, `data:image/webp;base64,${b64}`);
  }
  for (const name of VIDEOS) {
    const b64 = readFileSync(join(media, `core-features/${name}.mp4`)).toString('base64');
    html = html.replaceAll(`{{vid:${name}}}`, `data:video/mp4;base64,${b64}`);
  }
  // Listed twice so the slow upward scroll loops without a seam.
  const names = FEATURE_NAMES.map((n) => `<li>${escapeHtml(n)}</li>`).join('');
  html = html.replace('{{names}}', names + names);
  const logo = logoSvg();
  // Two copies of the logo on the page: give the second its own gradient ids.
  let n = 0;
  html = html.replace(/\{\{logo\}\}/g, () => (n++ ? logo.replace(/logo-(bg|glow)/g, `logo${n}-$1`) : logo));
  html = html.replace('{{icon}}', `data:image/svg+xml;base64,${Buffer.from(logo).toString('base64')}`);
  html = html.replaceAll('{{experience}}', EXPERIENCE_URL);
  const left = html.match(/\{\{[a-z0-9:_-]+\}\}/);
  if (left) throw new Error(`unfilled placeholder ${left[0]}`);
  return html;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = build();
  const out = join(here, 'shipped-features.html');
  writeFileSync(out, html);
  console.log(`wrote ${out} (${(Buffer.byteLength(html) / 1024).toFixed(0)} KB)`);
}
