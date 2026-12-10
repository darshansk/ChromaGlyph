import { CharsetPreset, Palette } from './types';

export const PALETTES: Palette[] = [
  {
    id: 'prism',
    name: 'Spectrum Prism',
    stops: ['#1e1b4b', '#3b82f6', '#06b6d4', '#10b981', '#facc15', '#fb7185'],
  },
  {
    id: 'aurora',
    name: 'Aurora Borealis',
    stops: ['#042f2e', '#0d9488', '#22d3ee', '#34d399', '#a3e635', '#e0f2fe'],
  },
  {
    id: 'solar',
    name: 'Solar Flare',
    stops: ['#2a0800', '#9a3412', '#ea580c', '#f59e0b', '#fde047', '#fffbeb'],
  },
  {
    id: 'bioluminescent',
    name: 'Bioluminescent Reef',
    stops: ['#0f172a', '#1d4ed8', '#38bdf8', '#2dd4bf', '#a7f3d0', '#f0fdfa'],
  },
  {
    id: 'infrared',
    name: 'Thermal Infrared',
    stops: ['#09090b', '#4c1d95', '#be185d', '#ef4444', '#f97316', '#fef08a'],
  },
  {
    id: 'amber',
    name: 'Phosphor Amber',
    stops: ['#1c1002', '#78350f', '#b45309', '#d97706', '#f59e0b', '#fef3c7'],
  },
  {
    id: 'phosphor',
    name: 'Emerald Terminal',
    stops: ['#021c0c', '#065f46', '#059669', '#10b981', '#6ee7b7', '#ecfdf5'],
  },
  {
    id: 'monochrome',
    name: 'Silver Ink',
    stops: ['#0f172a', '#334155', '#64748b', '#94a3b8', '#cbd5e1', '#f8fafc'],
  },
];

export const CHARSET_PRESETS: CharsetPreset[] = [
  {
    id: 'standard',
    name: 'Classic Density',
    chars: ' .:-=+*#%@',
  },
  {
    id: 'detailed',
    name: 'Fine 70-Glyph',
    chars: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  },
  {
    id: 'blocks',
    name: 'Shaded Blocks',
    chars: ' ░▒▓█',
  },
  {
    id: 'braille',
    name: 'Braille Dots',
    chars: ' ⠁⠃⠇⠏⠟⠿⡿⣿',
  },
  {
    id: 'geometric',
    name: 'Geometric Stars',
    chars: ' ·∘○◎●✦✧★',
  },
  {
    id: 'katakana',
    name: 'Digital Matrix',
    chars: ' 01アイウエオカキクケコサシスセソタチツテト',
  },
  {
    id: 'binary',
    name: 'Binary Flow',
    chars: ' .:01|#',
  },
];

export interface RGB {
  r: number;
  g: number;
  b: number;
}

const hexCache = new Map<string, RGB>();

