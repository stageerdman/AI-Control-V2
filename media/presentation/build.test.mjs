// node --test media/presentation/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, EXPERIENCE_URL, IMAGES, VIDEOS, FEATURE_NAMES } from './build.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const html = build();
const visible = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<svg[\s\S]*?<\/svg>/g, '')
  .replace(/<[^>]+>/g, ' ');
const proofLines = [...html.matchAll(/<li><strong>([^<]+)<\/strong> ([^<]+)<\/li>/g)];

test('committed page matches a fresh build', () => {
  const committed = readFileSync(join(here, 'shipped-features.html'), 'utf8');
  assert.equal(committed, html, 'run: node media/presentation/build.mjs');
});

test('self-contained: no outside files or network', () => {
  // The only web address is the "Experience it" link; everything else is inline.
  const page = html.replaceAll(` href="${EXPERIENCE_URL}"`, '').replace(/xmlns="[^"]*"/g, '');
  assert.ok(!/(src|href|poster)="(?!data:|#)/.test(page), 'an outside src/href/poster');
  assert.ok(!/https?:\/\//.test(page), 'a web address');
  for (const name of IMAGES) assert.ok(!html.includes(`{{img:${name}}}`));
  for (const name of VIDEOS) assert.ok(!html.includes(`{{vid:${name}}}`));
});

test('every image has alt text and a fixed size (no layout shift)', () => {
  const imgs = html.match(/<img\b[^>]*>/g);
  assert.equal(imgs.length, 4); // hero, app running, key cabinet, crew
  for (const img of imgs) {
    assert.match(img, /\salt="[^"]{20,}"/);
    assert.match(img, /\swidth="\d+"/);
    assert.match(img, /\sheight="\d+"/);
  }
});

test('clips: inlined mp4, muted, inline, play once, poster, label, fixed size', () => {
  const vids = html.match(/<video\b[^>]*>/g);
  assert.equal(vids.length, VIDEOS.length);
  for (const v of vids) {
    assert.match(v, /\ssrc="data:video\/mp4;base64,/);
    assert.match(v, /\sposter="data:image\/webp;base64,/);
    assert.match(v, /\smuted\b/);
    assert.match(v, /\splaysinline\b/);
    assert.match(v, /\sdata-once\b/);
    assert.doesNotMatch(v, /\s(autoplay|loop|controls)\b/);
    assert.match(v, /\saria-label="[^"]{20,}"/);
    assert.match(v, /\swidth="\d+"/);
    assert.match(v, /\sheight="\d+"/);
  }
  // Every v2 still is used: 4 as images, 2 as posters.
  assert.equal(IMAGES.length, 6);
});

test('the v2 story, word for word: 7 sections, 3 acts, 9 proof lines', () => {
  for (const eyebrow of ['Say it', 'Finished', 'In charge'])
    assert.ok(html.includes(`<p class="eyebrow">${eyebrow}</p>`), eyebrow);
  assert.equal((html.match(/<ul class="proof\b/g) || []).length, 3);
  assert.equal(proofLines.length, 9);
  for (const h of ['One sentence. A whole plan.', 'Nothing ships unchecked.', 'Powerful. Never reckless.', 'Your turn.'])
    assert.ok(html.includes(h), h);
  // Two lines that never break mid-phrase.
  assert.match(html, /<span>You stop prompting\.<\/span> <span>You start <span class="warm">directing\.<\/span><\/span>/);
  assert.equal((html.match(/Ask once\./g) || []).length, 3); // title, hero, close
  assert.ok(html.includes('data-count="65"'));
  assert.ok(html.includes('AI Studio built them itself, with its own team.'));
  assert.ok(html.includes('Your team is ready when you are.'));
  assert.doesNotMatch(html, /And 21 more/i);
  assert.doesNotMatch(html, /28% leaner/);
  assert.doesNotMatch(html, /class="card"/);
});

test('headlines under 8 words, support and proof lines under 18', () => {
  const words = (s) => s.replace(/<[^>]+>/g, '').trim().split(/\s+/).length;
  for (const [, h] of html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/g)) assert.ok(words(h) < 8, h);
  for (const [, p] of html.matchAll(/<p class="lede[^"]*">([\s\S]*?)<\/p>/g)) assert.ok(words(p) < 18, p);
  for (const [, , line] of proofLines) assert.ok(words(line) < 18, line);
});

test('no banned words in visible copy', () => {
  for (const w of ['agentic', 'orchestration', 'LLM', 'framework', 'autonomous', 'MCP', 'API', 'session', 'worktree', 'token', 'main branch'])
    assert.doesNotMatch(visible, new RegExp(`\\b${w}\\b`, 'i'), w);
  assert.doesNotMatch(html, /Merlin/i);
});

test('rising motes: one fixed, hidden, click-through layer using the app\'s rules', () => {
  assert.match(html, /<div class="sky-motes" id="motes" aria-hidden="true"><\/div>/);
  assert.match(html, /\.sky-motes \{[^}]*position: fixed;[^}]*pointer-events: none;[^}]*z-index: 0;/);
  assert.match(html, /radial-gradient\(circle, rgba\(255,224,160,\.9\), rgba\(255,224,160,0\)\); opacity: \.5;/);
  assert.match(html, /@keyframes drift \{ 0% \{ transform: translateY\(20px\); \} 100% \{ transform: translateY\(-120vh\); \} \}/);
  assert.match(html, /main \{ position: relative; z-index: 1; \}/);
  assert.match(html, /reduce \? 12 : \(.*\? 18 : 40\)/);
});

test('feature names behind the 65 are real, hidden from readers and loop', () => {
  const m = html.match(/<div class="names" aria-hidden="true">\s*<ul>([\s\S]*?)<\/ul>/);
  assert.ok(m);
  const names = [...m[1].matchAll(/<li>([^<]+)<\/li>/g)].map((x) => x[1]);
  assert.equal(names.length, FEATURE_NAMES.length * 2);
  assert.ok(names.includes('Always Merged') && names.includes('Ready to Test'));
});

test('one h1, headings in order, every section labelled', () => {
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.equal((html.match(/<section\b/g) || []).length, 8); // 7 story sections; #6 is proof + your turn
  for (const s of html.match(/<section\b[^>]*>/g)) assert.match(s, /aria-(labelledby|label)=/);
});

test('two "Experience it" buttons, top and end, open the demo in a new tab', () => {
  assert.equal(EXPERIENCE_URL, 'https://hr.erdman.xyz/portfolio/p/ai-studio/');
  const ctas = [...html.matchAll(/<a class="cta"([^>]*)>([\s\S]*?)<\/a>/g)];
  assert.equal(ctas.length, 2);
  for (const [, attrs, label] of ctas) {
    assert.ok(attrs.includes(` href="${EXPERIENCE_URL}"`));
    assert.match(attrs, /\starget="_blank"/);
    assert.match(attrs, /\srel="noopener"/);
    assert.match(label, /^Experience it /);
    assert.match(label, /<span class="sr"> \(opens in a new tab\)<\/span>/);
  }
  // One in the hero, one in "Your turn."
  const hero = html.match(/<section class="hero"[\s\S]*?<\/section>/)[0];
  const tryIt = html.match(/<section class="try"[\s\S]*?<\/section>/)[0];
  assert.ok(hero.includes('class="cta"') && tryIt.includes('class="cta"'));
});

test('the prototype is no longer embedded', () => {
  assert.doesNotMatch(html, /<iframe|srcdoc|sim-src|id="sim"/);
});

test('motion respects reduced-motion', () => {
  assert.match(html, /@media \(prefers-reduced-motion: reduce\) \{\s*\.mote, \.names ul \{ animation: none; \}/);
  assert.match(html, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
});

test('file stays a reasonable size', () => {
  assert.ok(Buffer.byteLength(html) < 8 * 1024 * 1024);
});
