import { AsciiCell, AsciiGrid, DitherMode, EngineSettings, PointerState, ShaderId } from './types';
import {
  applyOrderedDither,
  hslToRgb,
  resolveCharset,
  resolvePaletteStops,
  rgbToHex,
  samplePalette,
} from './palettes';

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
  {
    id: 'ditherWaves',
    name: 'Dither Waves',
    description: 'Layered flowing wave ribbons with Bayer ordered dithering.',
  },
  {
    id: 'checkout',
    name: 'Dither Checkout',
    description: 'Form submission & confirmation card with an in-card Bayer dither wave indicator.',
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

function pickChar(
  lum: number,
  charset: string,
  col = 0,
  row = 0,
  ditherMode: DitherMode = 'none'
): string {
  const effectiveLum =
    ditherMode !== 'none'
      ? applyOrderedDither(lum, col, row, ditherMode, Math.max(2, charset.length - 1))
      : lum;
  if (effectiveLum <= 0.03) return charset[0] || ' ';
  const idx = Math.min(
    charset.length - 1,
    Math.max(0, Math.floor(effectiveLum * (charset.length - 0.001)))
  );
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
  const ditherMode: DitherMode = settings.ditherMode ?? 'none';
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
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== 'none' ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          ),
        };
      }
    }
    return { cols, rows, cells };
  }

  if (shaderId === 'ditherWaves' || shaderId === 'checkout') {
    const activeDither: DitherMode = ditherMode === 'bayer4' ? 'bayer4' : 'bayer8';
    const isCheckout = shaderId === 'checkout';

    const hash2 = (ix: number, iy: number): number => {
      const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };

    const valueNoise = (x: number, y: number): number => {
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

    const fbm = (x: number, y: number): number => {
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

    const chromaticWaveColor = (
      lum: number,
      nx: number,
      ny: number,
      phase: number,
      edgeBias = 0
    ): string => {
      if (settings.colorMapping !== 'luminance') {
        return mapColor(lum, nx, ny, t, settings, stops);
      }
      const palRgb = samplePalette(stops, Math.min(1, lum * 1.08), settings.hueShift);
      // Chromatic RGB dispersion across Bayer wave slopes & crests (coral / gold / cyan / emerald)
      const dispHue =
        ((phase * 140 + nx * 160 - ny * 110 + edgeBias * 110 + t * 38 + settings.hueShift) % 360 +
          360) %
        360;
      const dispLight = Math.max(0.28, Math.min(0.92, 0.34 + lum * 0.56));
      const dispRgb = hslToRgb(dispHue, 0.9, dispLight);
      const whiteMix = Math.max(0, (lum - 0.76) / 0.24);
      const dispWeight = 0.42 + Math.min(0.25, Math.abs(edgeBias) * 0.22);
      const r =
        palRgb.r * (1 - dispWeight) +
        dispRgb.r * dispWeight +
        (255 - palRgb.r) * whiteMix * 0.55;
      const g =
        palRgb.g * (1 - dispWeight) +
        dispRgb.g * dispWeight +
        (255 - palRgb.g) * whiteMix * 0.55;
      const b =
        palRgb.b * (1 - dispWeight) +
        dispRgb.b * dispWeight +
        (255 - palRgb.b) * whiteMix * 0.55;
      return rgbToHex(r, g, b);
    };

    if (!isCheckout) {
      for (let r = 0; r < rows; r++) {
        const ny = r / Math.max(1, rows - 1);
        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);

          const px = (nx - 0.5) * 3.1 * aspect * scale;
          const py = (ny - 0.5) * 3.1 * scale;

          const qx = fbm(px + t * 0.24, py - t * 0.16);
          const qy = fbm(px + 5.2 - t * 0.18, py + 1.3 + t * 0.22);
          const warp = fbm(px + 2.3 * qx + t * 0.34, py + 2.3 * qy - t * 0.14);

          const w1 = Math.sin(px * 1.45 - py * 1.05 + warp * 4.4 - t * 1.45);
          const w2 = Math.sin(px * 0.75 + py * 1.65 - warp * 2.8 - t * 0.95);
          const rawField =
            0.46 + 0.32 * w1 + 0.22 * w2 + (warp - 0.5) * 0.52 + pointerForce(nx, ny) * 0.45;

          // Carve crisp dark troughs between wave bands so Bayer checkerboards read cleanly
          let lum = Math.max(0, Math.min(1, (rawField - 0.34) / 0.66));
          lum = applyContrast(lum, contrast);

          const dithered = applyOrderedDither(lum, c, r, activeDither, 4);
          if (dithered <= 0.04) {
            cells[r * cols + c] = {
              char: ' ',
              fg: stops[0] || '#0f172a',
            };
          } else {
            cells[r * cols + c] = {
              char: pickChar(dithered, charset),
              fg: chromaticWaveColor(dithered, nx, ny, warp + w1 * 0.35),
            };
          }
        }
      }
      return { cols, rows, cells };
    }

    // Dither Checkout: clean dark outer viewport, Bayer dither wave sweeps strictly INSIDE the card
    const darkBg = settings.bgColor || '#07090e';
    const emptyFg = stops[0] || '#0f172a';
    for (let i = 0; i < cols * rows; i++) {
      cells[i] = { char: ' ', fg: emptyFg };
    }

    // Seamless 4.2s checkout submission cycle
    const cycle = (t % 4.2) / 4.2;
    const isPreSubmit = cycle < 0.16;
    const isSweeping = cycle >= 0.16 && cycle < 0.72;
    const isSettled = cycle >= 0.72;
    const sweepProgress = isSweeping ? (cycle - 0.16) / 0.56 : isSettled ? 1.2 : -0.2;
    const waveCenter = -0.24 + sweepProgress * 1.52;

    if (cols < 30 || rows < 11) {
      // Ultra-compact fallback when grid is tiny
      for (let r = 0; r < rows; r++) {
        const ny = r / Math.max(1, rows - 1);
        for (let c = 0; c < cols; c++) {
          const nx = c / Math.max(1, cols - 1);
          const diag = (1 - ny) * 0.78 + nx * 0.22;
          const dist = diag - waveCenter;
          const env = isSweeping ? Math.exp(-Math.pow(dist * 5.0, 2)) : 0;
          const dithered = applyOrderedDither(env, c, r, activeDither, 4);
          if (dithered > 0.05) {
            cells[r * cols + c] = {
              char: pickChar(dithered, charset),
              fg: chromaticWaveColor(dithered, nx, ny, diag, dist * 4),
              bg: darkBg,
            };
          }
        }
      }
      return { cols, rows, cells };
    }

    const cardW = Math.min(cols - 4, Math.min(54, Math.max(32, Math.round(cols * 0.64))));
    const cardH = Math.min(rows - 2, Math.min(17, Math.max(11, Math.round(rows * 0.68))));
    const left = Math.floor((cols - cardW) / 2);
    const top = Math.floor((rows - cardH) / 2);
    const innerW = cardW - 4;

    // Build pre-submission (Form) and post-submission (Confirmed) card character buffers
    interface CardGlyph {
      char: string;
      fg: string;
    }
    const formGrid: CardGlyph[] = new Array(cardW * cardH);
    const paidGrid: CardGlyph[] = new Array(cardW * cardH);
    for (let i = 0; i < cardW * cardH; i++) {
      formGrid[i] = { char: ' ', fg: '#e2e8f0' };
      paidGrid[i] = { char: ' ', fg: '#e2e8f0' };
    }

    const putCardText = (
      buf: CardGlyph[],
      rowOffset: number,
      colOffset: number,
      text: string,
      fg: string
    ) => {
      if (rowOffset <= 0 || rowOffset >= cardH - 1) return;
      for (let i = 0; i < text.length; i++) {
        const cc = colOffset + i;
        if (cc <= 0 || cc >= cardW - 1) continue;
        buf[rowOffset * cardW + cc] = { char: text[i], fg };
      }
    };

    const putCentered = (buf: CardGlyph[], rowOffset: number, text: string, fg: string) => {
      const colOffset = Math.max(2, Math.floor((cardW - text.length) / 2));
      putCardText(buf, rowOffset, colOffset, text, fg);
    };

    const scenario = settings.checkoutScenario ?? 'payment';

    interface CheckoutCopy {
      preHeader: string;
      readyStatus: string;
      activeStatus: string;
      preAccent: string;
      activeAccent: string;
      preTitle: string;
      preSub: string;
      row1Label: string;
      row1Val: string;
      row2Label: string;
      row2Val: string;
      ctaReady: string;
      ctaActive: string;
      compactSub: string;
      paidHeader: string;
      paidBadge: string;
      paidAccent: string;
      paidLight: string;
      paidBorder: string;
      paidDivider: string;
      paidTitle: string;
      paidSub: string;
      paidRow1Label: string;
      paidRow1Val: string;
      paidRow2Label: string;
      paidRow2Val: string;
      paidCta: string;
      compactPaidTitle: string;
      compactPaidSub: string;
      sweepWeights: [number, number];
    }

    const SCENARIOS: Record<typeof scenario, CheckoutCopy> = {
      payment: {
        preHeader: 'CHROMA CHECKOUT',
        readyStatus: 'READY',
        activeStatus: 'AUTHORIZING',
        preAccent: '#38bdf8',
        activeAccent: '#22d3ee',
        preTitle: 'ChromaGlyph Studio Pro',
        preSub: 'Annual license · CLI + Agent SDK',
        row1Label: 'Method',
        row1Val: 'VISA •••• 4242',
        row2Label: 'Amount',
        row2Val: '$24.00 USD',
        ctaReady: 'Confirm & Pay  $24.00',
        ctaActive: 'Authorizing Payment...',
        compactSub: 'VISA •••• 4242 · $24.00',
        paidHeader: '✓ CHROMA CHECKOUT',
        paidBadge: 'LIVE · PAID',
        paidAccent: '#34d399',
        paidLight: '#6ee7b7',
        paidBorder: '#10b981',
        paidDivider: '#14332b',
        paidTitle: 'Payment Confirmed',
        paidSub: 'Order #0428 · Receipt dispatched',
        paidRow1Label: 'Status',
        paidRow1Val: 'AUTHORIZED',
        paidRow2Label: 'Total Paid',
        paidRow2Val: '$24.00 USD',
        paidCta: '✓  Payment Complete · Receipt',
        compactPaidTitle: '[ ✓ ]  PAYMENT CONFIRMED',
        compactPaidSub: 'Order #0428 · $24.00 USD',
        sweepWeights: [0.78, 0.22],
      },
      deploy: {
        preHeader: 'EDGE DEPLOY',
        readyStatus: 'STAGED',
        activeStatus: 'DEPLOYING',
        preAccent: '#a78bfa',
        activeAccent: '#38bdf8',
        preTitle: 'Release v2.4.0 -> Production',
        preSub: '14 commits merged · acme-web',
        row1Label: 'Checks',
        row1Val: '24 / 24 passed',
        row2Label: 'Targets',
        row2Val: '38 edge regions',
        ctaReady: 'Deploy v2.4.0 to Prod',
        ctaActive: 'Pushing 38 Edge Nodes...',
        compactSub: '14 commits · 24/24 checks',
        paidHeader: '✓ EDGE DEPLOY',
        paidBadge: 'LIVE · 100%',
        paidAccent: '#22d3ee',
        paidLight: '#67e8f9',
        paidBorder: '#06b6d4',
        paidDivider: '#163342',
        paidTitle: 'v2.4.0 Is Live in Prod',
        paidSub: 'Rollout finished in 18.4s',
        paidRow1Label: 'Traffic',
        paidRow1Val: '100% routed',
        paidRow2Label: 'Rollback',
        paidRow2Val: 'Ready (1-click)',
        paidCta: '✓  Open Live Production',
        compactPaidTitle: '[ ✓ ]  RELEASE LIVE 100%',
        compactPaidSub: 'v2.4.0 · 38 regions active',
        sweepWeights: [0.92, 0.08],
      },
      boarding: {
        preHeader: 'CHROMA AIR · CG-408',
        readyStatus: 'CHECK-IN',
        activeStatus: 'ISSUING',
        preAccent: '#fbbf24',
        activeAccent: '#fde047',
        preTitle: 'San Francisco -> Tokyo',
        preSub: 'Passenger: A. Rivera · Window',
        row1Label: 'Gate / Seat',
        row1Val: 'Gate B12 · 14A',
        row2Label: 'Boarding',
        row2Val: '08:05 · Group 3',
        ctaReady: 'Issue Boarding Pass',
        ctaActive: 'Confirming Seat 14A...',
        compactSub: 'SFO -> NRT · Seat 14A',
        paidHeader: '✓ BOARDING PASS',
        paidBadge: 'GATE B12',
        paidAccent: '#fbbf24',
        paidLight: '#fde68a',
        paidBorder: '#f59e0b',
        paidDivider: '#3b2809',
        paidTitle: 'SFO -> NRT · Cleared',
        paidSub: 'Gate B12 opens 08:05 · Group 3',
        paidRow1Label: 'Passenger',
        paidRow1Val: 'A. Rivera · 14A',
        paidRow2Label: 'Status',
        paidRow2Val: 'CONFIRMED · OK',
        paidCta: '✓  Boarding Pass · In Wallet',
        compactPaidTitle: '[ ✓ ]  BOARDING CONFIRMED',
        compactPaidSub: 'Gate B12 · Seat 14A',
        sweepWeights: [0.64, 0.36],
      },
      provision: {
        preHeader: 'CLOUD VAULT · HSM',
        readyStatus: 'PENDING',
        activeStatus: 'MINTING',
        preAccent: '#fb7185',
        activeAccent: '#f97316',
        preTitle: 'Provision Production Key',
        preSub: 'Scope: agents:write frames:read',
        row1Label: 'Cluster',
        row1Val: 'us-east-1 · HSM',
        row2Label: 'Rate Limit',
        row2Val: '100k req / min',
        ctaReady: 'Generate Scoped Key',
        ctaActive: 'Minting Encrypted Secret...',
        compactSub: 'us-east-1 · 100k req/min',
        paidHeader: '✓ CLOUD VAULT',
        paidBadge: 'ACTIVE · TLS',
        paidAccent: '#fb7185',
        paidLight: '#fda4af',
        paidBorder: '#f43f5e',
        paidDivider: '#3d131f',
        paidTitle: 'API Key Provisioned',
        paidSub: 'cg_live_98f2...41a9 (HSM)',
        paidRow1Label: 'Cluster',
        paidRow1Val: 'us-east-1 · HSM',
        paidRow2Label: 'Status',
        paidRow2Val: 'ACTIVE · READY',
        paidCta: '✓  Copy Secret & Continue',
        compactPaidTitle: '[ ✓ ]  KEY PROVISIONED',
        compactPaidSub: 'cg_live_98f2...41a9',
        sweepWeights: [0.46, 0.54],
      },
    };

    const copy = SCENARIOS[scenario];
    const spinners = ['◐', '◓', '◑', '◒'];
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
        isPreSubmit ? '#94a3b8' : copy.activeAccent
      );
    }
    putCardText(formGrid, 2, 2, '─'.repeat(innerW), '#1e293b');

    putCardText(paidGrid, 1, 2, copy.paidHeader, copy.paidAccent);
    if (innerW > copy.paidHeader.length + copy.paidBadge.length + 2) {
      putCardText(paidGrid, 1, cardW - 2 - copy.paidBadge.length, copy.paidBadge, copy.paidLight);
    }
    putCardText(paidGrid, 2, 2, '─'.repeat(innerW), copy.paidDivider);

    if (cardH >= 15 && cardW >= 44) {
      // Full-size checkout card layout (e.g. 54x17 on 86x29)
      putCardText(formGrid, 4, 3, copy.preTitle, '#f8fafc');
      putCardText(formGrid, 5, 3, copy.preSub, '#64748b');
      putCardText(formGrid, 7, 3, copy.row1Label, '#64748b');
      putCardText(
        formGrid,
        7,
        Math.max(15, cardW - 3 - copy.row1Val.length),
        copy.row1Val,
        '#cbd5e1'
      );
      putCardText(formGrid, 8, 3, copy.row2Label, '#64748b');
      putCardText(
        formGrid,
        8,
        Math.max(15, cardW - 3 - copy.row2Val.length),
        copy.row2Val,
        '#f8fafc'
      );

      const btnW = Math.min(innerW - 2, 36);
      const btnLeft = Math.floor((cardW - btnW) / 2);
      const pressActive = cycle >= 0.1 && cycle < 0.25;
      const btnBorderFg = pressActive ? copy.activeAccent : '#334155';
      const btnTextFg = pressActive ? '#f8fafc' : '#cbd5e1';
      putCardText(formGrid, cardH - 5, btnLeft, `╭${'─'.repeat(btnW - 2)}╮`, btnBorderFg);
      const btnMid = isPreSubmit ? copy.ctaReady : copy.ctaActive;
      const padL = Math.max(0, Math.floor((btnW - 2 - btnMid.length) / 2));
      const padR = Math.max(0, btnW - 2 - btnMid.length - padL);
      putCardText(
        formGrid,
        cardH - 4,
        btnLeft,
        `│${' '.repeat(padL)}${btnMid}${' '.repeat(padR)}│`,
        btnTextFg
      );
      putCardText(formGrid, cardH - 3, btnLeft, `╰${'─'.repeat(btnW - 2)}╯`, btnBorderFg);

      // Confirmed state layout
      putCardText(paidGrid, 4, 3, copy.paidTitle, '#f8fafc');
      putCardText(paidGrid, 5, 3, copy.paidSub, copy.paidLight);
      putCardText(paidGrid, 7, 3, copy.paidRow1Label, '#64748b');
      putCardText(
        paidGrid,
        7,
        Math.max(15, cardW - 3 - copy.paidRow1Val.length),
        copy.paidRow1Val,
        copy.paidAccent
      );
      putCardText(paidGrid, 8, 3, copy.paidRow2Label, '#64748b');
      putCardText(
        paidGrid,
        8,
        Math.max(15, cardW - 3 - copy.paidRow2Val.length),
        copy.paidRow2Val,
        '#f8fafc'
      );

      putCardText(paidGrid, cardH - 5, btnLeft, `╭${'─'.repeat(btnW - 2)}╮`, copy.paidBorder);
      const pPadL = Math.max(0, Math.floor((btnW - 2 - copy.paidCta.length) / 2));
      const pPadR = Math.max(0, btnW - 2 - copy.paidCta.length - pPadL);
      putCardText(
        paidGrid,
        cardH - 4,
        btnLeft,
        `│${' '.repeat(pPadL)}${copy.paidCta}${' '.repeat(pPadR)}│`,
        copy.paidLight
      );
      putCardText(paidGrid, cardH - 3, btnLeft, `╰${'─'.repeat(btnW - 2)}╯`, copy.paidBorder);
    } else {
      // Compact card layout
      const mid = Math.floor(cardH / 2);
      putCardText(formGrid, Math.max(3, mid - 1), 2, copy.preTitle, '#f8fafc');
      putCardText(formGrid, mid, 2, copy.compactSub, '#94a3b8');
      putCentered(
        formGrid,
        cardH - 2,
        `[ ${isPreSubmit ? copy.ctaReady : copy.ctaActive} ]`,
        copy.preAccent
      );

      putCentered(paidGrid, Math.max(3, mid - 1), copy.compactPaidTitle, copy.paidAccent);
      putCentered(paidGrid, mid + 1, copy.compactPaidSub, '#e2e8f0');
      putCentered(paidGrid, cardH - 2, copy.paidSub, copy.paidLight);
    }

    // Evaluate each card cell: border + interior with inside-card Bayer dither wave sweep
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

        // Diagonal sweep inside the card
        const diag = (1 - ly) * wY + lx * wX;
        const warp = fbm(lx * 3.4 + t * 0.75, ly * 3.4 - t * 0.55);
        const ripple =
          (warp - 0.5) * 0.2 +
          Math.sin(lx * 8.0 + t * 3.1) * 0.045 +
          pointerForce(cc / Math.max(1, cols - 1), rr / Math.max(1, rows - 1)) * 0.2;
        const delta = diag + ripple - waveCenter;

        if (isTop || isBottom || isLeft || isRight) {
          let ch = '─';
          if (isTop && isLeft) ch = '╭';
          else if (isTop && isRight) ch = '╮';
          else if (isBottom && isLeft) ch = '╰';
          else if (isBottom && isRight) ch = '╯';
          else if (isLeft || isRight) ch = '│';

          let borderColor = '#334155';
          if (isSettled) {
            borderColor = copy.paidBorder;
          } else if (isSweeping && Math.abs(delta) < 0.22) {
            const crest = Math.max(0.45, 1 - Math.abs(delta) / 0.22);
            borderColor = chromaticWaveColor(crest, lx, ly, warp, delta * 5);
          } else if (delta < 0 && !isPreSubmit) {
            borderColor = copy.paidBorder;
          } else if (isPreSubmit && cycle >= 0.09) {
            borderColor = copy.preAccent;
          }

          cells[rr * cols + cc] = { char: ch, fg: borderColor, bg: darkBg };
          continue;
        }

        // Interior card cell
        const idx = localR * cardW + localC;
        const baseCell = delta < 0 && !isPreSubmit ? paidGrid[idx] : formGrid[idx];

        if (!isSweeping) {
          cells[rr * cols + cc] = { char: baseCell.char, fg: baseCell.fg, bg: darkBg };
          continue;
        }

        // Active wave ribbon inside card: crisp Bayer ordered dither with RGB chromatic shimmer
        const absDelta = Math.abs(delta);
        if (absDelta < 0.3) {
          const envelope = Math.exp(-Math.pow(delta * 5.1, 2));
          const harmonic = 0.5 + 0.5 * Math.sin(delta * 24 - t * 6.5 + warp * 5.0);
          const grain = fbm(lx * 6.2 - t * 1.1, ly * 6.2 + t * 0.9);
          let waveLum = envelope * (0.48 + 0.34 * harmonic + 0.24 * grain);
          waveLum = applyContrast(waveLum, contrast * 1.12);

          const dithered = applyOrderedDither(waveLum, cc, rr, activeDither, 4);
          if (dithered > 0.05) {
            // Subtle diamond-shaped glyph shimmer inside the wave crest
            const glyph =
              dithered >= 0.88 && (localC + localR) % 3 === 0
                ? pickChar(1, charset)
                : pickChar(dithered, charset);
            cells[rr * cols + cc] = {
              char: glyph,
              fg: chromaticWaveColor(dithered, lx, ly, warp + harmonic * 0.4, delta * 5.5),
              bg: darkBg,
            };
            continue;
          }

          // Fade underlying UI character slightly near the center of the wave trough
          if (absDelta < 0.14 && baseCell.char !== ' ') {
            cells[rr * cols + cc] = {
              char: baseCell.char,
              fg: delta < 0 ? copy.paidDivider : '#1e293b',
              bg: darkBg,
            };
            continue;
          }
        }

        cells[rr * cols + cc] = { char: baseCell.char, fg: baseCell.fg, bg: darkBg };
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
    const K2 = 5.6;
    const K1 = Math.min(cols * 0.525, rows) * K2 * 0.23 * Math.min(1.45, Math.max(0.5, scale));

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
              char: pickChar(lum, charset, c, r, ditherMode),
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
            char: pickChar(lum, charset, c, r, ditherMode),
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
              char: pickChar(pForce, charset, c, r, ditherMode),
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
            char: pickChar(lum, charset, c, r, ditherMode),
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
          char: pickChar(heat, charset, c, r, ditherMode),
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
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== 'none' ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          ),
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
          char: pickChar(lum, charset, c, r, ditherMode),
          fg: mapColor(
            ditherMode !== 'none' ? applyOrderedDither(lum, c, r, ditherMode, 5) : lum,
            nx,
            ny,
            t,
            settings,
            stops
          ),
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
        char: pickChar(lum, charset, c, r, ditherMode),
        fg: mapColor(colorVal, nx, ny, t, settings, stops),
      };
    }
  }

  return { cols, rows, cells };
}
