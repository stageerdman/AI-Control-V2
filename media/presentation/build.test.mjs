// node --test media/presentation/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, simulatorDoc, scriptJson, IMAGES } from './build.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const html = build();
const visible = html
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<svg[\s\S]*?<\/svg>/g, '')
  .replace(/<[^>]+>/g, ' ');

test('committed page matches a fresh build', () => {
  const committed = readFileSync(join(here, 'shipped-features.html'), 'utf8');
  assert.equal(committed, html, 'run: node media/presentation/build.mjs');
});

test('self-contained: no outside files or network', () => {
  const page = html.replace(/<script id="sim-src"[\s\S]*?<\/script>/, '').replace(/xmlns="[^"]*"/g, '');
  assert.ok(!/(src|href)="(?!data:|#)/.test(page), 'an outside src/href');
  assert.ok(!/https?:\/\//.test(page), 'a web address');
  for (const name of IMAGES) assert.ok(!html.includes(`{{img:${name}}}`));
});

test('every image has alt text and a fixed size (no layout shift)', () => {
  const imgs = html.match(/<img\b[^>]*>/g);
  assert.equal(imgs.length, IMAGES.length);
  for (const img of imgs) {
    assert.match(img, /\salt="[^"]{20,}"/);
    assert.match(img, /\swidth="\d+"/);
    assert.match(img, /\sheight="\d+"/);
  }
});

test('the content doc, word for word: 4 chapters, 27 cards', () => {
  assert.equal((html.match(/<li class="card">/g) || []).length, 27);
  for (const eyebrow of ['Your team', 'It runs to done', 'Safe by design', 'Always ready'])
    assert.ok(html.includes(`<p class="eyebrow">${eyebrow}</p>`), eyebrow);
  assert.equal((html.match(/Ask once\./g) || []).length, 3); // title, hero, close
  assert.ok(html.includes('data-count="65"'));
  assert.ok(html.includes('And 21 more shipped features'));
});

test('card lines stay under 20 words', () => {
  for (const [, line] of html.matchAll(/<li class="card"><h3>[^<]+<\/h3><p>([^<]+)<\/p><\/li>/g))
    assert.ok(line.split(/\s+/).length < 20, line);
});

test('no banned words in visible copy', () => {
  for (const w of ['agentic', 'orchestration', 'LLM', 'framework', 'autonomous', 'MCP', 'API', 'session', 'worktree'])
    assert.doesNotMatch(visible, new RegExp(`\\b${w}\\b`, 'i'), w);
});

test('one h1, headings in order, every section labelled', () => {
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.equal((html.match(/<section\b/g) || []).length, 8);
  for (const s of html.match(/<section\b[^>]*>/g)) assert.match(s, /aria-(labelledby|label)=/);
});

test('simulator is inlined as safe JSON and round-trips', () => {
  const m = html.match(/<script id="sim-src" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(m);
  assert.doesNotMatch(m[1], /<\/script/i);
  const doc = JSON.parse(m[1]);
  assert.equal(doc, simulatorDoc());
  assert.match(doc, /^<!doctype html>/i);
});

test('scriptJson escapes markup', () => {
  assert.equal(scriptJson('</script><!--'), '"\\u003c/script>\\u003c!--"');
});

test('motion respects reduced-motion', () => {
  assert.match(html, /prefers-reduced-motion: reduce/);
});

test('file stays a reasonable size', () => {
  assert.ok(Buffer.byteLength(html) < 3 * 1024 * 1024);
});
