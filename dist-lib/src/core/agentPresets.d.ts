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
export declare const AGENT_STATE_PRESETS: Record<AgentState, AgentStatePreset>;
