import { AsciiGrid, EngineSettings } from './types';
export declare function exportGridToPlainText(grid: AsciiGrid): string;
export interface AnsiOptions {
    cursorHome?: boolean;
    clearScreen?: boolean;
    hideCursor?: boolean;
    label?: string;
}
export declare function exportGridToAnsi(grid: AsciiGrid, options?: AnsiOptions): string;
export declare function exportGridToHtml(grid: AsciiGrid, settings: Pick<EngineSettings, 'bgColor' | 'fontSize'>): string;
export declare function exportGridToSvg(grid: AsciiGrid, settings: Pick<EngineSettings, 'bgColor' | 'fontSize'>): string;
