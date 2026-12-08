import { AsciiCell, AsciiGrid, EngineSettings, PointerState, ShaderId } from './types';
import { hslToRgb, resolveCharset, resolvePaletteStops, rgbToHex, samplePalette } from './palettes';

export interface ShaderMeta {
  id: ShaderId;
  name: string;
  description: string;
}

export const SHADER_CATALOG: ShaderMeta[] = [
  {
    id: 'plasma',
    name: 'Chromatic Plasma',
    description: 'Multi-octave harmonic sine interference with smooth spectrum cycling.',
  },
  {
    id: 'torus3d',
    name: '3D Torus Knot',
    description: 'Z-buffered 3D rotating torus with surface-normal illumination.',
  },
  {
    id: 'cube3d',
    name: '3D Polyhedron',
    description: 'Rotating 3D solid cube with depth-shaded faces and bright edges.',
  },
  {
    id: 'rain',
    name: 'Digital Rain',
    description: 'Multi-hue cascading glyph streams with luminous leading heads.',
  },
  {
    id: 'fire',
    name: 'Volumetric Fire',
    description: 'Turbulent rising heat field with ember sparks and thermal gradient.',
  },
  {
    id: 'ocean',
    name: 'Harmonic Waves',
    description: 'Layered radial and linear wave interference with crest foam.',
  },
  {
    id: 'galaxy',
    name: 'Spiral Nebula',
    description: 'Rotating logarithmic starfield arms with radial core glow.',
  },
  {
    id: 'lissajous',
    name: 'Lissajous Ribbon',
    description: 'Phase-modulated harmonic curves with decaying phosphor trails.',
  },
];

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

export function createShaderContext(): ShaderContext {
  return {
    rainCols: [],
    fireBuffer: new Float32Array(0),
    fireCols: 0,
    fireRows: 0,
  };
}

const defaultShaderContext = createShaderContext();

export function resetShaderState(ctx: ShaderContext = defaultShaderContext): void {
  ctx.rainCols = [];
  ctx.fireBuffer = new Float32Array(0);
  ctx.fireCols = 0;
  ctx.fireRows = 0;
}

function mapColor(
  lum: number,
  nx: number,
  ny: number,
  t: number,
  settings: EngineSettings,
  stops: string[]
): string {
  const mapping = settings.colorMapping;
  let sampleT = lum;

  if (mapping === 'spatial') {
    sampleT = (nx * 0.6 + ny * 0.4 + Math.sin(t * 0.4) * 0.15 + 1) % 1;
    const rgb = samplePalette(stops, sampleT, settings.hueShift);
    const boost = 0.35 + lum * 0.75;
    return rgbToHex(rgb.r * boost, rgb.g * boost, rgb.b * boost);
  }

  if (mapping === 'radial') {
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 1.45);
    sampleT = (1 - dist * 0.75 + lum * 0.35) % 1;
    const rgb = samplePalette(stops, Math.max(0, Math.min(1, sampleT)), settings.hueShift);
    const boost = 0.28 + lum * 0.82;
    return rgbToHex(rgb.r * boost, rgb.g * boost, rgb.b * boost);
  }

  if (mapping === 'rainbow') {
    const hue = (nx * 180 + ny * 120 + t * 45 + lum * 90 + settings.hueShift) % 360;
    const light = Math.max(0.12, Math.min(0.76, 0.14 + lum * 0.62));
    const rgb = hslToRgb(hue, 0.88, light);
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  }

  if (mapping === 'banded') {
    const band = Math.floor(lum * stops.length) / Math.max(1, stops.length - 1);
    const rgb = samplePalette(stops, band, settings.hueShift);
    return rgbToHex(rgb.r, rgb.g, rgb.b);
  }

  const rgb = samplePalette(stops, lum, settings.hueShift);
  return rgbToHex(rgb.r, rgb.g, rgb.b);
}

function applyContrast(val: number, contrast: number): number {
  const centered = (val - 0.5) * contrast + 0.5;
  return Math.max(0, Math.min(1, centered));
}

function pickChar(lum: number, charset: string): string {
  if (lum <= 0.03) return charset[0] || ' ';
  const idx = Math.min(charset.length - 1, Math.max(0, Math.floor(lum * (charset.length - 0.001))));
  return charset[idx];
}

