import { createAsciiEngine } from '../src/core/index';

/**
 * Example: Live terminal TTY animation synced to an AI agent's execution phases.
 * Run with: npx tsx examples/agent-spinner.ts
 */
async function runAgentWorkflow() {
  const engine = createAsciiEngine({
    agentState: 'thinking',
    cols: 54,
    rows: 16,
    fps: 24,
    label: 'Agent thinking: planning repository edits...',
  });

  process.stdout.write('\x1b[2J\x1b[?25l');

  const timer = setInterval(() => {
    engine.step(1 / 24);
    process.stdout.write(engine.renderAnsi({ cursorHome: true }));
  }, 42);

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  try {
    await sleep(2200);
    engine.setState('tool_use', 'Running tool: search_codebase("chromaglyph")');
    await sleep(2200);
    engine.setState('streaming', 'Streaming response tokens to stdout...');
    await sleep(2200);
    engine.setState('success', 'Done. Updated 4 files cleanly.');
    await sleep(1600);
  } finally {
    clearInterval(timer);
    process.stdout.write('\x1b[0m\x1b[?25h\n');
  }
}

runAgentWorkflow().catch((err) => {
  process.stdout.write('\x1b[0m\x1b[?25h\n');
  console.error(err);
  process.exit(1);
});
