import { AsciiGrid, EngineSettings, PointerState, ShaderId } from './types';
export interface ShaderMeta {
    id: ShaderId;
    name: string;
    description: string;
}
export declare const SHADER_CATALOG: ShaderMeta[];
interface RainDrop {
    y: number;
    speed: number;
    length: number;
    hueOffset: number;
    seed: number;
}
export interface ShaderContext {
    rainCols: RainDrop[];
    fireBuffer: Float32Array;
    fireCols: number;
    fireRows: number;
}
export declare function createShaderContext(): ShaderContext;
export declare function resetShaderState(ctx?: ShaderContext): void;
export declare function generateShaderFrame(shaderId: ShaderId, time: number, dt: number, settings: EngineSettings, pointer?: PointerState, ctx?: ShaderContext): AsciiGrid;
export {};
