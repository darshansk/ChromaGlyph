import { AsciiGrid, EngineSettings } from '../core/types';
import { hexToRgb } from '../core/palettes';

export interface RenderOptions {
  onionGrid?: AsciiGrid | null;
  hoverCell?: { col: number; row: number } | null;
  showGridLines?: boolean;
}

export function getCellDimensions(fontSize: number): { cellW: number; cellH: number } {
  const cellW = Math.max(6, Math.round(fontSize * 0.62 * 10) / 10);
  const cellH = Math.max(10, Math.round(fontSize * 1.18 * 10) / 10);
  return { cellW, cellH };
}

export function renderAsciiGridToCanvas(
  canvas: HTMLCanvasElement,
  grid: AsciiGrid,
  settings: EngineSettings,
  options: RenderOptions = {}
): void {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const { cellW, cellH } = getCellDimensions(settings.fontSize);
  const width = Math.ceil(grid.cols * cellW);
  const height = Math.ceil(grid.rows * cellH);

  if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  }

  ctx.save();
  ctx.scale(dpr, dpr);

  ctx.fillStyle = settings.bgColor || '#07090e';
  ctx.fillRect(0, 0, width, height);

  if (options.showGridLines) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c <= grid.cols; c++) {
      const x = Math.floor(c * cellW) + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    for (let r = 0; r <= grid.rows; r++) {
      const y = Math.floor(r * cellH) + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();
  }

  ctx.font = `600 ${settings.fontSize}px "JetBrains Mono", ui-monospace, monospace`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  if (options.onionGrid && options.onionGrid.cols === grid.cols && options.onionGrid.rows === grid.rows) {
    ctx.save();
    ctx.globalAlpha = 0.24;
    for (let r = 0; r < options.onionGrid.rows; r++) {
      const y = r * cellH + cellH * 0.52;
      for (let c = 0; c < options.onionGrid.cols; c++) {
        const cell = options.onionGrid.cells[r * options.onionGrid.cols + c];
        if (!cell || cell.char === ' ') continue;
        ctx.fillStyle = cell.fg;
        ctx.fillText(cell.char, c * cellW + cellW * 0.5, y);
      }
    }
    ctx.restore();
  }

  ctx.shadowBlur = settings.glow > 0 ? settings.glow : 0;

  const isTintedBg = settings.cellFillMode === 'tinted-bg';
  const isInverted = settings.cellFillMode === 'inverted';

  for (let r = 0; r < grid.rows; r++) {
    const yTop = r * cellH;
    const yMid = yTop + cellH * 0.52;

    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c];
      if (!cell) continue;

      const xLeft = c * cellW;
      const xMid = xLeft + cellW * 0.5;

      if (cell.bg) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = cell.bg;
        ctx.fillRect(xLeft, yTop, Math.ceil(cellW), Math.ceil(cellH));
        if (settings.glow > 0) ctx.shadowBlur = settings.glow;
      } else if (isTintedBg && cell.char !== ' ') {
        const rgb = hexToRgb(cell.fg);
        ctx.shadowBlur = 0;
        ctx.fillStyle = `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.16)`;
        ctx.fillRect(xLeft, yTop, Math.ceil(cellW), Math.ceil(cellH));
        if (settings.glow > 0) ctx.shadowBlur = settings.glow;
      } else if (isInverted && cell.char !== ' ') {
        ctx.shadowBlur = 0;
        ctx.fillStyle = cell.fg;
        ctx.fillRect(xLeft, yTop, Math.ceil(cellW), Math.ceil(cellH));
        ctx.fillStyle = settings.bgColor || '#07090e';
        ctx.fillText(cell.char, xMid, yMid);
        continue;
      }

      if (cell.char === ' ') continue;

      if (settings.glow > 0) {
        ctx.shadowColor = cell.fg;
      }
      ctx.fillStyle = cell.fg;
      ctx.fillText(cell.char, xMid, yMid);
    }
  }

  ctx.shadowBlur = 0;

  if (settings.scanlines) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let y = 0; y < height; y += 3) {
      ctx.fillRect(0, y, width, 1);
    }
  }

  if (
    options.hoverCell &&
    options.hoverCell.col >= 0 &&
    options.hoverCell.col < grid.cols &&
    options.hoverCell.row >= 0 &&
    options.hoverCell.row < grid.rows
  ) {
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(
      options.hoverCell.col * cellW + 0.5,
      options.hoverCell.row * cellH + 0.5,
      cellW - 1,
      cellH - 1
    );
  }

  ctx.restore();
}
