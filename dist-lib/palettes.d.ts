import { CharsetPreset, Palette } from './types';
export declare const PALETTES: Palette[];
export declare const CHARSET_PRESETS: CharsetPreset[];
export interface RGB {
    r: number;
    g: number;
    b: number;
}
export declare function hexToRgb(hex: string): RGB;
export declare function rgbToHex(r: number, g: number, b: number): string;
export declare function hslToRgb(h: number, s: number, l: number): RGB;
export declare function rotateHue(rgb: RGB, degrees: number): RGB;
export declare function samplePalette(stops: string[], t: number, hueShift?: number): RGB;
export declare function resolvePaletteStops(paletteId: string, customStops: string[]): string[];
export declare function resolveCharset(charsetId: string, customCharset: string): string;
export declare function bayerThreshold(col: number, row: number, size?: 4 | 8): number;
export declare function applyOrderedDither(lum: number, col: number, row: number, mode?: 'none' | 'bayer4' | 'bayer8', levels?: number): number;
