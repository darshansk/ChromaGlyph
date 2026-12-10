# ChromaGlyph

**ChromaGlyph** is a zero-dependency, multi-colored ASCII animation engine built for **AI agents, terminal CLIs, MCP servers, and React web apps**.

It pairs a headless TypeScript core (`src/core`) that renders 24-bit TrueColor ANSI, SVG, HTML, and plain text in Node.js/Bun/Deno with an interactive browser studio (`src/App.tsx`).

---

## Quickstart (Node / Agent TTY)

```ts
import { createAsciiEngine } from 'chromaglyph';

const engine = createAsciiEngine({
  agentState: 'thinking', // 'idle' | 'thinking' | 'tool_use' | 'streaming' | 'success' | 'error'
  cols: 54,
  rows: 16,
  fps: 24,
  label: 'Planning repository changes...',
});

const timer = setInterval(() => {
  engine.step(1 / 24);
  process.stdout.write(engine.renderAnsi({ cursorHome: true }));
}, 42);

// Transition smoothly as your agent progresses:
engine.setState('tool_use', 'Executing search_files...');
engine.setState('streaming', 'Generating final patch...');
engine.setState('success', 'Completed.');
```

---

## Agent Lifecycle Presets

| State | Shader | Palette | Purpose |
| :--- | :--- | :--- | :--- |
| `idle` | `ocean` | `bioluminescent` | Low-energy standby wave |
| `thinking` | `torus3d` | `aurora` | 3D rotating torus for reasoning phases |
| `tool_use` | `cube3d` | `prism` | 3D solid polyhedron for tool calls |
| `streaming` | `rain` | `phosphor` | Cascading glyph matrix for token output |
| `success` | `galaxy` | `aurora` | Orbital nebula on task completion |
| `error` | `fire` | `infrared` | Thermal flare for warnings and retries |

---

## Tool Calling & MCP Integration

ChromaGlyph ships ready-to-use tool schemas (`AGENT_TOOL_SCHEMAS`) and an execution handler (`executeAgentTool`) compatible with `@google/genai`, OpenAI/Anthropic function calling, and stdio MCP servers.

```ts
import { AGENT_TOOL_SCHEMAS, executeAgentTool } from 'chromaglyph';

// Call directly from an LLM tool-call handler:
const result = executeAgentTool('chromaglyph_agent_indicator', {
  state: 'tool_use',
  format: 'svg', // 'ansi' | 'svg' | 'html' | 'text'
  cols: 48,
  rows: 16,
});
```

### Run as an MCP Server

```json
{
  "mcpServers": {
    "chromaglyph": {
      "command": "npx",
      "args": ["tsx", "examples/mcp-server.ts"]
    }
  }
}
```

---

## CLI Usage

```bash
# Live 24-bit TrueColor terminal animation
npx tsx bin/chromaglyph.ts --shader torus3d --palette aurora --cols 64 --rows 22 --fps 30

# Render an agent state indicator
npx tsx bin/chromaglyph.ts --state thinking --label "Synthesizing plan..."

# Emit a single SVG or ANSI frame for agent markdown/UI embedding
npx tsx bin/chromaglyph.ts --shader galaxy --palette prism --once --format svg > galaxy.svg
```

---

## Repository Structure

```text
├── src/
│   ├── core/                # Zero-dependency headless engine (Node, Bun, Deno, Browser)
│   │   ├── index.ts         # createAsciiEngine, generateFrame, generateSequence
│   │   ├── agentPresets.ts  # Semantic AgentState presets
│   │   ├── agentTools.ts    # Function-calling schemas & executeAgentTool
│   │   ├── shaders.ts       # 10 procedural shaders (plasma, torus3d, cube3d, rain, fire, ocean, galaxy, lissajous, ditherWaves, checkout)
│   │   ├── palettes.ts      # 8 curated multi-color palettes + custom stop interpolation
│   │   ├── exporters.ts     # 24-bit ANSI, TTY cursor-home, SVG, HTML, plain text
│   │   └── types.ts         # Public TypeScript interfaces
│   ├── browser/             # Browser-only canvas renderer, image converter, and WebM exporter
│   └── components/          # Interactive studio & SDK workbench UI
├── bin/
│   └── chromaglyph.ts       # Terminal CLI runner
└── examples/
    ├── agent-spinner.ts     # Multi-phase TTY agent lifecycle demo
    ├── gemini-tool-agent.ts # @google/genai function-calling integration
    └── mcp-server.ts        # Zero-dependency stdio MCP server
```

---

## Build Library Bundle

```bash
npm run build:lib   # Emits ESM bundle + TypeScript declarations into dist-lib/
npm run dev         # Starts the interactive web studio & SDK workbench on port 3000
```

## License

MIT
