import { AGENT_STATE_PRESETS } from './agentPresets';
import { AnsiOptions, exportGridToAnsi, exportGridToHtml, exportGridToPlainText, exportGridToSvg } from './exporters';
import { createShaderContext, generateShaderFrame, resetShaderState, ShaderContext } from './shaders';
import { AgentState, AsciiEngineOptions, AsciiGrid, EngineSettings, PointerState, ShaderId } from './types';

export * from './types';
export * from './palettes';
export * from './shaders';
export * from './exporters';
export * from './agentPresets';
export * from './agentTools';

export interface AsciiEngineInstance {
  step: (dt?: number) => AsciiGrid;
  getGrid: () => AsciiGrid;
  getSettings: () => EngineSettings;
  setShader: (shader: ShaderId) => void;
  setState: (state: AgentState, label?: string) => void;
  updateSettings: (patch: Partial<EngineSettings>) => void;
  setLabel: (label?: string) => void;
  renderAnsi: (options?: AnsiOptions) => string;
  renderText: () => string;
  renderHtml: () => string;
  renderSvg: () => string;
  renderSequence: (frameCount: number, fps?: number) => string[];
  reset: () => void;
}

export function createAsciiEngine(options: AsciiEngineOptions = {}): AsciiEngineInstance {
  const preset = options.agentState ? AGENT_STATE_PRESETS[options.agentState] : undefined;

  let shader: ShaderId = options.shader ?? preset?.shader ?? 'plasma';
  let label: string | undefined = options.label;
  let time = 0;

  let settings: EngineSettings = {
    cols: options.cols ?? 60,
    rows: options.rows ?? 22,
    fontSize: options.fontSize ?? 14,
    fps: options.fps ?? 24,
    speed: options.speed ?? preset?.speed ?? 1,
    scale: options.scale ?? preset?.scale ?? 1,
    contrast: options.contrast ?? 1.15,
    hueShift: options.hueShift ?? 0,
    glow: 0,
    scanlines: false,
    mouseReactive: false,
    paletteId: options.paletteId ?? preset?.paletteId ?? 'prism',
    customStops: options.customStops ?? ['#0f172a', '#0ea5e9', '#34d399', '#facc15'],
    colorMapping: options.colorMapping ?? preset?.colorMapping ?? 'luminance',
    cellFillMode: options.cellFillMode ?? 'foreground',
    charsetId: options.charsetId ?? preset?.charsetId ?? 'standard',
    customCharset: options.customCharset ?? ' .:-=+*#%@',
    bgColor: options.bgColor ?? '#07090e',
    ditherMode: options.ditherMode ?? 'none',
    checkoutScenario: options.checkoutScenario ?? 'payment',
  };

  const ctx: ShaderContext = createShaderContext();
  const pointer: PointerState = { x: 0.5, y: 0.5, active: false, down: false, pulse: 0 };
  let lastGrid: AsciiGrid = generateShaderFrame(shader, 0, 0.04, settings, pointer, ctx);

  return {
    step(dt = 1 / settings.fps) {
      time += dt;
      lastGrid = generateShaderFrame(shader, time, dt, settings, pointer, ctx);
      return lastGrid;
    },
    getGrid() {
      return lastGrid;
    },
    getSettings() {
      return { ...settings };
    },
    setShader(nextShader: ShaderId) {
      shader = nextShader;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, time, 0.04, settings, pointer, ctx);
    },
    setState(state: AgentState, nextLabel?: string) {
      const p = AGENT_STATE_PRESETS[state];
      if (!p) return;
      shader = p.shader;
      settings = {
        ...settings,
        paletteId: p.paletteId,
        charsetId: p.charsetId,
        colorMapping: p.colorMapping,
        speed: p.speed,
        scale: p.scale,
      };
      if (nextLabel !== undefined) label = nextLabel;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, time, 0.04, settings, pointer, ctx);
    },
    updateSettings(patch: Partial<EngineSettings>) {
      settings = { ...settings, ...patch };
    },
    setLabel(nextLabel?: string) {
      label = nextLabel;
    },
    renderAnsi(ansiOptions: AnsiOptions = {}) {
      return exportGridToAnsi(lastGrid, { label, ...ansiOptions });
    },
    renderText() {
      return exportGridToPlainText(lastGrid);
    },
    renderHtml() {
      return exportGridToHtml(lastGrid, settings);
    },
    renderSvg() {
      return exportGridToSvg(lastGrid, settings);
    },
    renderSequence(frameCount: number, fps = settings.fps) {
      const dt = 1 / Math.max(1, fps);
      const frames: string[] = [];
      for (let i = 0; i < frameCount; i++) {
        time += dt;
        lastGrid = generateShaderFrame(shader, time, dt, settings, pointer, ctx);
        frames.push(exportGridToAnsi(lastGrid, { label }));
      }
      return frames;
    },
    reset() {
      time = 0;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, 0, 0.04, settings, pointer, ctx);
    },
  };
}

export function generateFrame(options: AsciiEngineOptions & { time?: number } = {}): AsciiGrid {
  const engine = createAsciiEngine(options);
  return engine.step(options.time ?? 0.5);
}

export function generateSequence(
  options: AsciiEngineOptions & { frames?: number } = {}
): string[] {
  const engine = createAsciiEngine(options);
  return engine.renderSequence(options.frames ?? 12, options.fps ?? 24);
}
