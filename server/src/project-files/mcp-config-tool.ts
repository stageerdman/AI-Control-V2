/* The `write_mcp_config` studio tool: writes `.mcp.json` in the root of the agent's own checkout. Claude Code
   protects that file — in a don't-ask run no allow rule, not even an approving hook, lets the agent write it
   (checked live, Dec 2026) — so the studio writes it for the agent, only where the user approved it. */
import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BridgeTool } from '../room/bridge.ts';

/** Projects whose agents may write their own .mcp.json, by name: the user approved each one. */
export const MCP_CONFIG_PROJECTS: readonly string[] = ['Client Success Manager'];

export const mayWriteMcpConfig = (projectName: string | undefined) =>
  projectName !== undefined && MCP_CONFIG_PROJECTS.includes(projectName);

export class McpConfigError extends Error {}

/** The file's text, checked: valid JSON whose `mcpServers` is an object; kept as the agent wrote it. */
export function checkedMcpConfig(content: unknown): string {
  if (typeof content !== 'string' || !content.trim())
    throw new McpConfigError('`content` must be the JSON text.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    throw new McpConfigError(`.mcp.json must be valid JSON: ${(e as Error).message}`);
  }
  const servers = (parsed as { mcpServers?: unknown } | null)?.mcpServers;
  if (typeof servers !== 'object' || servers === null || Array.isArray(servers))
    throw new McpConfigError('.mcp.json needs an `mcpServers` object.');
  return content.endsWith('\n') ? content : `${content}\n`;
}

/** Writes `<root>/.mcp.json`, nowhere else. */
export function writeMcpConfig(root: string, content: unknown): string {
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory())
    throw new McpConfigError(`Your project folder is missing: ${root}`);
  const file = join(root, '.mcp.json');
  writeFileSync(file, checkedMcpConfig(content));
  return file;
}

export function mcpConfigTool({ root }: { root: string }): BridgeTool {
  return {
    name: 'write_mcp_config',
    description:
      "Create or replace `.mcp.json` in your project's root (your own checkout), e.g. to register an MCP server as its README says. Your file tools can't write that file; this tool can, and only that file. Give the whole file as JSON text with an `mcpServers` object; commit it yourself afterwards.",
    inputSchema: {
      type: 'object',
      properties: { content: { type: 'string', description: 'The whole .mcp.json, as JSON text.' } },
      required: ['content'],
    },
    run: async (a) => {
      const file = writeMcpConfig(root, a.content);
      return `Wrote ${file}. Commit it with git when your change is ready.`;
    },
  };
}
