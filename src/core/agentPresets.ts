import { AgentState, ColorMappingMode, ShaderId } from './types';

export interface AgentStatePreset {
  state: AgentState;
  label: string;
  description: string;
  shader: ShaderId;
  paletteId: string;
  charsetId: string;
  colorMapping: ColorMappingMode;
  speed: number;
  scale: number;
}

export const AGENT_STATE_PRESETS: Record<AgentState, AgentStatePreset> = {
  idle: {
    state: 'idle',
    label: 'Idle / Ready',
    description: 'Low-energy harmonic wave waiting for user prompt.',
    shader: 'ocean',
    paletteId: 'bioluminescent',
    charsetId: 'braille',
    colorMapping: 'luminance',
    speed: 0.45,
    scale: 0.85,
  },
  thinking: {
    state: 'thinking',
    label: 'Reasoning / Thinking',
    description: 'Swirling 3D torus symbolizing active chain-of-thought.',
    shader: 'torus3d',
    paletteId: 'aurora',
    charsetId: 'standard',
    colorMapping: 'spatial',
    speed: 1.25,
    scale: 1.0,
  },
  tool_use: {
    state: 'tool_use',
    label: 'Tool Execution',
    description: 'Rotating polyhedron & structured computation matrix.',
    shader: 'cube3d',
    paletteId: 'prism',
    charsetId: 'blocks',
    colorMapping: 'luminance',
    speed: 1.5,
    scale: 1.05,
  },
  streaming: {
    state: 'streaming',
    label: 'Token Streaming',
    description: 'High-throughput cascading glyphs during response output.',
    shader: 'rain',
    paletteId: 'phosphor',
    charsetId: 'katakana',
    colorMapping: 'luminance',
    speed: 1.8,
    scale: 1.0,
  },
  success: {
    state: 'success',
    label: 'Task Complete',
    description: 'Radiant orbital nebula signaling verified completion.',
    shader: 'galaxy',
    paletteId: 'aurora',
    charsetId: 'geometric',
    colorMapping: 'radial',
    speed: 0.9,
    scale: 1.1,
  },
  error: {
    state: 'error',
    label: 'Warning / Error',
    description: 'High-contrast thermal flare indicating failure or retry.',
    shader: 'fire',
    paletteId: 'infrared',
    charsetId: 'standard',
    colorMapping: 'luminance',
    speed: 1.65,
    scale: 1.15,
  },
};
