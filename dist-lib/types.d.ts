export type StudioMode = 'procedural' | 'sdk' | 'frames' | 'media' | 'library';
export type ShaderId = 'plasma' | 'torus3d' | 'cube3d' | 'rain' | 'fire' | 'ocean' | 'galaxy' | 'lissajous' | 'ditherWaves' | 'checkout';
export type DitherMode = 'none' | 'bayer4' | 'bayer8';
export type CheckoutScenario = 'payment' | 'deploy' | 'boarding' | 'provision';
export type AgentState = 'idle' | 'thinking' | 'tool_use' | 'streaming' | 'success' | 'error';
export type ColorMappingMode = 'luminance' | 'spatial' | 'rainbow' | 'radial' | 'banded';
export type CellFillMode = 'foreground' | 'tinted-bg' | 'inverted';
export interface Palette {
    id: string;
    name: string;
    stops: string[];
}
export interface CharsetPreset {
    id: string;
    name: string;
    chars: string;
}
export interface AsciiCell {
    char: string;
    fg: string;
    bg?: string;
}
export interface AsciiGrid {
    cols: number;
    rows: number;
    cells: AsciiCell[];
}
export interface EngineSettings {
    cols: number;
    rows: number;
    fontSize: number;
    fps: number;
    speed: number;
    scale: number;
    contrast: number;
    hueShift: number;
    glow: number;
    scanlines: boolean;
    mouseReactive: boolean;
    paletteId: string;
    customStops: string[];
    colorMapping: ColorMappingMode;
    cellFillMode: CellFillMode;
    charsetId: string;
    customCharset: string;
    bgColor: string;
    ditherMode?: DitherMode;
    checkoutScenario?: CheckoutScenario;
}
export interface PointerState {
    x: number;
    y: number;
    active: boolean;
    down: boolean;
    pulse: number;
}
export interface PaintToolState {
    tool: 'brush' | 'eraser' | 'fill' | 'text' | 'eyedropper';
    char: string;
    fg: string;
    bg: string;
    useBg: boolean;
    brushSize: 1 | 2 | 3;
    onionSkin: boolean;
}
export interface SavedProject {
    id: string;
    name: string;
    updatedAt: number;
    mode: 'procedural' | 'frames' | 'media';
    shaderId: ShaderId;
    settings: EngineSettings;
    frames?: AsciiGrid[];
}
export interface AsciiEngineOptions {
    shader?: ShaderId;
    agentState?: AgentState;
    cols?: number;
    rows?: number;
    fps?: number;
    speed?: number;
    scale?: number;
    contrast?: number;
    hueShift?: number;
    paletteId?: string;
    customStops?: string[];
    colorMapping?: ColorMappingMode;
    cellFillMode?: CellFillMode;
    charsetId?: string;
    customCharset?: string;
    bgColor?: string;
    fontSize?: number;
    label?: string;
    ditherMode?: DitherMode;
    checkoutScenario?: CheckoutScenario;
}
