import readline from 'node:readline';
import { AGENT_TOOL_SCHEMAS, executeAgentTool } from '../src/core/index';

/**
 * Minimal zero-dependency stdio MCP (Model Context Protocol) server
 * exposing ChromaGlyph tools to Claude Code, Cursor, or Gemini CLI.
 *
 * Register in mcp config:
 *   "command": "npx", "args": ["tsx", "examples/mcp-server.ts"]
 */
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });

function send(message: Record<string, unknown>) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

rl.on('line', (line) => {
  if (!line.trim()) return;
  let req: { id?: string | number; method?: string; params?: Record<string, unknown> };
  try {
    req = JSON.parse(line);
  } catch {
    return;
  }

  const { id, method, params } = req;

  if (method === 'initialize') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'chromaglyph-mcp', version: '1.0.0' },
      },
    });
    return;
  }

  if (method === 'tools/list') {
    send({
      jsonrpc: '2.0',
      id,
      result: {
        tools: AGENT_TOOL_SCHEMAS.map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: t.parameters,
        })),
      },
    });
    return;
  }

  if (method === 'tools/call') {
    const toolName = String(params?.name ?? '');
    const toolArgs = (params?.arguments ?? {}) as Record<string, unknown>;
    const res = executeAgentTool(toolName, toolArgs);
    send({
      jsonrpc: '2.0',
      id,
      result: {
        isError: !res.ok,
        content: [{ type: 'text', text: res.output }],
      },
    });
  }
});
