import { AGENT_STATE_PRESETS } from './agentPresets';
import { exportGridToAnsi, exportGridToHtml, exportGridToPlainText, exportGridToSvg } from './exporters';
import { generateShaderFrame } from './shaders';
import { AgentState, AsciiGrid, EngineSettings, ShaderId } from './types';

export interface AgentToolDeclaration {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<
      string,
      {
        type: string;
        description: string;
        enum?: string[];
      }
    >;
    required: string[];
  };
}

export const AGENT_TOOL_SCHEMAS: AgentToolDeclaration[] = [
  {
    name: 'chromaglyph_render_frame',
    description:
      'Render a single multi-colored ASCII art frame from a procedural shader in ANSI 24-bit TrueColor, SVG, HTML, or plain text.',
    parameters: {
      type: 'object',
      properties: {
        shader: {
          type: 'string',
          description: 'Procedural ASCII shader to render.',
          enum: ['plasma', 'torus3d', 'cube3d', 'rain', 'fire', 'ocean', 'galaxy', 'lissajous', 'ditherWaves', 'checkout'],
        },
        palette: {
          type: 'string',
          description: 'Multi-color palette preset ID.',
          enum: ['prism', 'aurora', 'solar', 'bioluminescent', 'infrared', 'amber', 'phosphor', 'monochrome'],
        },
        format: {
          type: 'string',
          description: 'Output encoding format.',
          enum: ['ansi', 'svg', 'html', 'text'],
        },
        cols: {
          type: 'number',
          description: 'Grid width in characters (16 to 120).',
        },
        rows: {
          type: 'number',
          description: 'Grid height in rows (8 to 48).',
        },
        time: {
          type: 'number',
          description: 'Animation timestamp in seconds.',
        },
      },
      required: ['shader', 'format'],
    },
  },
  {
    name: 'chromaglyph_agent_indicator',
    description:
      'Generate a multi-colored ASCII status animation frame representing an AI agent lifecycle state (idle, thinking, tool_use, streaming, success, error).',
    parameters: {
      type: 'object',
      properties: {
        state: {
          type: 'string',
          description: 'Semantic agent execution state.',
          enum: ['idle', 'thinking', 'tool_use', 'streaming', 'success', 'error'],
        },
        format: {
          type: 'string',
          description: 'Output encoding format.',
          enum: ['ansi', 'svg', 'html', 'text'],
        },
        cols: {
          type: 'number',
          description: 'Grid width in characters.',
        },
        rows: {
          type: 'number',
          description: 'Grid height in rows.',
        },
        label: {
          type: 'string',
          description: 'Optional status caption appended below ANSI output.',
        },
      },
      required: ['state', 'format'],
    },
  },
];

function buildDefaultSettings(overrides: Partial<EngineSettings>): EngineSettings {
  return {
    cols: 48,
    rows: 16,
    fontSize: 14,
    fps: 24,
    speed: 1,
    scale: 1,
    contrast: 1.15,
    hueShift: 0,
    glow: 0,
    scanlines: false,
    mouseReactive: false,
    paletteId: 'prism',
    customStops: ['#0f172a', '#0ea5e9', '#34d399', '#facc15'],
    colorMapping: 'luminance',
    cellFillMode: 'foreground',
    charsetId: 'standard',
    customCharset: ' .:-=+*#%@',
    bgColor: '#07090e',
    ...overrides,
  };
}

function formatGridOutput(
  grid: AsciiGrid,
  format: string,
  settings: EngineSettings,
  label?: string
): string {
  switch (format) {
    case 'svg':
      return exportGridToSvg(grid, settings);
    case 'html':
      return exportGridToHtml(grid, settings);
    case 'text':
      return exportGridToPlainText(grid);
    case 'ansi':
    default:
      return exportGridToAnsi(grid, { label });
  }
}

export function executeAgentTool(
  toolName: string,
  args: Record<string, unknown>
): { ok: boolean; output: string; mimeType: string } {
  const cols = Math.max(16, Math.min(120, Number(args.cols) || 48));
  const rows = Math.max(8, Math.min(48, Number(args.rows) || 16));
  const format = String(args.format || 'ansi');
  const time = Number(args.time) || 1.2;

  if (toolName === 'chromaglyph_render_frame') {
    const shader = (String(args.shader || 'plasma') as ShaderId) || 'plasma';
    const paletteId = String(args.palette || 'prism');
    const settings = buildDefaultSettings({ cols, rows, paletteId });
    const grid = generateShaderFrame(shader, time, 0.04, settings);
    return {
      ok: true,
      output: formatGridOutput(grid, format, settings),
      mimeType:
        format === 'svg'
          ? 'image/svg+xml'
          : format === 'html'
          ? 'text/html'
          : 'text/plain',
    };
  }

  if (toolName === 'chromaglyph_agent_indicator') {
    const state = (String(args.state || 'thinking') as AgentState) || 'thinking';
    const preset = AGENT_STATE_PRESETS[state] ?? AGENT_STATE_PRESETS.thinking;
    const settings = buildDefaultSettings({
      cols,
      rows,
      paletteId: preset.paletteId,
      charsetId: preset.charsetId,
      colorMapping: preset.colorMapping,
      speed: preset.speed,
      scale: preset.scale,
    });
    const grid = generateShaderFrame(preset.shader, time, 0.04, settings);
    const label = typeof args.label === 'string' ? args.label : undefined;
    return {
      ok: true,
      output: formatGridOutput(grid, format, settings, label),
      mimeType:
        format === 'svg'
          ? 'image/svg+xml'
          : format === 'html'
          ? 'text/html'
          : 'text/plain',
    };
  }

  return {
    ok: false,
    output: `Unknown tool: ${toolName}`,
    mimeType: 'text/plain',
  };
}
