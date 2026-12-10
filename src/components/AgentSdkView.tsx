import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Play, Terminal } from 'lucide-react';
import {
  AGENT_STATE_PRESETS,
  AGENT_TOOL_SCHEMAS,
  AgentState,
  createAsciiEngine,
  EngineSettings,
  executeAgentTool,
  ShaderId,
} from '../core/index';
import { renderAsciiGridToCanvas } from '../browser/canvasRenderer';
import { downloadTextFile } from '../browser/browserExporters';

interface AgentSdkViewProps {
  settings: EngineSettings;
  shaderId: ShaderId;
  onApplyAgentState: (state: AgentState) => void;
}

type SnippetTab = 'node' | 'tools' | 'mcp' | 'cli';

const AGENT_STATES: AgentState[] = ['idle', 'thinking', 'tool_use', 'streaming', 'success', 'error'];

const PROMO_ASSETS = [
  {
    slug: '01-torus-thinking',
    title: '3D Torus · Aurora',
    description: 'Z-buffered 3D rotating torus mapped to the Aurora Borealis spectrum.',
  },
  {
    slug: '02-plasma-prism',
    title: 'Chromatic Plasma · Blocks',
    description: 'Multi-octave sine interference rendered with shaded block glyphs.',
  },
  {
    slug: '03-digital-rain-streaming',
    title: 'Digital Rain · Bioluminescent',
    description: 'Cascading TrueColor glyph streams with bright leading heads.',
  },
  {
    slug: '04-spiral-nebula-infrared',
    title: 'Spiral Nebula · Infrared',
    description: 'Logarithmic starfield arms rendered in geometric symbols.',
  },
  {
    slug: '05-dither-waves',
    title: 'Dither Waves · Aurora',
    description: 'Domain-warped FBM wave contours with 8×8 Bayer ordered dithering.',
  },
  {
    slug: '06-dither-checkout',
    title: 'Dither Checkout · Aurora',
    description: 'Form submission & confirmation card with an in-card Bayer dither wave indicator.',
  },
  {
    slug: '07-dither-checkout-deploy',
    title: 'Dither Deploy · Spectrum Prism',
    description: 'Production release card transitioning via an in-card 8×8 Bayer dither wave.',
  },
  {
    slug: '08-dither-checkout-pass',
    title: 'Dither Boarding Pass · Solar Flare',
    description: 'Flight boarding pass issuance with 4×4 Bayer geometric star dithering.',
  },
  {
    slug: '09-dither-checkout-api',
    title: 'Dither Cloud Vault · Infrared',
    description: 'API key provisioning card with classic ASCII density Bayer wave sweep.',
  },
];

