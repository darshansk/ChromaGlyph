import { AsciiCell, AsciiGrid } from '../core/types';

export function createEmptyGrid(cols: number, rows: number, defaultFg = '#38bdf8'): AsciiGrid {
  const cells: AsciiCell[] = new Array(cols * rows);
  for (let i = 0; i < cells.length; i++) {
    cells[i] = { char: ' ', fg: defaultFg };
  }
  return { cols, rows, cells };
}

export function cloneGrid(grid: AsciiGrid): AsciiGrid {
  return {
    cols: grid.cols,
    rows: grid.rows,
    cells: grid.cells.map((cell) => ({ ...cell })),
  };
}

export function resizeGrid(grid: AsciiGrid, newCols: number, newRows: number): AsciiGrid {
  const next = createEmptyGrid(newCols, newRows);
  const copyCols = Math.min(grid.cols, newCols);
  const copyRows = Math.min(grid.rows, newRows);
  for (let r = 0; r < copyRows; r++) {
    for (let c = 0; c < copyCols; c++) {
      next.cells[r * newCols + c] = { ...grid.cells[r * grid.cols + c] };
    }
  }
  return next;
}

export function createSampleSpriteFrames(cols = 64, rows = 26): AsciiGrid[] {
  const frameCount = 12;
  const frames: AsciiGrid[] = [];
  const orbitChars = ['●', '◎', '○', '✦', '✧'];
  const palette = ['#38bdf8', '#22d3ee', '#34d399', '#facc15', '#fb7185', '#a78bfa'];

  for (let f = 0; f < frameCount; f++) {
    const grid = createEmptyGrid(cols, rows);
    const phase = (f / frameCount) * Math.PI * 2;

    const floorRow = rows - 4;
    for (let c = 4; c < cols - 4; c++) {
      const wave = Math.sin(c * 0.25 + phase) > 0 ? '═' : '─';
      grid.cells[floorRow * cols + c] = { char: wave, fg: '#334155' };
    }

    const bx = Math.round(cols * 0.5 + Math.sin(phase) * (cols * 0.24));
    const bounce = Math.abs(Math.sin(phase * 2));
    const by = Math.round(floorRow - 3 - bounce * (rows * 0.45));
    const color = palette[f % palette.length];
    const nextColor = palette[(f + 1) % palette.length];

    const sphereOffsets: Array<[number, number, string, string]> = [
      [0, -2, '▄', color],
      [-1, -1, '█', color],
      [0, -1, '▓', nextColor],
      [1, -1, '█', color],
      [-2, 0, '█', color],
      [-1, 0, '▓', nextColor],
      [0, 0, '░', '#f8fafc'],
      [1, 0, '▓', nextColor],
      [2, 0, '█', color],
      [-1, 1, '▀', color],
      [0, 1, '▀', nextColor],
      [1, 1, '▀', color],
    ];

    for (const [dx, dy, ch, fg] of sphereOffsets) {
      const rr = by + dy;
      const cc = bx + dx;
      if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
        grid.cells[rr * cols + cc] = { char: ch, fg };
      }
    }

    const shadowRadius = Math.max(1, Math.round(3 - bounce * 2));
    for (let dc = -shadowRadius; dc <= shadowRadius; dc++) {
      const sc = bx + dc;
      if (sc >= 4 && sc < cols - 4) {
        grid.cells[(floorRow + 1) * cols + sc] = {
          char: Math.abs(dc) === shadowRadius ? '·' : '░',
          fg: color,
        };
      }
    }

    for (let s = 0; s < 5; s++) {
      const sx = Math.round(((s * 17 + f * 3) % (cols - 12)) + 6);
      const sy = Math.round(((s * 7 + 3) % Math.max(4, floorRow - 6)) + 2);
      const glyph = orbitChars[(s + f) % orbitChars.length];
      grid.cells[sy * cols + sx] = {
        char: glyph,
        fg: palette[(s + f + 2) % palette.length],
      };
    }

    frames.push(grid);
  }

  return frames;
}