export function hexToRgb(hex: string): RGB {
  const cached = hexCache.get(hex);
  if (cached) return cached;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const rgb = {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
  hexCache.set(hex, rgb);
  return rgb;
}

export function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0,
    g1 = 0,
    b1 = 0;

  if (hue < 60) {
    r1 = c;
    g1 = x;
  } else if (hue < 120) {
    r1 = x;
    g1 = c;
  } else if (hue < 180) {
    g1 = c;
    b1 = x;
  } else if (hue < 240) {
    g1 = x;
    b1 = c;
  } else if (hue < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function rotateHue(rgb: RGB, degrees: number): RGB {
  if (Math.abs(degrees) < 0.5) return rgb;
  const rad = (degrees * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const lumR = 0.213;
  const lumG = 0.715;
  const lumB = 0.072;

  const r =
    rgb.r * (lumR + cos * (1 - lumR) + sin * -lumR) +
    rgb.g * (lumG + cos * -lumG + sin * -lumG) +
    rgb.b * (lumB + cos * -lumB + sin * (1 - lumB));
  const g =
    rgb.r * (lumR + cos * -lumR + sin * 0.143) +
    rgb.g * (lumG + cos * (1 - lumG) + sin * 0.14) +
    rgb.b * (lumB + cos * -lumB + sin * -0.283);
  const b =
    rgb.r * (lumR + cos * -lumR + sin * -(1 - lumR)) +
    rgb.g * (lumG + cos * -lumG + sin * lumG) +
    rgb.b * (lumB + cos * (1 - lumB) + sin * lumB);

  return {
    r: Math.max(0, Math.min(255, Math.round(r))),
    g: Math.max(0, Math.min(255, Math.round(g))),
    b: Math.max(0, Math.min(255, Math.round(b))),
  };
}

export function samplePalette(stops: string[], t: number, hueShift = 0): RGB {
  if (stops.length === 0) return { r: 255, g: 255, b: 255 };
  if (stops.length === 1) return rotateHue(hexToRgb(stops[0]), hueShift);

  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.floor(scaled);
  const frac = scaled - idx;
  const c1 = hexToRgb(stops[idx]);
  const c2 = hexToRgb(stops[Math.min(stops.length - 1, idx + 1)]);

  const mixed = {
    r: Math.round(c1.r + (c2.r - c1.r) * frac),
    g: Math.round(c1.g + (c2.g - c1.g) * frac),
    b: Math.round(c1.b + (c2.b - c1.b) * frac),
  };

  return hueShift !== 0 ? rotateHue(mixed, hueShift) : mixed;
}

export function resolvePaletteStops(paletteId: string, customStops: string[]): string[] {
  if (paletteId === 'custom' && customStops.length >= 2) {
    return customStops;
  }
  return PALETTES.find((p) => p.id === paletteId)?.stops ?? PALETTES[0].stops;
}

export function resolveCharset(charsetId: string, customCharset: string): string {
  if (charsetId === 'custom' && customCharset.length >= 2) {
    return customCharset;
  }
  return CHARSET_PRESETS.find((c) => c.id === charsetId)?.chars ?? CHARSET_PRESETS[0].chars;
}

const BAYER_4X4 = [
  0, 8, 2, 10,
  12, 4, 14, 6,
  3, 11, 1, 9,
  15, 7, 13, 5,
];

const BAYER_8X8 = [
  0, 32, 8, 40, 2, 34, 10, 42,
  48, 16, 56, 24, 50, 18, 58, 26,
  12, 44, 4, 36, 14, 46, 6, 38,
  60, 28, 52, 20, 62, 30, 54, 22,
  3, 35, 11, 43, 1, 33, 9, 41,
  51, 19, 59, 27, 49, 17, 57, 25,
  15, 47, 7, 39, 13, 45, 5, 37,
  63, 31, 55, 23, 61, 29, 53, 21,
];

export function bayerThreshold(col: number, row: number, size: 4 | 8 = 8): number {
  if (size === 4) {
    const x = ((col % 4) + 4) % 4;
    const y = ((row % 4) + 4) % 4;
    return (BAYER_4X4[y * 4 + x] + 0.5) / 16;
  }
  const x = ((col % 8) + 8) % 8;
  const y = ((row % 8) + 8) % 8;
  return (BAYER_8X8[y * 8 + x] + 0.5) / 64;
}

export function applyOrderedDither(
  lum: number,
  col: number,
  row: number,
  mode: 'none' | 'bayer4' | 'bayer8' = 'none',
  levels = 4
): number {
  if (mode === 'none') return lum;
  const threshold = bayerThreshold(col, row, mode === 'bayer4' ? 4 : 8);
  const steps = Math.max(2, Math.min(6, levels));
  const scaled = Math.max(0, Math.min(1, lum)) * steps;
  const quantized = Math.floor(scaled + threshold) / steps;
  return Math.max(0, Math.min(1, quantized));
}