const DEFAULT_POINTER: PointerState = { x: 0.5, y: 0.5, active: false, down: false, pulse: 0 };

export function generateShaderFrame(
  shaderId: ShaderId,
  time: number,
  dt: number,
  settings: EngineSettings,
  pointer: PointerState = DEFAULT_POINTER,
  ctx: ShaderContext = defaultShaderContext
): AsciiGrid {
  const { cols, rows } = settings;
  const stops = resolvePaletteStops(settings.paletteId, settings.customStops);
  const charset = resolveCharset(settings.charsetId, settings.customCharset);
  const t = time * settings.speed;
  const scale = settings.scale;
  const contrast = settings.contrast;
  const aspect = (cols * 0.525) / Math.max(1, rows);

  const cells: AsciiCell[] = new Array(cols * rows);

  const pointerForce = (nx: number, ny: number): number => {
    if (!settings.mouseReactive || (!pointer.active && pointer.pulse <= 0.01)) return 0;
    const dx = (nx - pointer.x) * aspect;
    const dy = ny - pointer.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const hover = pointer.active ? Math.exp(-d * 7.5) * 0.42 : 0;
    const click =
      pointer.pulse > 0.01
        ? Math.sin(d * 28 - (1 - pointer.pulse) * 14) * Math.exp(-d * 4.5) * pointer.pulse * 0.6
        : 0;
    return hover + click;
  };

  if (shaderId === 'plasma') {
    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      const y = (ny - 0.5) * 5 * scale;
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const x = (nx - 0.5) * 5 * aspect * scale;
        const v1 = Math.sin(x + t * 1.1);
        const v2 = Math.sin(y * 1.2 + t * 0.8);
        const v3 = Math.sin((x + y) * 0.8 + t * 0.9);
        const cx = x + 0.5 * Math.sin(t * 0.33);
        const cy = y + 0.5 * Math.cos(t * 0.5);
        const v4 = Math.sin(Math.sqrt(cx * cx + cy * cy + 1) * 1.8 - t * 1.4);
        let lum = (v1 + v2 + v3 + v4) / 8 + 0.5 + pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols + c] = {
          char: pickChar(lum, charset),
          fg: mapColor(lum, nx, ny, t, settings, stops),
        };
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'torus3d') {
    const zBuffer = new Float32Array(cols * rows);
    const lBuffer = new Float32Array(cols * rows);
    const hBuffer = new Float32Array(cols * rows);

    const A = t * 0.85 + (settings.mouseReactive && pointer.active ? (pointer.y - 0.5) * 2.2 : 0);
    const B = t * 0.45 + (settings.mouseReactive && pointer.active ? (pointer.x - 0.5) * 2.8 : 0);
    const cosA = Math.cos(A),
      sinA = Math.sin(A);
    const cosB = Math.cos(B),
      sinB = Math.sin(B);

    const R1 = 1.0;
    const R2 = 2.15;
    const K2 = 5.4 / Math.max(0.5, scale * 0.95);
    const K1 = Math.min(cols * 0.525, rows) * K2 * 0.34;

    for (let theta = 0; theta < Math.PI * 2; theta += 0.065) {
      const cosT = Math.cos(theta),
        sinT = Math.sin(theta);
      for (let phi = 0; phi < Math.PI * 2; phi += 0.025) {
        const cosP = Math.cos(phi),
          sinP = Math.sin(phi);
        const circleX = R2 + R1 * cosT;
        const circleY = R1 * sinT;

        const x = circleX * (cosB * cosP + sinA * sinB * sinP) - circleY * cosA * sinB;
        const y = circleX * (sinB * cosP - sinA * cosB * sinP) + circleY * cosA * cosB;
        const z = K2 + cosA * circleX * sinP + circleY * sinA;
        const ooz = 1 / z;

        const xp = Math.floor(cols / 2 + (K1 * ooz * x) / 0.525);
        const yp = Math.floor(rows / 2 - K1 * ooz * y);

        if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) continue;

        const L =
          cosP * cosT * sinB -
          cosA * cosT * sinP -
          sinA * sinT +
          cosB * (cosA * sinT - cosT * sinA * sinP);

        const idx = yp * cols + xp;
        if (ooz > zBuffer[idx]) {
          zBuffer[idx] = ooz;
          lBuffer[idx] = Math.max(0.12, (L + 0.7) / 1.85);
          hBuffer[idx] = (phi / (Math.PI * 2) + theta / (Math.PI * 4)) % 1;
        }
      }
    }

    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const idx = r * cols + c;
        if (zBuffer[idx] === 0) {
          const pForce = pointerForce(nx, ny);
          if (pForce > 0.14) {
            const lum = Math.min(1, pForce * 1.1);
            cells[idx] = {
              char: pickChar(lum, charset),
              fg: mapColor(lum, nx, ny, t, settings, stops),
            };
          } else {
            cells[idx] = { char: ' ', fg: stops[0] || '#0f172a' };
          }
        } else {
          const lum = applyContrast(lBuffer[idx], contrast);
          const colorVal =
            settings.colorMapping === 'luminance' ? (lum * 0.65 + hBuffer[idx] * 0.35) % 1 : lum;
          cells[idx] = {
            char: pickChar(lum, charset),
            fg: mapColor(colorVal, nx, ny, t, settings, stops),
          };
        }
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'cube3d') {
    const zBuffer = new Float32Array(cols * rows);
    const lBuffer = new Float32Array(cols * rows);
    const faceBuffer = new Float32Array(cols * rows);

    const ax = t * 0.75 + (settings.mouseReactive && pointer.active ? (pointer.y - 0.5) * 2.5 : 0);
    const ay = t * 0.95 + (settings.mouseReactive && pointer.active ? (pointer.x - 0.5) * 2.5 : 0);
    const az = t * 0.35;

    const sinX = Math.sin(ax),
      cosX = Math.cos(ax);
    const sinY = Math.sin(ay),
      cosY = Math.cos(ay);
    const sinZ = Math.sin(az),
      cosZ = Math.cos(az);

    const cubeSize = 1.45 * Math.min(1.4, Math.max(0.6, scale));
    const dist = 4.6;
    const projScale = Math.min(cols * 0.525, rows) * 1.45;

    const projectPoint = (i: number, j: number, k: number, faceTint: number, isEdge: boolean) => {
      const x1 = i * cosZ - j * sinZ;
      const y1 = i * sinZ + j * cosZ;
      const z1 = k;

      const x2 = x1 * cosY + z1 * sinY;
      const y2 = y1;
      const z2 = -x1 * sinY + z1 * cosY;

      const x = x2;
      const y = y2 * cosX - z2 * sinX;
      const z = y2 * sinX + z2 * cosX + dist;

      if (z <= 0.2) return;
      const ooz = 1 / z;
      const xp = Math.floor(cols / 2 + (projScale * ooz * x) / 0.525);
      const yp = Math.floor(rows / 2 - projScale * ooz * y);
      if (xp < 0 || xp >= cols || yp < 0 || yp >= rows) return;

      const idx = yp * cols + xp;
      if (ooz > zBuffer[idx]) {
        zBuffer[idx] = ooz;
        const depthLum = Math.max(0.2, Math.min(1, (dist + cubeSize - z) / (cubeSize * 2) + 0.15));
        lBuffer[idx] = isEdge ? Math.min(1, depthLum + 0.3) : depthLum * 0.78;
        faceBuffer[idx] = faceTint;
      }
    };

    const step = 0.065;
    for (let u = -cubeSize; u <= cubeSize; u += step) {
      for (let v = -cubeSize; v <= cubeSize; v += step) {
        const edge =
          Math.abs(Math.abs(u) - cubeSize) < step * 1.3 ||
          Math.abs(Math.abs(v) - cubeSize) < step * 1.3;
        projectPoint(u, v, -cubeSize, 0.15, edge);
        projectPoint(cubeSize, u, v, 0.32, edge);
        projectPoint(-cubeSize, u, v, 0.5, edge);
        projectPoint(u, v, cubeSize, 0.68, edge);
        projectPoint(u, -cubeSize, v, 0.84, edge);
        projectPoint(u, cubeSize, v, 0.96, edge);
      }
    }

    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const idx = r * cols + c;
        if (zBuffer[idx] === 0) {
          const pForce = pointerForce(nx, ny);
          if (pForce > 0.14) {
            cells[idx] = {
              char: pickChar(pForce, charset),
              fg: mapColor(pForce, nx, ny, t, settings, stops),
            };
          } else {
            cells[idx] = { char: ' ', fg: stops[0] || '#0f172a' };
          }
        } else {
          const lum = applyContrast(lBuffer[idx], contrast);
          const colorSample =
            settings.colorMapping === 'luminance'
              ? Math.min(1, faceBuffer[idx] * 0.55 + lum * 0.45)
              : lum;
          cells[idx] = {
            char: pickChar(lum, charset),
            fg: mapColor(colorSample, nx, ny, t, settings, stops),
          };
        }
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'rain') {
    if (ctx.rainCols.length !== cols) {
      ctx.rainCols = Array.from({ length: cols }, (_, i) => ({
        y: Math.random() * rows * 1.5 - rows * 0.5,
        speed: 10 + Math.random() * 18,
        length: 6 + Math.floor(Math.random() * Math.max(8, rows * 0.48)),
        hueOffset: (i / Math.max(1, cols)) * 0.8 + Math.random() * 0.2,
        seed: Math.floor(Math.random() * 9999),
      }));
    }

    const stepDt = Math.min(0.1, Math.max(0.005, dt)) * settings.speed;
    for (let c = 0; c < cols; c++) {
      const drop = ctx.rainCols[c];
      drop.y += drop.speed * stepDt;
      if (drop.y - drop.length > rows) {
        drop.y = -Math.random() * 12;
        drop.speed = 10 + Math.random() * 18;
        drop.length = 6 + Math.floor(Math.random() * Math.max(8, rows * 0.48));
      }
    }

    const nonSpaceChars = charset.replace(/^ /, '') || '01#*';

    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const drop = ctx.rainCols[c];
        const distFromHead = drop.y - r;
        const pForce = pointerForce(nx, ny);

        if (distFromHead >= 0 && distFromHead <= drop.length) {
          const norm = 1 - distFromHead / drop.length;
          applyContrast(Math.min(1, norm + pForce * 0.6), contrast);
          const charHash = Math.abs(
            Math.floor(Math.sin(c * 12.9898 + r * 78.233 + Math.floor(t * 7 + drop.seed)) * 43758.5)
          );
          const char = nonSpaceChars[charHash % nonSpaceChars.length];
          const isHead = distFromHead < 1.25;
          const colorVal = isHead ? 1 : Math.max(0.1, (norm * 0.7 + drop.hueOffset * 0.3) % 1);
          cells[r * cols + c] = {
            char,
            fg: mapColor(colorVal, nx, ny, t, settings, stops),
          };
        } else if (pForce > 0.16) {
          const lum = Math.min(1, pForce * 1.1);
          cells[r * cols + c] = {
            char: pickChar(lum, charset),
            fg: mapColor(lum, nx, ny, t, settings, stops),
          };
        } else {
          cells[r * cols + c] = { char: ' ', fg: stops[0] || '#0f172a' };
        }
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'fire') {
    if (ctx.fireCols !== cols || ctx.fireRows !== rows) {
      ctx.fireCols = cols;
      ctx.fireRows = rows;
      ctx.fireBuffer = new Float32Array(cols * rows);
    }

    for (let c = 0; c < cols; c++) {
      const wave = Math.sin(c * 0.28 * scale + t * 5.5) * 0.25 + 0.72;
      const flicker = Math.random() * 0.45;
      ctx.fireBuffer[(rows - 1) * cols + c] = Math.min(1, wave * 0.75 + flicker);
    }

    if (settings.mouseReactive && pointer.active) {
      const pc = Math.floor(pointer.x * cols);
      const pr = Math.floor(pointer.y * rows);
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -3; dc <= 3; dc++) {
          const rr = pr + dr;
          const cc = pc + dc;
          if (rr >= 0 && rr < rows && cc >= 0 && cc < cols) {
            ctx.fireBuffer[rr * cols + cc] = Math.min(1, ctx.fireBuffer[rr * cols + cc] + 0.65);
          }
        }
      }
    }

    const cooling = 0.018 + (1.4 - Math.min(1.3, scale * 0.6)) * 0.014;
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols; c++) {
        const left = ctx.fireBuffer[(r + 1) * cols + Math.max(0, c - 1)];
        const center = ctx.fireBuffer[(r + 1) * cols + c];
        const right = ctx.fireBuffer[(r + 1) * cols + Math.min(cols - 1, c + 1)];
        const below = ctx.fireBuffer[Math.min(rows - 1, r + 2) * cols + c];
        const wind = Math.sin(t * 2.5 + r * 0.15) * 0.03;
        const avg = (left + center * 1.4 + right + below) / 4.4;
        ctx.fireBuffer[r * cols + c] = Math.max(
          0,
          Math.min(1, avg - cooling + wind + (Math.random() - 0.5) * 0.04)
        );
      }
    }

    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const heat = applyContrast(ctx.fireBuffer[r * cols + c], contrast);
        cells[r * cols + c] = {
          char: pickChar(heat, charset),
          fg: mapColor(heat, nx, ny, t, settings, stops),
        };
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'ocean') {
    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      const y = (ny - 0.5) * 6 * scale;
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const x = (nx - 0.5) * 6 * aspect * scale;
        const w1 = Math.sin(x * 1.4 - t * 2.2 + Math.cos(y * 0.8 + t));
        const w2 = Math.cos(y * 1.9 + t * 1.6 + Math.sin(x * 0.7 - t * 0.5));
        const dist = Math.sqrt(x * x + y * y);
        const w3 = Math.sin(dist * 2.6 - t * 3.0) * 0.7;
        let lum = (w1 + w2 + w3) / 5.4 + 0.5 + pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols + c] = {
          char: pickChar(lum, charset),
          fg: mapColor(lum, nx, ny, t, settings, stops),
        };
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'galaxy') {
    for (let r = 0; r < rows; r++) {
      const ny = r / Math.max(1, rows - 1);
      const dy = (ny - 0.5) * 2.2 * scale;
      for (let c = 0; c < cols; c++) {
        const nx = c / Math.max(1, cols - 1);
        const dx = (nx - 0.5) * 2.2 * aspect * scale;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        const arms = 3;
        const spiral = Math.sin(angle * arms + dist * 6.5 - t * 1.8);
        const core = Math.exp(-dist * 2.4);
        const twinkle =
          Math.sin(c * 19.3 + r * 47.1 + t * 3.2) > 0.96 ? 0.45 * Math.max(0, 1 - dist * 0.5) : 0;
        let lum =
          Math.max(0, spiral * 0.5 + 0.35) * Math.exp(-dist * 0.85) +
          core * 0.85 +
          twinkle +
          pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols + c] = {
          char: pickChar(lum, charset),
          fg: mapColor(lum, nx, ny, t, settings, stops),
        };
      }
    }
    return { cols, rows, cells };
  }

  // Lissajous Ribbon
  const curveGrid = new Float32Array(cols * rows);
  const hueGrid = new Float32Array(cols * rows);
  const samples = 420;
  const freqA = 3;
  const freqB = 2;
  const delta = t * 0.75;

  for (let i = 0; i < samples; i++) {
    const p = (i / samples) * Math.PI * 2;
    const px = Math.sin(freqA * p + delta) * 0.42 * scale;
    const py = Math.sin(freqB * p + t * 0.35) * 0.42 * scale;
    const trail = (i / samples + t * 0.15) % 1;

    const cx = (0.5 + px / Math.max(0.7, aspect * 0.65)) * (cols - 1);
    const cy = (0.5 + py) * (rows - 1);

    const radius = 2;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const rr = Math.round(cy + dr);
        const cc = Math.round(cx + dc);
        if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
        const d = Math.sqrt((dc * 0.525) ** 2 + dr ** 2);
        const energy =
          Math.max(0, 1 - d / 2.2) * (0.45 + 0.55 * Math.sin(p * 2 + t * 2) * 0.5 + 0.5);
        const idx = rr * cols + cc;
        if (energy > curveGrid[idx]) {
          curveGrid[idx] = energy;
          hueGrid[idx] = trail;
        }
      }
    }
  }

  for (let r = 0; r < rows; r++) {
    const ny = r / Math.max(1, rows - 1);
    for (let c = 0; c < cols; c++) {
      const nx = c / Math.max(1, cols - 1);
      const idx = r * cols + c;
      const lum = applyContrast(Math.min(1, curveGrid[idx] + pointerForce(nx, ny)), contrast);
      const colorVal = settings.colorMapping === 'luminance' ? hueGrid[idx] || lum : lum;
      cells[idx] = {
        char: pickChar(lum, charset),
        fg: mapColor(colorVal, nx, ny, t, settings, stops),
      };
    }
  }

  return { cols, rows, cells };
}
