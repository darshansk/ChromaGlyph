#!/usr/bin/env node

// src/core/agentPresets.ts
var AGENT_STATE_PRESETS = {
  idle: {
    state: "idle",
    label: "Idle / Ready",
    description: "Low-energy harmonic wave waiting for user prompt.",
    shader: "ocean",
    paletteId: "bioluminescent",
    charsetId: "braille",
    colorMapping: "luminance",
    speed: 0.45,
    scale: 0.85
  },
  thinking: {
    state: "thinking",
    label: "Reasoning / Thinking",
    description: "Swirling 3D torus symbolizing active chain-of-thought.",
    shader: "torus3d",
    paletteId: "aurora",
    charsetId: "standard",
    colorMapping: "spatial",
    speed: 1.25,
    scale: 1
  },
  tool_use: {
    state: "tool_use",
    label: "Tool Execution",
    description: "Rotating polyhedron & structured computation matrix.",
    shader: "cube3d",
    paletteId: "prism",
    charsetId: "blocks",
    colorMapping: "luminance",
    speed: 1.5,
    scale: 1.05
  },
  streaming: {
    state: "streaming",
    label: "Token Streaming",
    description: "High-throughput cascading glyphs during response output.",
    shader: "rain",
    paletteId: "phosphor",
    charsetId: "katakana",
    colorMapping: "luminance",
    speed: 1.8,
    scale: 1
  },
  success: {
    state: "success",
    label: "Task Complete",
    description: "Radiant orbital nebula signaling verified completion.",
    shader: "galaxy",
    paletteId: "aurora",
    charsetId: "geometric",
    colorMapping: "radial",
    speed: 0.9,
    scale: 1.1
  },
  error: {
    state: "error",
    label: "Warning / Error",
    description: "High-contrast thermal flare indicating failure or retry.",
    shader: "fire",
    paletteId: "infrared",
    charsetId: "standard",
    colorMapping: "luminance",
    speed: 1.65,
    scale: 1.15
  }
};

// src/core/palettes.ts
var PALETTES = [
  {
    id: "prism",
    name: "Spectrum Prism",
    stops: ["#1e1b4b", "#3b82f6", "#06b6d4", "#10b981", "#facc15", "#fb7185"]
  },
  {
    id: "aurora",
    name: "Aurora Borealis",
    stops: ["#042f2e", "#0d9488", "#22d3ee", "#34d399", "#a3e635", "#e0f2fe"]
  },
  {
    id: "solar",
    name: "Solar Flare",
    stops: ["#2a0800", "#9a3412", "#ea580c", "#f59e0b", "#fde047", "#fffbeb"]
  },
  {
    id: "bioluminescent",
    name: "Bioluminescent Reef",
    stops: ["#0f172a", "#1d4ed8", "#38bdf8", "#2dd4bf", "#a7f3d0", "#f0fdfa"]
  },
  {
    id: "infrared",
    name: "Thermal Infrared",
    stops: ["#09090b", "#4c1d95", "#be185d", "#ef4444", "#f97316", "#fef08a"]
  },
  {
    id: "amber",
    name: "Phosphor Amber",
    stops: ["#1c1002", "#78350f", "#b45309", "#d97706", "#f59e0b", "#fef3c7"]
  },
  {
    id: "phosphor",
    name: "Emerald Terminal",
    stops: ["#021c0c", "#065f46", "#059669", "#10b981", "#6ee7b7", "#ecfdf5"]
  },
  {
    id: "monochrome",
    name: "Silver Ink",
    stops: ["#0f172a", "#334155", "#64748b", "#94a3b8", "#cbd5e1", "#f8fafc"]
  }
];
var CHARSET_PRESETS = [
  {
    id: "standard",
    name: "Classic Density",
    chars: " .:-=+*#%@"
  },
  {
    id: "detailed",
    name: "Fine 70-Glyph",
    chars: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"
  },
  {
    id: "blocks",
    name: "Shaded Blocks",
    chars: " \u2591\u2592\u2593\u2588"
  },
  {
    id: "braille",
    name: "Braille Dots",
    chars: " \u2801\u2803\u2807\u280F\u281F\u283F\u287F\u28FF"
  },
  {
    id: "geometric",
    name: "Geometric Stars",
    chars: " \xB7\u2218\u25CB\u25CE\u25CF\u2726\u2727\u2605"
  },
  {
    id: "katakana",
    name: "Digital Matrix",
    chars: " 01\u30A2\u30A4\u30A6\u30A8\u30AA\u30AB\u30AD\u30AF\u30B1\u30B3\u30B5\u30B7\u30B9\u30BB\u30BD\u30BF\u30C1\u30C4\u30C6\u30C8"
  },
  {
    id: "binary",
    name: "Binary Flow",
    chars: " .:01|#"
  }
];
var hexCache = /* @__PURE__ */ new Map();
function hexToRgb(hex) {
  const cached = hexCache.get(hex);
  if (cached) return cached;
  const clean = hex.replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
  const num = parseInt(full, 16);
  const rgb = {
    r: num >> 16 & 255,
    g: num >> 8 & 255,
    b: num & 255
  };
  hexCache.set(hex, rgb);
  return rgb;
}
function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return "#" + [clamp(r), clamp(g), clamp(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
function hslToRgb(h, s, l) {
  const hue = (h % 360 + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(hue / 60 % 2 - 1));
  const m = l - c / 2;
  let r1 = 0, g1 = 0, b1 = 0;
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
    b: Math.round((b1 + m) * 255)
  };
}
function rotateHue(rgb, degrees) {
  if (Math.abs(degrees) < 0.5) return rgb;
  const rad = degrees * Math.PI / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const lumR = 0.213;
  const lumG = 0.715;
  const lumB = 0.072;
  const r = rgb.r * (lumR + cos * (1 - lumR) + sin * -lumR) + rgb.g * (lumG + cos * -lumG + sin * -lumG) + rgb.b * (lumB + cos * -lumB + sin * (1 - lumB));
  const g = rgb.r * (lumR + cos * -lumR + sin * 0.143) + rgb.g * (lumG + cos * (1 - lumG) + sin * 0.14) + rgb.b * (lumB + cos * -lumB + sin * -0.283);
  const b = rgb.r * (lumR + cos * -lumR + sin * -(1 - lumR)) + rgb.g * (lumG + cos * -lumG + sin * lumG) + rgb.b * (lumB + cos * (1 - lumB) + sin * lumB);
  return {
    r: Math.max(0, Math.min(255, Math.round(r))),
    g: Math.max(0, Math.min(255, Math.round(g))),
    b: Math.max(0, Math.min(255, Math.round(b)))
  };
}
function samplePalette(stops, t, hueShift = 0) {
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
    b: Math.round(c1.b + (c2.b - c1.b) * frac)
  };
  return hueShift !== 0 ? rotateHue(mixed, hueShift) : mixed;
}
function resolvePaletteStops(paletteId, customStops) {
  if (paletteId === "custom" && customStops.length >= 2) {
    return customStops;
  }
  return PALETTES.find((p) => p.id === paletteId)?.stops ?? PALETTES[0].stops;
}
function resolveCharset(charsetId, customCharset) {
  if (charsetId === "custom" && customCharset.length >= 2) {
    return customCharset;
  }
  return CHARSET_PRESETS.find((c) => c.id === charsetId)?.chars ?? CHARSET_PRESETS[0].chars;
}
var BAYER_4X4 = [
  0,
  8,
  2,
  10,
  12,
  4,
  14,
  6,
  3,
  11,
  1,
  9,
  15,
  7,
  13,
  5
];
var BAYER_8X8 = [
  0,
  32,
  8,
  40,
  2,
  34,
  10,
  42,
  48,
  16,
  56,
  24,
  50,
  18,
  58,
  26,
  12,
  44,
  4,
  36,
  14,
  46,
  6,
  38,
  60,
  28,
  52,
  20,
  62,
  30,
  54,
  22,
  3,
  35,
  11,
  43,
  1,
  33,
  9,
  41,
  51,
  19,
  59,
  27,
  49,
  17,
  57,
  25,
  15,
  47,
  7,
  39,
  13,
  45,
  5,
  37,
  63,
  31,
  55,
  23,
  61,
  29,
  53,
  21
];
function bayerThreshold(col, row, size = 8) {
  if (size === 4) {
    const x2 = (col % 4 + 4) % 4;
    const y2 = (row % 4 + 4) % 4;
    return (BAYER_4X4[y2 * 4 + x2] + 0.5) / 16;
  }
  const x = (col % 8 + 8) % 8;
  const y = (row % 8 + 8) % 8;
  return (BAYER_8X8[y * 8 + x] + 0.5) / 64;
}
function applyOrderedDither(lum, col, row, mode = "none", levels = 4) {
  if (mode === "none") return lum;
  const threshold = bayerThreshold(col, row, mode === "bayer4" ? 4 : 8);
  const steps = Math.max(2, Math.min(6, levels));
  const scaled = Math.max(0, Math.min(1, lum)) * steps;
  const quantized = Math.floor(scaled + threshold) / steps;
  return Math.max(0, Math.min(1, quantized));
}

