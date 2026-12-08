import { AnsiOptions } from './exporters';
import { AgentState, AsciiEngineOptions, AsciiGrid, EngineSettings, ShaderId } from './types';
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
export declare function createAsciiEngine(options?: AsciiEngineOptions): AsciiEngineInstance;
export declare function generateFrame(options?: AsciiEngineOptions & {
    time?: number;
}): AsciiGrid;
export declare function generateSequence(options?: AsciiEngineOptions & {
    frames?: number;
}): string[];
