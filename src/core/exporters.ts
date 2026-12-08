import { AsciiGrid, EngineSettings } from './types';
import { hexToRgb } from './palettes';

export function exportGridToPlainText(grid: AsciiGrid): string {
  const lines: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = '';
    for (let c = 0; c < grid.cols; c++) {
      line += grid.cells[r * grid.cols + c]?.char ?? ' ';
    }
    lines.push(line);
  }
  return lines.join('\n');
}

export interface AnsiOptions {
  cursorHome?: boolean;
  clearScreen?: boolean;
  hideCursor?: boolean;
  label?: string;
}

export function exportGridToAnsi(grid: AsciiGrid, options: AnsiOptions = {}): string {
  const lines: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = '';
    let lastFg = '';
    let lastBg = '';
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c];
      if (!cell) {
        line += ' ';
        continue;
      }
      if (cell.fg !== lastFg) {
        const { r: cr, g: cg, b: cb } = hexToRgb(cell.fg);
        line += `\x1b[38;2;${cr};${cg};${cb}m`;
        lastFg = cell.fg;
      }
      if (cell.bg && cell.bg !== lastBg) {
        const { r: br, g: bg, b: bb } = hexToRgb(cell.bg);
        line += `\x1b[48;2;${br};${bg};${bb}m`;
        lastBg = cell.bg;
      } else if (!cell.bg && lastBg) {
        line += '\x1b[49m';
        lastBg = '';
      }
      line += cell.char;
    }
    line += '\x1b[0m';
    lines.push(line);
  }

  if (options.label) {
    lines.push(`\x1b[38;2;148;163;184m${options.label}\x1b[0m`);
  }

  let prefix = '';
  if (options.hideCursor) prefix += '\x1b[?25l';
  if (options.clearScreen) prefix += '\x1b[2J';
  if (options.cursorHome) prefix += '\x1b[H';

  return prefix + lines.join('\n');
}

function escapeXml(ch: string): string {
  if (ch === '&') return '&amp;';
  if (ch === '<') return '&lt;';
  if (ch === '>') return '&gt;';
  if (ch === '"') return '&quot;';
  return ch;
}

export function exportGridToHtml(grid: AsciiGrid, settings: Pick<EngineSettings, 'bgColor' | 'fontSize'>): string {
  const rowsHtml: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    let rowStr = '';
    let runFg = '';
    let runBg = '';
    let runText = '';

    const flush = () => {
      if (!runText) return;
      const bgStyle = runBg ? `;background:${runBg}` : '';
      rowStr += `<span style="color:${runFg}${bgStyle}">${runText}</span>`;
      runText = '';
    };

    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c] ?? { char: ' ', fg: '#f8fafc' };
      const fg = cell.fg;
      const bg = cell.bg ?? '';
      if (fg !== runFg || bg !== runBg) {
        flush();
        runFg = fg;
        runBg = bg;
      }
      runText += escapeXml(cell.char);
    }
    flush();
    rowsHtml.push(rowStr);
  }

  return `<pre style="background:${settings.bgColor};padding:16px;border-radius:8px;font-family:'JetBrains Mono',monospace;font-size:${settings.fontSize}px;line-height:1.18;overflow:auto;">\n${rowsHtml.join('\n')}\n</pre>`;
}

export function exportGridToSvg(
  grid: AsciiGrid,
  settings: Pick<EngineSettings, 'bgColor' | 'fontSize'>
): string {
  const fontSize = settings.fontSize || 14;
  const cellW = Math.round(fontSize * 0.62 * 10) / 10;
  const cellH = Math.round(fontSize * 1.18 * 10) / 10;
  const width = Math.ceil(grid.cols * cellW) + 16;
  const height = Math.ceil(grid.rows * cellH) + 16;

  const elements: string[] = [];
  for (let r = 0; r < grid.rows; r++) {
    const y = 8 + r * cellH + cellH * 0.78;
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c];
      if (!cell) continue;
      const x = 8 + c * cellW;
      if (cell.bg) {
        elements.push(
          `<rect x="${x.toFixed(1)}" y="${(8 + r * cellH).toFixed(1)}" width="${cellW.toFixed(1)}" height="${cellH.toFixed(1)}" fill="${cell.bg}"/>`
        );
      }
      if (cell.char !== ' ') {
        elements.push(
          `<text x="${(x + cellW * 0.5).toFixed(1)}" y="${y.toFixed(1)}" fill="${cell.fg}" text-anchor="middle">${escapeXml(cell.char)}</text>`
        );
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n  <rect width="100%" height="100%" rx="8" fill="${settings.bgColor}"/>\n  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="${fontSize}" font-weight="600">\n    ${elements.join('\n    ')}\n  </g>\n</svg>`;
}