// src/core/exporters.ts
function exportGridToPlainText(grid) {
  const lines = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = "";
    for (let c = 0; c < grid.cols; c++) {
      line += grid.cells[r * grid.cols + c]?.char ?? " ";
    }
    lines.push(line);
  }
  return lines.join("\n");
}
function exportGridToAnsi(grid, options = {}) {
  const lines = [];
  for (let r = 0; r < grid.rows; r++) {
    let line = "";
    let lastFg = "";
    let lastBg = "";
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c];
      if (!cell) {
        line += " ";
        continue;
      }
      if (cell.fg !== lastFg) {
        const { r: cr, g: cg, b: cb } = hexToRgb(cell.fg);
        line += `\x1B[38;2;${cr};${cg};${cb}m`;
        lastFg = cell.fg;
      }
      if (cell.bg && cell.bg !== lastBg) {
        const { r: br, g: bg, b: bb } = hexToRgb(cell.bg);
        line += `\x1B[48;2;${br};${bg};${bb}m`;
        lastBg = cell.bg;
      } else if (!cell.bg && lastBg) {
        line += "\x1B[49m";
        lastBg = "";
      }
      line += cell.char;
    }
    line += "\x1B[0m";
    lines.push(line);
  }
  if (options.label) {
    lines.push(`\x1B[38;2;148;163;184m${options.label}\x1B[0m`);
  }
  let prefix = "";
  if (options.hideCursor) prefix += "\x1B[?25l";
  if (options.clearScreen) prefix += "\x1B[2J";
  if (options.cursorHome) prefix += "\x1B[H";
  return prefix + lines.join("\n");
}
function escapeXml(ch) {
  if (ch === "&") return "&amp;";
  if (ch === "<") return "&lt;";
  if (ch === ">") return "&gt;";
  if (ch === '"') return "&quot;";
  return ch;
}
function exportGridToHtml(grid, settings) {
  const rowsHtml = [];
  for (let r = 0; r < grid.rows; r++) {
    let rowStr = "";
    let runFg = "";
    let runBg = "";
    let runText = "";
    const flush = () => {
      if (!runText) return;
      const bgStyle = runBg ? `;background:${runBg}` : "";
      rowStr += `<span style="color:${runFg}${bgStyle}">${runText}</span>`;
      runText = "";
    };
    for (let c = 0; c < grid.cols; c++) {
      const cell = grid.cells[r * grid.cols + c] ?? { char: " ", fg: "#f8fafc" };
      const fg = cell.fg;
      const bg = cell.bg ?? "";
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
  return `<pre style="background:${settings.bgColor};padding:16px;border-radius:8px;font-family:'JetBrains Mono',monospace;font-size:${settings.fontSize}px;line-height:1.18;overflow:auto;">
${rowsHtml.join("\n")}
</pre>`;
}
function exportGridToSvg(grid, settings) {
  const fontSize = settings.fontSize || 14;
  const cellW = Math.round(fontSize * 0.62 * 10) / 10;
  const cellH = Math.round(fontSize * 1.18 * 10) / 10;
  const width = Math.ceil(grid.cols * cellW) + 16;
  const height = Math.ceil(grid.rows * cellH) + 16;
  const elements = [];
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
      if (cell.char !== " ") {
        elements.push(
          `<text x="${(x + cellW * 0.5).toFixed(1)}" y="${y.toFixed(1)}" fill="${cell.fg}" text-anchor="middle">${escapeXml(cell.char)}</text>`
        );
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="100%" height="100%" rx="8" fill="${settings.bgColor}"/>
  <g font-family="JetBrains Mono, ui-monospace, monospace" font-size="${fontSize}" font-weight="600">
    ${elements.join("\n    ")}
  </g>
</svg>`;
}

// src/core/shaders.ts
function createShaderContext() {
  return {
    rainCols: [],
    fireBuffer: new Float32Array(0),
    fireCols: 0,
    fireRows: 0
  };
}
var defaultShaderContext = createShaderContext();
function resetShaderState(ctx = defaultShaderContext) {
  ctx.rainCols = [];
  ctx.fireBuffer = new Float32Array(0);
  ctx.fireCols = 0;
  ctx.fireRows = 0;
}
function mapColor(lum, nx, ny, t, settings, stops) {
  const mapping = settings.colorMapping;
  let sampleT = lum;
  if (mapping === "spatial") {
    sampleT = (nx * 0.6 + ny * 0.4 + Math.sin(t * 0.4) * 0.15 + 1) % 1;
    const rgb2 = samplePalette(stops, sampleT, settings.hueShift);
    const boost = 0.35 + lum * 0.75;
    return rgbToHex(rgb2.r * boost, rgb2.g * boost, rgb2.b * boost);
  }
  if (mapping === "radial") {
    const dx = nx - 0.5;
    const dy = ny - 0.5;
    const dist = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 1.45);
    sampleT = (1 - dist * 0.75 + lum * 0.35) % 1;
    const rgb2 = samplePalette(stops, Math.max(0, Math.min(1, sampleT)), settings.hueShift);
    const boost = 0.28 + lum * 0.82;
    return rgbToHex(rgb2.r * boost, rgb2.g * boost, rgb2.b * boost);
  }
  if (mapping === "rainbow") {
    const hue = (nx * 180 + ny * 120 + t * 45 + lum * 90 + settings.hueShift) % 360;
    const light = Math.max(0.12, Math.min(0.76, 0.14 + lum * 0.62));
    const rgb2 = hslToRgb(hue, 0.88, light);
    return rgbToHex(rgb2.r, rgb2.g, rgb2.b);
  }
  if (mapping === "banded") {
    const band = Math.floor(lum * stops.length) / Math.max(1, stops.length - 1);
    const rgb2 = samplePalette(stops, band, settings.hueShift);
    return rgbToHex(rgb2.r, rgb2.g, rgb2.b);
  }
  const rgb = samplePalette(stops, lum, settings.hueShift);
  return rgbToHex(rgb.r, rgb.g, rgb.b);
}
function applyContrast(val, contrast) {
  const centered = (val - 0.5) * contrast + 0.5;
  return Math.max(0, Math.min(1, centered));
}
function pickChar(lum, charset, col = 0, row = 0, ditherMode = "none") {
  const effectiveLum = ditherMode !== "none" ? applyOrderedDither(lum, col, row, ditherMode, Math.max(2, charset.length - 1)) : lum;
  if (effectiveLum <= 0.03) return charset[0] || " ";
  const idx = Math.min(
    charset.length - 1,
    Math.max(0, Math.floor(effectiveLum * (charset.length - 1e-3)))
  );
  return charset[idx];
}
var DEFAULT_POINTER = { x: 0.5, y: 0.5, active: false, down: false, pulse: 0 };
function generateShaderFrame(shaderId, time, dt, settings, pointer = DEFAULT_POINTER, ctx = defaultShaderContext) {
  const { cols: cols2, rows: rows2 } = settings;
  const stops = resolvePaletteStops(settings.paletteId, settings.customStops);
  const charset = resolveCharset(settings.charsetId, settings.customCharset);
  const ditherMode = settings.ditherMode ?? "none";
  const t = time * settings.speed;
  const scale = settings.scale;
  const contrast = settings.contrast;
  const aspect = cols2 * 0.525 / Math.max(1, rows2);
  const cells = new Array(cols2 * rows2);
  const pointerForce = (nx, ny) => {
    if (!settings.mouseReactive || !pointer.active && pointer.pulse <= 0.01) return 0;
    const dx = (nx - pointer.x) * aspect;
    const dy = ny - pointer.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    const hover = pointer.active ? Math.exp(-d * 7.5) * 0.42 : 0;
    const click = pointer.pulse > 0.01 ? Math.sin(d * 28 - (1 - pointer.pulse) * 14) * Math.exp(-d * 4.5) * pointer.pulse * 0.6 : 0;
    return hover + click;
  };
  if (shaderId === "plasma") {
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      const y = (ny - 0.5) * 5 * scale;
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const x = (nx - 0.5) * 5 * aspect * scale;
        const v1 = Math.sin(x + t * 1.1);
        const v2 = Math.sin(y * 1.2 + t * 0.8);
        const v3 = Math.sin((x + y) * 0.8 + t * 0.9);
        const cx = x + 0.5 * Math.sin(t * 0.33);
        const cy = y + 0.5 * Math.cos(t * 0.5);
        const v4 = Math.sin(Math.sqrt(cx * cx + cy * cy + 1) * 1.8 - t * 1.4);
        let lum = (v1 + v2 + v3 + v4) / 8 + 0.5 + pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols2 + c] = {
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== "none" ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          )
        };
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "ditherWaves" || shaderId === "checkout") {
    const activeDither = ditherMode === "bayer4" ? "bayer4" : "bayer8";
    const isCheckout = shaderId === "checkout";
    const hash2 = (ix, iy) => {
      const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };
    const valueNoise = (x, y) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy);
      const b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1);
      const d = hash2(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };
    const fbm = (x, y) => {
      let value = 0;
      let amp = 0.5;
      let freqX = x;
      let freqY = y;
      for (let i = 0; i < 4; i++) {
        value += amp * valueNoise(freqX, freqY);
        const rx = freqX * 1.6 - freqY * 1.2;
        const ry = freqX * 1.2 + freqY * 1.6;
        freqX = rx;
        freqY = ry;
        amp *= 0.5;
      }
      return value;
    };
    const chromaticWaveColor = (lum, nx, ny, phase, edgeBias = 0) => {
      if (settings.colorMapping !== "luminance") {
        return mapColor(lum, nx, ny, t, settings, stops);
      }
      const palRgb = samplePalette(stops, Math.min(1, lum * 1.08), settings.hueShift);
      const dispHue = ((phase * 140 + nx * 160 - ny * 110 + edgeBias * 110 + t * 38 + settings.hueShift) % 360 + 360) % 360;
      const dispLight = Math.max(0.28, Math.min(0.92, 0.34 + lum * 0.56));
      const dispRgb = hslToRgb(dispHue, 0.9, dispLight);
      const whiteMix = Math.max(0, (lum - 0.76) / 0.24);
      const dispWeight = 0.42 + Math.min(0.25, Math.abs(edgeBias) * 0.22);
      const r = palRgb.r * (1 - dispWeight) + dispRgb.r * dispWeight + (255 - palRgb.r) * whiteMix * 0.55;
      const g = palRgb.g * (1 - dispWeight) + dispRgb.g * dispWeight + (255 - palRgb.g) * whiteMix * 0.55;
      const b = palRgb.b * (1 - dispWeight) + dispRgb.b * dispWeight + (255 - palRgb.b) * whiteMix * 0.55;
      return rgbToHex(r, g, b);
    };
    if (!isCheckout) {
      for (let r = 0; r < rows2; r++) {
        const ny = r / Math.max(1, rows2 - 1);
        for (let c = 0; c < cols2; c++) {
          const nx = c / Math.max(1, cols2 - 1);
          const px = (nx - 0.5) * 3.1 * aspect * scale;
          const py = (ny - 0.5) * 3.1 * scale;
          const qx = fbm(px + t * 0.24, py - t * 0.16);
          const qy = fbm(px + 5.2 - t * 0.18, py + 1.3 + t * 0.22);
          const warp = fbm(px + 2.3 * qx + t * 0.34, py + 2.3 * qy - t * 0.14);
          const w1 = Math.sin(px * 1.45 - py * 1.05 + warp * 4.4 - t * 1.45);
          const w2 = Math.sin(px * 0.75 + py * 1.65 - warp * 2.8 - t * 0.95);
          const rawField = 0.46 + 0.32 * w1 + 0.22 * w2 + (warp - 0.5) * 0.52 + pointerForce(nx, ny) * 0.45;
          let lum = Math.max(0, Math.min(1, (rawField - 0.34) / 0.66));
          lum = applyContrast(lum, contrast);
          const dithered = applyOrderedDither(lum, c, r, activeDither, 4);
          if (dithered <= 0.04) {
            cells[r * cols2 + c] = {
              char: " ",
              fg: stops[0] || "#0f172a"
            };
          } else {
            cells[r * cols2 + c] = {
              char: pickChar(dithered, charset),
              fg: chromaticWaveColor(dithered, nx, ny, warp + w1 * 0.35)
            };
          }
        }
      }
      return { cols: cols2, rows: rows2, cells };
    }
    const darkBg = settings.bgColor || "#07090e";
    const emptyFg = stops[0] || "#0f172a";
    for (let i = 0; i < cols2 * rows2; i++) {
      cells[i] = { char: " ", fg: emptyFg };
    }
    const cycle = t % 4.2 / 4.2;
    const isPreSubmit = cycle < 0.16;
    const isSweeping = cycle >= 0.16 && cycle < 0.72;
    const isSettled = cycle >= 0.72;
    const sweepProgress = isSweeping ? (cycle - 0.16) / 0.56 : isSettled ? 1.2 : -0.2;
    const waveCenter = -0.24 + sweepProgress * 1.52;
    if (cols2 < 30 || rows2 < 11) {
      for (let r = 0; r < rows2; r++) {
        const ny = r / Math.max(1, rows2 - 1);
        for (let c = 0; c < cols2; c++) {
          const nx = c / Math.max(1, cols2 - 1);
          const diag = (1 - ny) * 0.78 + nx * 0.22;
          const dist = diag - waveCenter;
          const env = isSweeping ? Math.exp(-Math.pow(dist * 5, 2)) : 0;
          const dithered = applyOrderedDither(env, c, r, activeDither, 4);
          if (dithered > 0.05) {
            cells[r * cols2 + c] = {
              char: pickChar(dithered, charset),
              fg: chromaticWaveColor(dithered, nx, ny, diag, dist * 4),
              bg: darkBg
            };
          }
        }
      }
      return { cols: cols2, rows: rows2, cells };
    }
    const cardW = Math.min(cols2 - 4, Math.min(54, Math.max(32, Math.round(cols2 * 0.64))));
    const cardH = Math.min(rows2 - 2, Math.min(17, Math.max(11, Math.round(rows2 * 0.68))));
    const left = Math.floor((cols2 - cardW) / 2);
    const top = Math.floor((rows2 - cardH) / 2);
    const innerW = cardW - 4;
    const formGrid = new Array(cardW * cardH);
    const paidGrid = new Array(cardW * cardH);
    for (let i = 0; i < cardW * cardH; i++) {
      formGrid[i] = { char: " ", fg: "#e2e8f0" };
      paidGrid[i] = { char: " ", fg: "#e2e8f0" };
    }
    const putCardText = (buf, rowOffset, colOffset, text, fg) => {
      if (rowOffset <= 0 || rowOffset >= cardH - 1) return;
      for (let i = 0; i < text.length; i++) {
        const cc = colOffset + i;
        if (cc <= 0 || cc >= cardW - 1) continue;
        buf[rowOffset * cardW + cc] = { char: text[i], fg };
      }
    };
    const putCentered = (buf, rowOffset, text, fg) => {
      const colOffset = Math.max(2, Math.floor((cardW - text.length) / 2));
      putCardText(buf, rowOffset, colOffset, text, fg);
    };
    const scenario = settings.checkoutScenario ?? "payment";
    const SCENARIOS = {
      payment: {
        preHeader: "CHROMA CHECKOUT",
        readyStatus: "READY",
        activeStatus: "AUTHORIZING",
        preAccent: "#38bdf8",
        activeAccent: "#22d3ee",
        preTitle: "ChromaGlyph Studio Pro",
        preSub: "Annual license \xB7 CLI + Agent SDK",
        row1Label: "Method",
        row1Val: "VISA \u2022\u2022\u2022\u2022 4242",
        row2Label: "Amount",
        row2Val: "$24.00 USD",
        ctaReady: "Confirm & Pay  $24.00",
        ctaActive: "Authorizing Payment...",
        compactSub: "VISA \u2022\u2022\u2022\u2022 4242 \xB7 $24.00",
        paidHeader: "\u2713 CHROMA CHECKOUT",
        paidBadge: "LIVE \xB7 PAID",
        paidAccent: "#34d399",
        paidLight: "#6ee7b7",
        paidBorder: "#10b981",
        paidDivider: "#14332b",
        paidTitle: "Payment Confirmed",
        paidSub: "Order #0428 \xB7 Receipt dispatched",
        paidRow1Label: "Status",
        paidRow1Val: "AUTHORIZED",
        paidRow2Label: "Total Paid",
        paidRow2Val: "$24.00 USD",
        paidCta: "\u2713  Payment Complete \xB7 Receipt",
        compactPaidTitle: "[ \u2713 ]  PAYMENT CONFIRMED",
        compactPaidSub: "Order #0428 \xB7 $24.00 USD",
        sweepWeights: [0.78, 0.22]
      },
      deploy: {
        preHeader: "EDGE DEPLOY",
        readyStatus: "STAGED",
        activeStatus: "DEPLOYING",
        preAccent: "#a78bfa",
        activeAccent: "#38bdf8",
        preTitle: "Release v2.4.0 -> Production",
        preSub: "14 commits merged \xB7 acme-web",
        row1Label: "Checks",
        row1Val: "24 / 24 passed",
        row2Label: "Targets",
        row2Val: "38 edge regions",
        ctaReady: "Deploy v2.4.0 to Prod",
        ctaActive: "Pushing 38 Edge Nodes...",
        compactSub: "14 commits \xB7 24/24 checks",
        paidHeader: "\u2713 EDGE DEPLOY",
        paidBadge: "LIVE \xB7 100%",
        paidAccent: "#22d3ee",
        paidLight: "#67e8f9",
        paidBorder: "#06b6d4",
        paidDivider: "#163342",
        paidTitle: "v2.4.0 Is Live in Prod",
        paidSub: "Rollout finished in 18.4s",
        paidRow1Label: "Traffic",
        paidRow1Val: "100% routed",
        paidRow2Label: "Rollback",
        paidRow2Val: "Ready (1-click)",
        paidCta: "\u2713  Open Live Production",
        compactPaidTitle: "[ \u2713 ]  RELEASE LIVE 100%",
        compactPaidSub: "v2.4.0 \xB7 38 regions active",
        sweepWeights: [0.92, 0.08]
      },
      boarding: {
        preHeader: "CHROMA AIR \xB7 CG-408",
        readyStatus: "CHECK-IN",
        activeStatus: "ISSUING",
        preAccent: "#fbbf24",
        activeAccent: "#fde047",
        preTitle: "San Francisco -> Tokyo",
        preSub: "Passenger: A. Rivera \xB7 Window",
        row1Label: "Gate / Seat",
        row1Val: "Gate B12 \xB7 14A",
        row2Label: "Boarding",
        row2Val: "08:05 \xB7 Group 3",
        ctaReady: "Issue Boarding Pass",
        ctaActive: "Confirming Seat 14A...",
        compactSub: "SFO -> NRT \xB7 Seat 14A",
        paidHeader: "\u2713 BOARDING PASS",
        paidBadge: "GATE B12",
        paidAccent: "#fbbf24",
        paidLight: "#fde68a",
        paidBorder: "#f59e0b",
        paidDivider: "#3b2809",
        paidTitle: "SFO -> NRT \xB7 Cleared",
        paidSub: "Gate B12 opens 08:05 \xB7 Group 3",
        paidRow1Label: "Passenger",
        paidRow1Val: "A. Rivera \xB7 14A",
        paidRow2Label: "Status",
        paidRow2Val: "CONFIRMED \xB7 OK",
        paidCta: "\u2713  Boarding Pass \xB7 In Wallet",
        compactPaidTitle: "[ \u2713 ]  BOARDING CONFIRMED",
        compactPaidSub: "Gate B12 \xB7 Seat 14A",
        sweepWeights: [0.64, 0.36]
      },
      provision: {
        preHeader: "CLOUD VAULT \xB7 HSM",
        readyStatus: "PENDING",
        activeStatus: "MINTING",
        preAccent: "#fb7185",
        activeAccent: "#f97316",
        preTitle: "Provision Production Key",
        preSub: "Scope: agents:write frames:read",
        row1Label: "Cluster",
        row1Val: "us-east-1 \xB7 HSM",
        row2Label: "Rate Limit",
        row2Val: "100k req / min",
        ctaReady: "Generate Scoped Key",
        ctaActive: "Minting Encrypted Secret...",
        compactSub: "us-east-1 \xB7 100k req/min",
        paidHeader: "\u2713 CLOUD VAULT",
        paidBadge: "ACTIVE \xB7 TLS",
        paidAccent: "#fb7185",
        paidLight: "#fda4af",
        paidBorder: "#f43f5e",
        paidDivider: "#3d131f",
        paidTitle: "API Key Provisioned",
        paidSub: "cg_live_98f2...41a9 (HSM)",
        paidRow1Label: "Cluster",
        paidRow1Val: "us-east-1 \xB7 HSM",
        paidRow2Label: "Status",
        paidRow2Val: "ACTIVE \xB7 READY",
        paidCta: "\u2713  Copy Secret & Continue",
        compactPaidTitle: "[ \u2713 ]  KEY PROVISIONED",
        compactPaidSub: "cg_live_98f2...41a9",
        sweepWeights: [0.46, 0.54]
      }
    };
    const copy = SCENARIOS[scenario];
    const spinners = ["\u25D0", "\u25D3", "\u25D1", "\u25D2"];
    const spin = spinners[Math.floor(t * 10) % spinners.length];
    const headerStatus = isPreSubmit ? copy.readyStatus : copy.activeStatus;
    const formHeaderLeft = `${spin} ${copy.preHeader}`;
    putCardText(formGrid, 1, 2, formHeaderLeft, copy.preAccent);
    if (innerW > formHeaderLeft.length + headerStatus.length + 2) {
      putCardText(
        formGrid,
        1,
        cardW - 2 - headerStatus.length,
        headerStatus,
        isPreSubmit ? "#94a3b8" : copy.activeAccent
      );
    }
    putCardText(formGrid, 2, 2, "\u2500".repeat(innerW), "#1e293b");
    putCardText(paidGrid, 1, 2, copy.paidHeader, copy.paidAccent);
    if (innerW > copy.paidHeader.length + copy.paidBadge.length + 2) {
      putCardText(paidGrid, 1, cardW - 2 - copy.paidBadge.length, copy.paidBadge, copy.paidLight);
    }
    putCardText(paidGrid, 2, 2, "\u2500".repeat(innerW), copy.paidDivider);
    if (cardH >= 15 && cardW >= 44) {
      putCardText(formGrid, 4, 3, copy.preTitle, "#f8fafc");
      putCardText(formGrid, 5, 3, copy.preSub, "#64748b");
      putCardText(formGrid, 7, 3, copy.row1Label, "#64748b");
      putCardText(
        formGrid,
        7,
        Math.max(15, cardW - 3 - copy.row1Val.length),
        copy.row1Val,
        "#cbd5e1"
      );
      putCardText(formGrid, 8, 3, copy.row2Label, "#64748b");
      putCardText(
        formGrid,
        8,
        Math.max(15, cardW - 3 - copy.row2Val.length),
        copy.row2Val,
        "#f8fafc"
      );
      const btnW = Math.min(innerW - 2, 36);
      const btnLeft = Math.floor((cardW - btnW) / 2);
      const pressActive = cycle >= 0.1 && cycle < 0.25;
      const btnBorderFg = pressActive ? copy.activeAccent : "#334155";
      const btnTextFg = pressActive ? "#f8fafc" : "#cbd5e1";
      putCardText(formGrid, cardH - 5, btnLeft, `\u256D${"\u2500".repeat(btnW - 2)}\u256E`, btnBorderFg);
      const btnMid = isPreSubmit ? copy.ctaReady : copy.ctaActive;
      const padL = Math.max(0, Math.floor((btnW - 2 - btnMid.length) / 2));
      const padR = Math.max(0, btnW - 2 - btnMid.length - padL);
      putCardText(
        formGrid,
        cardH - 4,
        btnLeft,
        `\u2502${" ".repeat(padL)}${btnMid}${" ".repeat(padR)}\u2502`,
        btnTextFg
      );
      putCardText(formGrid, cardH - 3, btnLeft, `\u2570${"\u2500".repeat(btnW - 2)}\u256F`, btnBorderFg);
      putCardText(paidGrid, 4, 3, copy.paidTitle, "#f8fafc");
      putCardText(paidGrid, 5, 3, copy.paidSub, copy.paidLight);
      putCardText(paidGrid, 7, 3, copy.paidRow1Label, "#64748b");
      putCardText(
        paidGrid,
        7,
        Math.max(15, cardW - 3 - copy.paidRow1Val.length),
        copy.paidRow1Val,
        copy.paidAccent
      );
      putCardText(paidGrid, 8, 3, copy.paidRow2Label, "#64748b");
      putCardText(
        paidGrid,
        8,
        Math.max(15, cardW - 3 - copy.paidRow2Val.length),
        copy.paidRow2Val,
        "#f8fafc"
      );
      putCardText(paidGrid, cardH - 5, btnLeft, `\u256D${"\u2500".repeat(btnW - 2)}\u256E`, copy.paidBorder);
      const pPadL = Math.max(0, Math.floor((btnW - 2 - copy.paidCta.length) / 2));
      const pPadR = Math.max(0, btnW - 2 - copy.paidCta.length - pPadL);
      putCardText(
        paidGrid,
        cardH - 4,
        btnLeft,
        `\u2502${" ".repeat(pPadL)}${copy.paidCta}${" ".repeat(pPadR)}\u2502`,
        copy.paidLight
      );
      putCardText(paidGrid, cardH - 3, btnLeft, `\u2570${"\u2500".repeat(btnW - 2)}\u256F`, copy.paidBorder);
    } else {
      const mid = Math.floor(cardH / 2);
      putCardText(formGrid, Math.max(3, mid - 1), 2, copy.preTitle, "#f8fafc");
      putCardText(formGrid, mid, 2, copy.compactSub, "#94a3b8");
      putCentered(
        formGrid,
        cardH - 2,
        `[ ${isPreSubmit ? copy.ctaReady : copy.ctaActive} ]`,
        copy.preAccent
      );
      putCentered(paidGrid, Math.max(3, mid - 1), copy.compactPaidTitle, copy.paidAccent);
      putCentered(paidGrid, mid + 1, copy.compactPaidSub, "#e2e8f0");
      putCentered(paidGrid, cardH - 2, copy.paidSub, copy.paidLight);
    }
    const [wY, wX] = copy.sweepWeights;
    for (let rr = top; rr < top + cardH; rr++) {
      for (let cc = left; cc < left + cardW; cc++) {
        const localR = rr - top;
        const localC = cc - left;
        const isTop = localR === 0;
        const isBottom = localR === cardH - 1;
        const isLeft = localC === 0;
        const isRight = localC === cardW - 1;
        const lx = localC / Math.max(1, cardW - 1);
        const ly = localR / Math.max(1, cardH - 1);
        const diag = (1 - ly) * wY + lx * wX;
        const warp = fbm(lx * 3.4 + t * 0.75, ly * 3.4 - t * 0.55);
        const ripple = (warp - 0.5) * 0.2 + Math.sin(lx * 8 + t * 3.1) * 0.045 + pointerForce(cc / Math.max(1, cols2 - 1), rr / Math.max(1, rows2 - 1)) * 0.2;
        const delta2 = diag + ripple - waveCenter;
        if (isTop || isBottom || isLeft || isRight) {
          let ch = "\u2500";
          if (isTop && isLeft) ch = "\u256D";
          else if (isTop && isRight) ch = "\u256E";
          else if (isBottom && isLeft) ch = "\u2570";
          else if (isBottom && isRight) ch = "\u256F";
          else if (isLeft || isRight) ch = "\u2502";
          let borderColor = "#334155";
          if (isSettled) {
            borderColor = copy.paidBorder;
          } else if (isSweeping && Math.abs(delta2) < 0.22) {
            const crest = Math.max(0.45, 1 - Math.abs(delta2) / 0.22);
            borderColor = chromaticWaveColor(crest, lx, ly, warp, delta2 * 5);
          } else if (delta2 < 0 && !isPreSubmit) {
            borderColor = copy.paidBorder;
          } else if (isPreSubmit && cycle >= 0.09) {
            borderColor = copy.preAccent;
          }
          cells[rr * cols2 + cc] = { char: ch, fg: borderColor, bg: darkBg };
          continue;
        }
        const idx = localR * cardW + localC;
        const baseCell = delta2 < 0 && !isPreSubmit ? paidGrid[idx] : formGrid[idx];
        if (!isSweeping) {
          cells[rr * cols2 + cc] = { char: baseCell.char, fg: baseCell.fg, bg: darkBg };
          continue;
        }
        const absDelta = Math.abs(delta2);
        if (absDelta < 0.3) {
          const envelope = Math.exp(-Math.pow(delta2 * 5.1, 2));
          const harmonic = 0.5 + 0.5 * Math.sin(delta2 * 24 - t * 6.5 + warp * 5);
          const grain = fbm(lx * 6.2 - t * 1.1, ly * 6.2 + t * 0.9);
          let waveLum = envelope * (0.48 + 0.34 * harmonic + 0.24 * grain);
          waveLum = applyContrast(waveLum, contrast * 1.12);
          const dithered = applyOrderedDither(waveLum, cc, rr, activeDither, 4);
          if (dithered > 0.05) {
            const glyph = dithered >= 0.88 && (localC + localR) % 3 === 0 ? pickChar(1, charset) : pickChar(dithered, charset);
            cells[rr * cols2 + cc] = {
              char: glyph,
              fg: chromaticWaveColor(dithered, lx, ly, warp + harmonic * 0.4, delta2 * 5.5),
              bg: darkBg
            };
            continue;
          }
          if (absDelta < 0.14 && baseCell.char !== " ") {
            cells[rr * cols2 + cc] = {
              char: baseCell.char,
              fg: delta2 < 0 ? copy.paidDivider : "#1e293b",
              bg: darkBg
            };
            continue;
          }
        }
        cells[rr * cols2 + cc] = { char: baseCell.char, fg: baseCell.fg, bg: darkBg };
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "torus3d") {
    const zBuffer = new Float32Array(cols2 * rows2);
    const lBuffer = new Float32Array(cols2 * rows2);
    const hBuffer = new Float32Array(cols2 * rows2);
    const A = t * 0.85 + (settings.mouseReactive && pointer.active ? (pointer.y - 0.5) * 2.2 : 0);
    const B = t * 0.45 + (settings.mouseReactive && pointer.active ? (pointer.x - 0.5) * 2.8 : 0);
    const cosA = Math.cos(A), sinA = Math.sin(A);
    const cosB = Math.cos(B), sinB = Math.sin(B);
    const R1 = 1;
    const R2 = 2.15;
    const K2 = 5.6;
    const K1 = Math.min(cols2 * 0.525, rows2) * K2 * 0.23 * Math.min(1.45, Math.max(0.5, scale));
    for (let theta = 0; theta < Math.PI * 2; theta += 0.065) {
      const cosT = Math.cos(theta), sinT = Math.sin(theta);
      for (let phi = 0; phi < Math.PI * 2; phi += 0.025) {
        const cosP = Math.cos(phi), sinP = Math.sin(phi);
        const circleX = R2 + R1 * cosT;
        const circleY = R1 * sinT;
        const x = circleX * (cosB * cosP + sinA * sinB * sinP) - circleY * cosA * sinB;
        const y = circleX * (sinB * cosP - sinA * cosB * sinP) + circleY * cosA * cosB;
        const z = K2 + cosA * circleX * sinP + circleY * sinA;
        const ooz = 1 / z;
        const xp = Math.floor(cols2 / 2 + K1 * ooz * x / 0.525);
        const yp = Math.floor(rows2 / 2 - K1 * ooz * y);
        if (xp < 0 || xp >= cols2 || yp < 0 || yp >= rows2) continue;
        const L = cosP * cosT * sinB - cosA * cosT * sinP - sinA * sinT + cosB * (cosA * sinT - cosT * sinA * sinP);
        const idx = yp * cols2 + xp;
        if (ooz > zBuffer[idx]) {
          zBuffer[idx] = ooz;
          lBuffer[idx] = Math.max(0.12, (L + 0.7) / 1.85);
          hBuffer[idx] = (phi / (Math.PI * 2) + theta / (Math.PI * 4)) % 1;
        }
      }
    }
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const idx = r * cols2 + c;
        if (zBuffer[idx] === 0) {
          const pForce = pointerForce(nx, ny);
          if (pForce > 0.14) {
            const lum = Math.min(1, pForce * 1.1);
            cells[idx] = {
              char: pickChar(lum, charset, c, r, ditherMode),
              fg: mapColor(lum, nx, ny, t, settings, stops)
            };
          } else {
            cells[idx] = { char: " ", fg: stops[0] || "#0f172a" };
          }
        } else {
          const lum = applyContrast(lBuffer[idx], contrast);
          const colorVal = settings.colorMapping === "luminance" ? (lum * 0.65 + hBuffer[idx] * 0.35) % 1 : lum;
          cells[idx] = {
            char: pickChar(lum, charset, c, r, ditherMode),
            fg: mapColor(colorVal, nx, ny, t, settings, stops)
          };
        }
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "cube3d") {
    const zBuffer = new Float32Array(cols2 * rows2);
    const lBuffer = new Float32Array(cols2 * rows2);
    const faceBuffer = new Float32Array(cols2 * rows2);
    const ax = t * 0.75 + (settings.mouseReactive && pointer.active ? (pointer.y - 0.5) * 2.5 : 0);
    const ay = t * 0.95 + (settings.mouseReactive && pointer.active ? (pointer.x - 0.5) * 2.5 : 0);
    const az = t * 0.35;
    const sinX = Math.sin(ax), cosX = Math.cos(ax);
    const sinY = Math.sin(ay), cosY = Math.cos(ay);
    const sinZ = Math.sin(az), cosZ = Math.cos(az);
    const cubeSize = 1.45 * Math.min(1.4, Math.max(0.6, scale));
    const dist = 4.6;
    const projScale = Math.min(cols2 * 0.525, rows2) * 1.45;
    const projectPoint = (i, j, k, faceTint, isEdge) => {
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
      const xp = Math.floor(cols2 / 2 + projScale * ooz * x / 0.525);
      const yp = Math.floor(rows2 / 2 - projScale * ooz * y);
      if (xp < 0 || xp >= cols2 || yp < 0 || yp >= rows2) return;
      const idx = yp * cols2 + xp;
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
        const edge = Math.abs(Math.abs(u) - cubeSize) < step * 1.3 || Math.abs(Math.abs(v) - cubeSize) < step * 1.3;
        projectPoint(u, v, -cubeSize, 0.15, edge);
        projectPoint(cubeSize, u, v, 0.32, edge);
        projectPoint(-cubeSize, u, v, 0.5, edge);
        projectPoint(u, v, cubeSize, 0.68, edge);
        projectPoint(u, -cubeSize, v, 0.84, edge);
        projectPoint(u, cubeSize, v, 0.96, edge);
      }
    }
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const idx = r * cols2 + c;
        if (zBuffer[idx] === 0) {
          const pForce = pointerForce(nx, ny);
          if (pForce > 0.14) {
            cells[idx] = {
              char: pickChar(pForce, charset, c, r, ditherMode),
              fg: mapColor(pForce, nx, ny, t, settings, stops)
            };
          } else {
            cells[idx] = { char: " ", fg: stops[0] || "#0f172a" };
          }
        } else {
          const lum = applyContrast(lBuffer[idx], contrast);
          const colorSample = settings.colorMapping === "luminance" ? Math.min(1, faceBuffer[idx] * 0.55 + lum * 0.45) : lum;
          cells[idx] = {
            char: pickChar(lum, charset, c, r, ditherMode),
            fg: mapColor(colorSample, nx, ny, t, settings, stops)
          };
        }
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "rain") {
    if (ctx.rainCols.length !== cols2) {
      ctx.rainCols = Array.from({ length: cols2 }, (_, i) => ({
        y: Math.random() * rows2 * 1.5 - rows2 * 0.5,
        speed: 10 + Math.random() * 18,
        length: 6 + Math.floor(Math.random() * Math.max(8, rows2 * 0.48)),
        hueOffset: i / Math.max(1, cols2) * 0.8 + Math.random() * 0.2,
        seed: Math.floor(Math.random() * 9999)
      }));
    }
    const stepDt = Math.min(0.1, Math.max(5e-3, dt)) * settings.speed;
    for (let c = 0; c < cols2; c++) {
      const drop = ctx.rainCols[c];
      drop.y += drop.speed * stepDt;
      if (drop.y - drop.length > rows2) {
        drop.y = -Math.random() * 12;
        drop.speed = 10 + Math.random() * 18;
        drop.length = 6 + Math.floor(Math.random() * Math.max(8, rows2 * 0.48));
      }
    }
    const nonSpaceChars = charset.replace(/^ /, "") || "01#*";
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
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
          cells[r * cols2 + c] = {
            char,
            fg: mapColor(colorVal, nx, ny, t, settings, stops)
          };
        } else if (pForce > 0.16) {
          const lum = Math.min(1, pForce * 1.1);
          cells[r * cols2 + c] = {
            char: pickChar(lum, charset),
            fg: mapColor(lum, nx, ny, t, settings, stops)
          };
        } else {
          cells[r * cols2 + c] = { char: " ", fg: stops[0] || "#0f172a" };
        }
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "fire") {
    if (ctx.fireCols !== cols2 || ctx.fireRows !== rows2) {
      ctx.fireCols = cols2;
      ctx.fireRows = rows2;
      ctx.fireBuffer = new Float32Array(cols2 * rows2);
    }
    for (let c = 0; c < cols2; c++) {
      const wave = Math.sin(c * 0.28 * scale + t * 5.5) * 0.25 + 0.72;
      const flicker = Math.random() * 0.45;
      ctx.fireBuffer[(rows2 - 1) * cols2 + c] = Math.min(1, wave * 0.75 + flicker);
    }
    if (settings.mouseReactive && pointer.active) {
      const pc = Math.floor(pointer.x * cols2);
      const pr = Math.floor(pointer.y * rows2);
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -3; dc <= 3; dc++) {
          const rr = pr + dr;
          const cc = pc + dc;
          if (rr >= 0 && rr < rows2 && cc >= 0 && cc < cols2) {
            ctx.fireBuffer[rr * cols2 + cc] = Math.min(1, ctx.fireBuffer[rr * cols2 + cc] + 0.65);
          }
        }
      }
    }
    const cooling = 0.018 + (1.4 - Math.min(1.3, scale * 0.6)) * 0.014;
    for (let r = 0; r < rows2 - 1; r++) {
      for (let c = 0; c < cols2; c++) {
        const left = ctx.fireBuffer[(r + 1) * cols2 + Math.max(0, c - 1)];
        const center = ctx.fireBuffer[(r + 1) * cols2 + c];
        const right = ctx.fireBuffer[(r + 1) * cols2 + Math.min(cols2 - 1, c + 1)];
        const below = ctx.fireBuffer[Math.min(rows2 - 1, r + 2) * cols2 + c];
        const wind = Math.sin(t * 2.5 + r * 0.15) * 0.03;
        const avg = (left + center * 1.4 + right + below) / 4.4;
        ctx.fireBuffer[r * cols2 + c] = Math.max(
          0,
          Math.min(1, avg - cooling + wind + (Math.random() - 0.5) * 0.04)
        );
      }
    }
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const heat = applyContrast(ctx.fireBuffer[r * cols2 + c], contrast);
        cells[r * cols2 + c] = {
          char: pickChar(heat, charset, c, r, ditherMode),
          fg: mapColor(heat, nx, ny, t, settings, stops)
        };
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "ocean") {
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      const y = (ny - 0.5) * 6 * scale;
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const x = (nx - 0.5) * 6 * aspect * scale;
        const w1 = Math.sin(x * 1.4 - t * 2.2 + Math.cos(y * 0.8 + t));
        const w2 = Math.cos(y * 1.9 + t * 1.6 + Math.sin(x * 0.7 - t * 0.5));
        const dist = Math.sqrt(x * x + y * y);
        const w3 = Math.sin(dist * 2.6 - t * 3) * 0.7;
        let lum = (w1 + w2 + w3) / 5.4 + 0.5 + pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols2 + c] = {
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== "none" ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          )
        };
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  if (shaderId === "galaxy") {
    for (let r = 0; r < rows2; r++) {
      const ny = r / Math.max(1, rows2 - 1);
      const dy = (ny - 0.5) * 2.2 * scale;
      for (let c = 0; c < cols2; c++) {
        const nx = c / Math.max(1, cols2 - 1);
        const dx = (nx - 0.5) * 2.2 * aspect * scale;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const angle = Math.atan2(dy, dx);
        const arms = 3;
        const spiral = Math.sin(angle * arms + dist * 6.5 - t * 1.8);
        const core = Math.exp(-dist * 2.4);
        const twinkle = Math.sin(c * 19.3 + r * 47.1 + t * 3.2) > 0.96 ? 0.45 * Math.max(0, 1 - dist * 0.5) : 0;
        let lum = Math.max(0, spiral * 0.5 + 0.35) * Math.exp(-dist * 0.85) + core * 0.85 + twinkle + pointerForce(nx, ny);
        lum = applyContrast(lum, contrast);
        cells[r * cols2 + c] = {
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== "none" ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          )
        };
      }
    }
    return { cols: cols2, rows: rows2, cells };
  }
  const curveGrid = new Float32Array(cols2 * rows2);
  const hueGrid = new Float32Array(cols2 * rows2);
  const samples = 420;
  const freqA = 3;
  const freqB = 2;
  const delta = t * 0.75;
  for (let i = 0; i < samples; i++) {
    const p = i / samples * Math.PI * 2;
    const px = Math.sin(freqA * p + delta) * 0.42 * scale;
    const py = Math.sin(freqB * p + t * 0.35) * 0.42 * scale;
    const trail = (i / samples + t * 0.15) % 1;
    const cx = (0.5 + px / Math.max(0.7, aspect * 0.65)) * (cols2 - 1);
    const cy = (0.5 + py) * (rows2 - 1);
    const radius = 2;
    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const rr = Math.round(cy + dr);
        const cc = Math.round(cx + dc);
        if (rr < 0 || rr >= rows2 || cc < 0 || cc >= cols2) continue;
        const d = Math.sqrt((dc * 0.525) ** 2 + dr ** 2);
        const energy = Math.max(0, 1 - d / 2.2) * (0.45 + 0.55 * Math.sin(p * 2 + t * 2) * 0.5 + 0.5);
        const idx = rr * cols2 + cc;
        if (energy > curveGrid[idx]) {
          curveGrid[idx] = energy;
          hueGrid[idx] = trail;
        }
      }
    }
  }
  for (let r = 0; r < rows2; r++) {
    const ny = r / Math.max(1, rows2 - 1);
    for (let c = 0; c < cols2; c++) {
      const nx = c / Math.max(1, cols2 - 1);
      const idx = r * cols2 + c;
      const lum = applyContrast(Math.min(1, curveGrid[idx] + pointerForce(nx, ny)), contrast);
      const colorVal = settings.colorMapping === "luminance" ? hueGrid[idx] || lum : lum;
      cells[idx] = {
        char: pickChar(lum, charset, c, r, ditherMode),
        fg: mapColor(colorVal, nx, ny, t, settings, stops)
      };
    }
  }
  return { cols: cols2, rows: rows2, cells };
}

// src/core/index.ts
function createAsciiEngine(options = {}) {
  const preset = options.agentState ? AGENT_STATE_PRESETS[options.agentState] : void 0;
  let shader = options.shader ?? preset?.shader ?? "plasma";
  let label2 = options.label;
  let time = 0;
  let settings = {
    cols: options.cols ?? 60,
    rows: options.rows ?? 22,
    fontSize: options.fontSize ?? 14,
    fps: options.fps ?? 24,
    speed: options.speed ?? preset?.speed ?? 1,
    scale: options.scale ?? preset?.scale ?? 1,
    contrast: options.contrast ?? 1.15,
    hueShift: options.hueShift ?? 0,
    glow: 0,
    scanlines: false,
    mouseReactive: false,
    paletteId: options.paletteId ?? preset?.paletteId ?? "prism",
    customStops: options.customStops ?? ["#0f172a", "#0ea5e9", "#34d399", "#facc15"],
    colorMapping: options.colorMapping ?? preset?.colorMapping ?? "luminance",
    cellFillMode: options.cellFillMode ?? "foreground",
    charsetId: options.charsetId ?? preset?.charsetId ?? "standard",
    customCharset: options.customCharset ?? " .:-=+*#%@",
    bgColor: options.bgColor ?? "#07090e",
    ditherMode: options.ditherMode ?? "none",
    checkoutScenario: options.checkoutScenario ?? "payment"
  };
  const ctx = createShaderContext();
  const pointer = { x: 0.5, y: 0.5, active: false, down: false, pulse: 0 };
  let lastGrid = generateShaderFrame(shader, 0, 0.04, settings, pointer, ctx);
  return {
    step(dt = 1 / settings.fps) {
      time += dt;
      lastGrid = generateShaderFrame(shader, time, dt, settings, pointer, ctx);
      return lastGrid;
    },
    getGrid() {
      return lastGrid;
    },
    getSettings() {
      return { ...settings };
    },
    setShader(nextShader) {
      shader = nextShader;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, time, 0.04, settings, pointer, ctx);
    },
    setState(state, nextLabel) {
      const p = AGENT_STATE_PRESETS[state];
      if (!p) return;
      shader = p.shader;
      settings = {
        ...settings,
        paletteId: p.paletteId,
        charsetId: p.charsetId,
        colorMapping: p.colorMapping,
        speed: p.speed,
        scale: p.scale
      };
      if (nextLabel !== void 0) label2 = nextLabel;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, time, 0.04, settings, pointer, ctx);
    },
    updateSettings(patch) {
      settings = { ...settings, ...patch };
    },
    setLabel(nextLabel) {
      label2 = nextLabel;
    },
    renderAnsi(ansiOptions = {}) {
      return exportGridToAnsi(lastGrid, { label: label2, ...ansiOptions });
    },
    renderText() {
      return exportGridToPlainText(lastGrid);
    },
    renderHtml() {
      return exportGridToHtml(lastGrid, settings);
    },
    renderSvg() {
      return exportGridToSvg(lastGrid, settings);
    },
    renderSequence(frameCount, fps2 = settings.fps) {
      const dt = 1 / Math.max(1, fps2);
      const frames = [];
      for (let i = 0; i < frameCount; i++) {
        time += dt;
        lastGrid = generateShaderFrame(shader, time, dt, settings, pointer, ctx);
        frames.push(exportGridToAnsi(lastGrid, { label: label2 }));
      }
      return frames;
    },
    reset() {
      time = 0;
      resetShaderState(ctx);
      lastGrid = generateShaderFrame(shader, 0, 0.04, settings, pointer, ctx);
    }
  };
}

// bin/chromaglyph.ts
function parseArgs(argv) {
  const result = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      result[key] = next;
      i++;
    } else {
      result[key] = true;
    }
  }
  return result;
}
var args = parseArgs(process.argv.slice(2));
if (args.help || args.h) {
  console.log(`ChromaGlyph CLI \u2014 Multi-Colored ASCII Animation Engine

Usage:
  npx tsx bin/chromaglyph.ts [options]

Options:
  --shader <id>      plasma | torus3d | cube3d | rain | fire | ocean | galaxy | lissajous | ditherWaves | checkout
  --state <state>    idle | thinking | tool_use | streaming | success | error
  --palette <id>     prism | aurora | solar | bioluminescent | infrared | amber | phosphor | monochrome
  --dither <mode>    none | bayer4 | bayer8
  --cols <n>         Grid columns (default: 64)
  --rows <n>         Grid rows (default: 22)
  --fps <n>          Target FPS (default: 24)
  --label <text>     Optional status line rendered below animation
  --once             Print a single frame and exit
  --format <fmt>     ansi | svg | html | text (for --once mode, default: ansi)
`);
  process.exit(0);
}
var cols = Number(args.cols) || 64;
var rows = Number(args.rows) || 22;
var fps = Number(args.fps) || 24;
var label = typeof args.label === "string" ? args.label : void 0;
var agentState = typeof args.state === "string" && args.state in AGENT_STATE_PRESETS ? args.state : void 0;
var engine = createAsciiEngine({
  shader: typeof args.shader === "string" ? args.shader : void 0,
  agentState,
  paletteId: typeof args.palette === "string" ? args.palette : void 0,
  ditherMode: args.dither === "bayer4" || args.dither === "bayer8" ? args.dither : void 0,
  cols,
  rows,
  fps,
  label
});
if (args.once) {
  engine.step(0.5);
  const format = typeof args.format === "string" ? args.format : "ansi";
  if (format === "svg") {
    process.stdout.write(engine.renderSvg() + "\n");
  } else if (format === "html") {
    process.stdout.write(engine.renderHtml() + "\n");
  } else if (format === "text") {
    process.stdout.write(engine.renderText() + "\n");
  } else {
    process.stdout.write(engine.renderAnsi() + "\n");
  }
  process.exit(0);
}
process.stdout.write("\x1B[2J\x1B[?25l");
var cleanup = () => {
  process.stdout.write("\x1B[0m\x1B[?25h\n");
  process.exit(0);
};
process.on("SIGINT", cleanup);
process.on("SIGTERM", cleanup);
var intervalMs = Math.max(16, Math.round(1e3 / fps));
setInterval(() => {
  engine.step(intervalMs / 1e3);
  process.stdout.write(engine.renderAnsi({ cursorHome: true }));
}, intervalMs);
