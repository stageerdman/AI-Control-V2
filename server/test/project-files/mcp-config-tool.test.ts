import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkedMcpConfig,
  mayWriteMcpConfig,
  mcpConfigTool,
  writeMcpConfig,
} from '../../src/project-files/mcp-config-tool.ts';

const SKOOL = JSON.stringify(
  { mcpServers: { skool: { command: 'npx', args: ['--no', 'skool-mcp'] } } },
  null,
  2,
);
let root = '';
afterEach(() => root && rmSync(root, { recursive: true, force: true }));
const fresh = () => (root = mkdtempSync(join(tmpdir(), 'mcp-config-')));

describe('who may write .mcp.json', () => {
  it('only the projects the user approved', () => {
    expect(mayWriteMcpConfig('Client Success Manager')).toBe(true);
    expect(mayWriteMcpConfig('HQ')).toBe(false);
    expect(mayWriteMcpConfig('client success manager')).toBe(false);
    expect(mayWriteMcpConfig(undefined)).toBe(false);
  });
});

describe('checkedMcpConfig', () => {
  it('keeps the text as written, with a final newline', () => {
    expect(checkedMcpConfig(SKOOL)).toBe(`${SKOOL}\n`);
  });
  it.each([
    ['not text', 42, /JSON text/],
    ['empty', '  ', /JSON text/],
    ['broken JSON', '{"mcpServers":', /valid JSON/],
    ['no mcpServers', '{"other":{}}', /mcpServers/],
    ['mcpServers not an object', '{"mcpServers":[]}', /mcpServers/],
    ['null', 'null', /mcpServers/],
  ])('refuses %s', (_, content, why) => {
    expect(() => checkedMcpConfig(content)).toThrow(why);
  });
});

describe('the write_mcp_config tool', () => {
  it('writes .mcp.json in the root and nothing else', async () => {
    fresh();
    const said = await mcpConfigTool({ root }).run({ content: SKOOL, path: '../elsewhere.json' });
    expect(said).toContain(join(root, '.mcp.json'));
    expect(readdirSync(root)).toEqual(['.mcp.json']);
    expect(JSON.parse(readFileSync(join(root, '.mcp.json'), 'utf8'))).toEqual(JSON.parse(SKOOL));
  });
  it('replaces an existing file', () => {
    fresh();
    writeMcpConfig(root, '{"mcpServers":{}}');
    writeMcpConfig(root, SKOOL);
    expect(readFileSync(join(root, '.mcp.json'), 'utf8')).toBe(`${SKOOL}\n`);
  });
  it('writes nothing when the content is refused or the folder is gone', () => {
    fresh();
    expect(() => writeMcpConfig(root, 'nope')).toThrow(/valid JSON/);
    expect(existsSync(join(root, '.mcp.json'))).toBe(false);
    expect(() => writeMcpConfig(join(root, 'missing'), SKOOL)).toThrow(/missing/);
  });
});