export function AgentSdkView({ settings, shaderId, onApplyAgentState }: AgentSdkViewProps) {
  const [activeState, setActiveState] = useState<AgentState>('thinking');
  const [autoCycle, setAutoCycle] = useState<boolean>(false);
  const [snippetTab, setSnippetTab] = useState<SnippetTab>('node');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toolFormat, setToolFormat] = useState<'svg' | 'ansi' | 'html'>('svg');
  const [toolPreview, setToolPreview] = useState<string>('');
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);

  // Live animated agent indicator canvas
  useEffect(() => {
    const preset = AGENT_STATE_PRESETS[activeState];
    const engine = createAsciiEngine({
      agentState: activeState,
      cols: 46,
      rows: 14,
      fps: 24,
      fontSize: 13,
      bgColor: settings.bgColor,
    });

    const previewSettings: EngineSettings = {
      ...settings,
      cols: 46,
      rows: 14,
      fontSize: 13,
      paletteId: preset.paletteId,
      charsetId: preset.charsetId,
      colorMapping: preset.colorMapping,
      speed: preset.speed,
      scale: preset.scale,
      glow: 4,
    };

    let rafId = 0;
    let lastTime = performance.now();
    let acc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      acc += dt;
      if (acc >= 1 / 24) {
        const grid = engine.step(acc);
        acc = 0;
        if (previewCanvasRef.current) {
          renderAsciiGridToCanvas(previewCanvasRef.current, grid, previewSettings);
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeState, settings]);

  // Optional auto-cycle demo through agent workflow
  useEffect(() => {
    if (!autoCycle) return;
    const sequence: AgentState[] = ['idle', 'thinking', 'tool_use', 'streaming', 'success'];
    const timer = window.setInterval(() => {
      setActiveState((prev) => {
        const idx = sequence.indexOf(prev);
        return sequence[(idx + 1) % sequence.length];
      });
    }, 2000);
    return () => window.clearInterval(timer);
  }, [autoCycle]);

  // Run live tool execution preview
  useEffect(() => {
    const res = executeAgentTool('chromaglyph_agent_indicator', {
      state: activeState,
      format: toolFormat,
      cols: 40,
      rows: 12,
      label: AGENT_STATE_PRESETS[activeState].label,
    });
    setToolPreview(res.output);
  }, [activeState, toolFormat]);

  const currentPreset = AGENT_STATE_PRESETS[activeState];

  const snippets: Record<SnippetTab, string> = {
    node: `import { createAsciiEngine } from 'chromaglyph';

const engine = createAsciiEngine({
  shader: '${shaderId}',
  paletteId: '${settings.paletteId}',
  charsetId: '${settings.charsetId}',
  colorMapping: '${settings.colorMapping}',${
    settings.ditherMode && settings.ditherMode !== 'none'
      ? `\n  ditherMode: '${settings.ditherMode}',`
      : ''
  }
  cols: ${settings.cols},
  rows: ${settings.rows},
  fps: ${settings.fps},
  speed: ${settings.speed},
});

// Stream 24-bit TrueColor ANSI frames to an agent terminal
setInterval(() => {
  engine.step(1 / ${settings.fps});
  process.stdout.write(engine.renderAnsi({ cursorHome: true }));
}, ${Math.round(1000 / Math.max(1, settings.fps))});

// Or switch by semantic agent state:
engine.setState('${activeState}', '${currentPreset.label}');`,

    tools: `import { AGENT_TOOL_SCHEMAS, executeAgentTool } from 'chromaglyph';

// 1. Register AGENT_TOOL_SCHEMAS with Gemini, OpenAI, or Anthropic
// 2. Dispatch tool calls in your agent loop:
const result = executeAgentTool('chromaglyph_agent_indicator', {
  state: '${activeState}',
  format: '${toolFormat}',
  cols: 44,
  rows: 14,
  label: '${currentPreset.label}',
});

if (result.ok) {
  console.log(result.output);
}`,

    mcp: `// Add to Claude Code, Cursor, or Gemini CLI MCP config:
{
  "mcpServers": {
    "chromaglyph": {
      "command": "npx",
      "args": ["tsx", "examples/mcp-server.ts"]
    }
  }
}

// Exposed MCP Tools:
// - chromaglyph_render_frame(shader, palette, format, cols, rows)
// - chromaglyph_agent_indicator(state, format, cols, rows, label)`,

    cli: `# Live 24-bit ANSI terminal animation using your current studio settings
npx tsx bin/chromaglyph.ts \\
  --shader ${shaderId} \\
  --palette ${settings.paletteId} \\
  --cols ${settings.cols} \\
  --rows ${settings.rows} \\
  --fps ${settings.fps}

# Or run the semantic agent lifecycle preset directly
npx tsx bin/chromaglyph.ts --state ${activeState} --label "${currentPreset.label}"`,
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      downloadTextFile(text, `chromaglyph-${id}.txt`);
    }
  };

  return (
    <div className="flex-1 min-w-0 overflow-y-auto bg-[#0B0E14] p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header section */}
        <div className="flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-100">
              Agent SDK & Repository
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
              Zero-dependency headless ASCII animation core for terminal agents, MCP servers, and
              LLM tool calls. Runs identically in Node.js, Bun, Deno, and browsers.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  JSON.stringify(AGENT_TOOL_SCHEMAS, null, 2),
                  'chromaglyph-tool-schemas.json',
                  'application/json'
                )
              }
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-[#121721] hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-sky-400" />
              <span>Download Tool Schemas</span>
            </button>
          </div>
        </div>

        {/* Agent Lifecycle Simulator + Live Code */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch">
          {/* Left: Interactive Agent State Simulator */}
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121721] p-5 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">Agent State Presets</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Trigger semantic states with <code className="text-sky-300">engine.setState()</code>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAutoCycle((c) => !c)}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  autoCycle
                    ? 'bg-sky-400 text-slate-950'
                    : 'border border-slate-700 bg-[#0B0E14] text-slate-300 hover:bg-slate-800'
                }`}
              >
                <Play className="h-3 w-3" />
                <span>{autoCycle ? 'Cycling' : 'Cycle Loop'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {AGENT_STATES.map((st) => {
                const active = activeState === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setAutoCycle(false);
                      setActiveState(st);
                    }}
                    className={`rounded-md px-2.5 py-2 text-xs font-mono transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/60'
                        : 'bg-[#0B0E14] border border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-slate-800 bg-[#07090e] p-3 flex items-center justify-center overflow-hidden">
              <canvas ref={previewCanvasRef} className="block max-w-full rounded" />
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-200">{currentPreset.label}</div>
                <div className="truncate text-[11px] text-slate-400">
                  {currentPreset.shader} · {currentPreset.paletteId} · {currentPreset.speed}×
                </div>
              </div>
              <button
                type="button"
                onClick={() => onApplyAgentState(activeState)}
                className="rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                Load in Playground
              </button>
            </div>
          </div>

          {/* Right: SDK Code Generator */}
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#121721] p-5 flex flex-col">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-1 rounded-lg bg-[#0B0E14] p-1 border border-slate-800">
                {(
                  [
                    { id: 'node', label: 'Node / Agent' },
                    { id: 'tools', label: 'Tool Calling' },
                    { id: 'mcp', label: 'MCP Server' },
                    { id: 'cli', label: 'CLI' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSnippetTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      snippetTab === tab.id
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => handleCopy(`snippet-${snippetTab}`, snippets[snippetTab])}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
              >
                {copiedId === `snippet-${snippetTab}` ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span>{copiedId === `snippet-${snippetTab}` ? 'Copied' : 'Copy Code'}</span>
              </button>
            </div>

            <pre className="mt-4 flex-1 overflow-auto rounded-lg border border-slate-800 bg-[#07090e] p-4 font-mono text-xs leading-relaxed text-slate-200">
              <code>{snippets[snippetTab]}</code>
            </pre>
          </div>
        </div>

        {/* Live Tool Output Inspector & Repository Modules */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#121721] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-100">
                  Live Tool Execution Output
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Output from <code className="text-sky-300">executeAgentTool(&apos;chromaglyph_agent_indicator&apos;)</code>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0E14] p-0.5">
                  {(['svg', 'ansi', 'html'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setToolFormat(fmt)}
                      className={`rounded px-2.5 py-1 text-[11px] font-mono uppercase transition-colors ${
                        toolFormat === fmt
                          ? 'bg-slate-800 text-sky-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('tool-output', toolPreview)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 transition-colors"
                >
                  {copiedId === 'tool-output' ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                  )}
                </button>
              </div>
            </div>

            <pre className="h-52 overflow-auto rounded-lg border border-slate-800 bg-[#07090e] p-3 font-mono text-[11px] leading-snug text-slate-300">
              <code>{toolPreview}</code>
            </pre>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#121721] p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-sky-400" />
              <h2 className="text-sm font-semibold text-slate-100">Repository Package Map</h2>
            </div>

            <div className="divide-y divide-slate-800/80 text-xs">
              {[
                {
                  path: 'src/core/index.ts',
                  desc: 'Headless engine API: createAsciiEngine, generateFrame, generateSequence',
                },
                {
                  path: 'src/core/agentPresets.ts',
                  desc: 'Semantic presets for idle, thinking, tool_use, streaming, success, error',
                },
                {
                  path: 'src/core/agentTools.ts',
                  desc: 'JSON Schemas & executeAgentTool handler for Gemini / OpenAI / MCP',
                },
                {
                  path: 'src/core/exporters.ts',
                  desc: 'Zero-DOM 24-bit ANSI, TTY cursor-home, SVG, HTML, and text serializers',
                },
                {
                  path: 'bin/chromaglyph.ts',
                  desc: 'Standalone CLI runner supporting live TTY streaming and --once output',
                },
                {
                  path: 'examples/mcp-server.ts',
                  desc: 'Zero-dependency stdio MCP server for Claude Code, Cursor & Gemini CLI',
                },
              ].map((item) => (
                <div key={item.path} className="py-2.5 first:pt-1 last:pb-1">
                  <div className="font-mono font-medium text-sky-300">{item.path}</div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{item.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Twitter / X Promo Media Kit */}
        <div className="rounded-xl border border-slate-800 bg-[#121721] p-5 space-y-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Social Media Kit (1280 × 720 · Twitter/X Ready)
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                ChromaGlyph shader & Dither Checkout animations rendered directly from the headless core.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  'tweet-copy',
                  'Built ChromaGlyph — a zero-dependency multi-colored ASCII animation engine for AI agents, terminal CLIs, MCP servers, and React apps.\n\nSupports 24-bit TrueColor ANSI, SVG, HTML, WebM/MP4, and semantic agent states (thinking, tool_use, streaming).'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              {copiedId === 'tweet-copy' ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-sky-400" />
              )}
              <span>{copiedId === 'tweet-copy' ? 'Copied Caption' : 'Copy Post Caption'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {PROMO_ASSETS.map((asset) => (
              <div
                key={asset.slug}
                className="rounded-lg border border-slate-800 bg-[#0B0E14] overflow-hidden flex flex-col"
              >
                <div className="aspect-video w-full bg-[#07090e] overflow-hidden">
                  <video
                    src={`/promo/${asset.slug}.mp4`}
                    poster={`/promo/${asset.slug}.png`}
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-4 flex flex-col gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-100">{asset.title}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{asset.description}</div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['mp4', 'gif', 'png', 'svg'] as const).map((ext) => (
                      <a
                        key={ext}
                        href={`/promo/${asset.slug}.${ext}`}
                        download={`${asset.slug}.${ext}`}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#121721] hover:bg-slate-800 px-2.5 py-1.5 text-[11px] font-mono uppercase text-slate-200 transition-colors"
                      >
                        <Download className="h-3 w-3 text-sky-400" />
                        <span>{ext}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
