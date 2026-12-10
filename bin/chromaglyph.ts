#!/usr/bin/env node
import { AGENT_STATE_PRESETS, createAsciiEngine } from '../src/core/index';
import type { AgentState, ShaderId } from '../src/core/types';

function parseArgs(argv: string[]): Record<string, string | boolean> {
  const result: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) {
      result[key] = next;
      i++;
    } else {
      result[key] = true;
    }
  }
  return result;
}

const args = parseArgs(process.argv.slice(2));

if (args.help || args.h) {
  console.log(`ChromaGlyph CLI — Multi-Colored ASCII Animation Engine

Usage:
  npx tsx bin/chromaglyph.ts [options]

Options:
  --shader <id>      plasma | torus3d | cube3d | rain | fire | ocean | galaxy | lissajous | ditherWaves | checkout
  --state <state>    idle | thinking | tool_use | streaming | success | error
  --palette <id>     prism | aurora | solar | bioluminescent | infrared | amber | phosphor | monochrome
  --dither <mode>    none | bayer4 | bayer8
  --cols <n>         Grid columns (default: 64)
  --rows <n>         Grid rows (default: 22)
  --fps <n>          Target FPS (default: 24)
  --label <text>     Optional status line rendered below animation
  --once             Print a single frame and exit
  --format <fmt>     ansi | svg | html | text (for --once mode, default: ansi)
`);
  process.exit(0);
}

const cols = Number(args.cols) || 64;
const rows = Number(args.rows) || 22;
const fps = Number(args.fps) || 24;
const label = typeof args.label === 'string' ? args.label : undefined;

const agentState =
  typeof args.state === 'string' && args.state in AGENT_STATE_PRESETS
    ? (args.state as AgentState)
    : undefined;

const engine = createAsciiEngine({
  shader: typeof args.shader === 'string' ? (args.shader as ShaderId) : undefined,
  agentState,
  paletteId: typeof args.palette === 'string' ? args.palette : undefined,
  ditherMode:
    args.dither === 'bayer4' || args.dither === 'bayer8' ? args.dither : undefined,
  cols,
  rows,
  fps,
  label,
});

if (args.once) {
  engine.step(0.5);
  const format = typeof args.format === 'string' ? args.format : 'ansi';
  if (format === 'svg') {
    process.stdout.write(engine.renderSvg() + '\n');
  } else if (format === 'html') {
    process.stdout.write(engine.renderHtml() + '\n');
  } else if (format === 'text') {
    process.stdout.write(engine.renderText() + '\n');
  } else {
    process.stdout.write(engine.renderAnsi() + '\n');
  }
  process.exit(0);
}

process.stdout.write('\x1b[2J\x1b[?25l');

const cleanup = () => {
  process.stdout.write('\x1b[0m\x1b[?25h\n');
  process.exit(0);
};
process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);

const intervalMs = Math.max(16, Math.round(1000 / fps));
setInterval(() => {
  engine.step(intervalMs / 1000);
  process.stdout.write(engine.renderAnsi({ cursorHome: true }));
}, intervalMs);
