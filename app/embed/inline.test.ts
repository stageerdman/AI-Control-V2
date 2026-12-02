import { describe, expect, it } from 'vitest';
// @ts-expect-error plain .mjs build script without types
import { attr, exampleHost, inline, snippet } from '../scripts/embed/inline.mjs';

const built = `<!doctype html><html><head><title>t</title>
<script type="module" crossorigin src="../assets/index.js"></script>
<link rel="stylesheet" crossorigin href="../assets/style.css">
</head><body><div id="root"></div></body></html>`;
const files: Record<string, string> = {
  '../assets/index.js': 'console.log("</script>")',
  '../assets/style.css': 'body{color:red}/*</style>*/',
};

describe('inline', () => {
  it('folds the one script and stylesheet into the page, script last in body', () => {
    const page: string = inline(built, (href: string) => files[href]);
    expect(page).not.toMatch(/src="|href="/);
    expect(page).toContain('<style>body{color:red}/*<\\/style>*/</style>\n</head>');
    expect(page).toMatch(/<div id="root"><\/div><script type="module">console\.log\("<\\\/script>"\)<\/script>\n<\/body>/);
  });

  it('refuses a build with a file reference left over', () => {
    const extra = built.replace('<title>', '<link rel="icon" href="x.png"><title>');
    expect(() => inline(extra, (href: string) => files[href])).toThrow(/file reference/);
  });

  it('refuses a build without exactly one script', () => {
    expect(() => inline('<html><head></head><body></body></html>', () => '')).toThrow(/one script/);
  });
});

describe('snippet', () => {
  it('holds the page escaped in a sandboxed srcdoc iframe at the design size', () => {
    const snip: string = snippet('<p class="a">"x" & y</p>');
    expect(snip).toContain('srcdoc="<p class=&quot;a&quot;>&quot;x&quot; &amp; y</p>"');
    expect(snip).toContain('sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"');
    expect(snip).not.toContain('allow-same-origin');
    expect(snip).toContain('width:1280px;height:800px');
    expect(snip).toContain('aspect-ratio:1280/800');
  });

  it('escapes attributes', () => {
    expect(attr('a"b&c')).toBe('a&quot;b&amp;c');
  });

  it('example host shows both ways', () => {
    const host: string = exampleHost('<!--SNIP-->');
    expect(host).toContain('src="ai-studio-prototype.html"');
    expect(host).toContain('<!--SNIP-->');
  });
});
