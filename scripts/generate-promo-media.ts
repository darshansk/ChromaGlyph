import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createAsciiEngine } from '../src/core/index';
import type { CheckoutScenario, ColorMappingMode, DitherMode, ShaderId } from '../src/core/types';

interface PromoPreset {
  slug: string;
  title: string;
  subtitle: string;
  shader: ShaderId;
  paletteId: string;
  charsetId: string;
  colorMapping: ColorMappingMode;
  cols: number;
  rows: number;
  speed: number;
  scale: number;
  contrast: number;
  fps: number;
  durationSec: number;
  bgColor: string;
  ditherMode?: DitherMode;
  checkoutScenario?: CheckoutScenario;
}

const PRESETS: PromoPreset[] = [
  {
    slug: '01-torus-thinking',
    title: '3D Torus · Aurora',
    subtitle: 'Agent Thinking State · Z-Buffered 3D Projection',
    shader: 'torus3d',
    paletteId: 'aurora',
    charsetId: 'standard',
    colorMapping: 'spatial',
    cols: 86,
    rows: 29,
    speed: 1.25,
    scale: 1.0,
    contrast: 1.2,
    fps: 24,
    durationSec: 2.0,
    bgColor: '#07090e',
  },
  {
    slug: '02-plasma-prism',
    title: 'Chromatic Plasma · Blocks',
    subtitle: 'Multi-Octave Harmonic Interference · Spectrum Prism',
    shader: 'plasma',
    paletteId: 'prism',
    charsetId: 'blocks',
    colorMapping: 'rainbow',
    cols: 86,
    rows: 29,
    speed: 1.35,
    scale: 1.0,
    contrast: 1.15,
    fps: 24,
    durationSec: 2.0,
    bgColor: '#07090e',
  },
  {
    slug: '03-digital-rain-streaming',
    title: 'Digital Rain · Bioluminescent',
    subtitle: 'Agent Streaming State · 24-Bit TrueColor Streams',
    shader: 'rain',
    paletteId: 'bioluminescent',
    charsetId: 'binary',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.45,
    scale: 1.0,
    contrast: 1.25,
    fps: 24,
    durationSec: 2.0,
    bgColor: '#060a12',
  },
  {
    slug: '04-spiral-nebula-infrared',
    title: 'Spiral Nebula · Infrared',
    subtitle: 'Logarithmic Starfield Arms · Geometric Glyphs',
    shader: 'galaxy',
    paletteId: 'infrared',
    charsetId: 'geometric',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.1,
    scale: 1.05,
    contrast: 1.4,
    fps: 24,
    durationSec: 2.0,
    bgColor: '#09070d',
  },
  {
    slug: '05-dither-waves',
    title: 'Dither Waves · Aurora',
    subtitle: 'Domain-Warped FBM Waves · 8×8 Bayer Dithering',
    shader: 'ditherWaves',
    paletteId: 'aurora',
    charsetId: 'blocks',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.0,
    scale: 1.05,
    contrast: 1.15,
    fps: 24,
    durationSec: 2.0,
    bgColor: '#07090e',
  },
  {
    slug: '06-dither-checkout',
    title: 'Dither Checkout · Aurora',
    subtitle: 'In-Card Form Submission & Confirmation · 8×8 Bayer Wave',
    shader: 'checkout',
    paletteId: 'aurora',
    charsetId: 'blocks',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.4,
    scale: 1.05,
    contrast: 1.15,
    fps: 20,
    durationSec: 3.0,
    bgColor: '#07090e',
    ditherMode: 'bayer8',
    checkoutScenario: 'payment',
  },
  {
    slug: '07-dither-checkout-deploy',
    title: 'Dither Deploy · Spectrum Prism',
    subtitle: 'In-Card Production Rollout · 8×8 Bayer Blocks',
    shader: 'checkout',
    paletteId: 'prism',
    charsetId: 'blocks',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.4,
    scale: 1.05,
    contrast: 1.18,
    fps: 20,
    durationSec: 3.0,
    bgColor: '#07090e',
    ditherMode: 'bayer8',
    checkoutScenario: 'deploy',
  },
  {
    slug: '08-dither-checkout-pass',
    title: 'Dither Boarding Pass · Solar Flare',
    subtitle: 'In-Card Ticket Confirmation · 4×4 Bayer Geometric Stars',
    shader: 'checkout',
    paletteId: 'solar',
    charsetId: 'geometric',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.4,
    scale: 1.05,
    contrast: 1.2,
    fps: 20,
    durationSec: 3.0,
    bgColor: '#080706',
    ditherMode: 'bayer4',
    checkoutScenario: 'boarding',
  },
  {
    slug: '09-dither-checkout-api',
    title: 'Dither Cloud Vault · Infrared',
    subtitle: 'In-Card API Key Provisioning · 8×8 Bayer Classic ASCII',
    shader: 'checkout',
    paletteId: 'infrared',
    charsetId: 'standard',
    colorMapping: 'luminance',
    cols: 86,
    rows: 29,
    speed: 1.4,
    scale: 1.05,
    contrast: 1.22,
    fps: 20,
    durationSec: 3.0,
    bgColor: '#09070b',
    ditherMode: 'bayer8',
    checkoutScenario: 'provision',
  },
];

const OUT_DIR = path.resolve(process.cwd(), 'public/promo');
const TMP_ROOT = '/tmp/chromaglyph-promo';

function escapeMvgText(ch: string): string {
  if (ch === '\\') return '\\\\';
  if (ch === "'") return "\\'";
  return ch;
}

function buildMvgForGrid(
  cols: number,
  rows: number,
  cells: Array<{ char: string; fg: string; bg?: string }>,
  preset: PromoPreset
): string {
  const width = 1280;
  const height = 720;
  const padX = 52;
  const padTop = 40;
  const padBottom = 68;
  const usableW = width - padX * 2;
  const usableH = height - padTop - padBottom;
  const cellW = usableW / cols;
  const cellH = usableH / rows;

  const lines: string[] = [];
  // Subtle rounded inner frame border
  lines.push(`fill "none" stroke "#1e293b" stroke-width 1.5 roundrectangle 30,24 ${width - 30},${height - 24} 14,14`);

  // Draw explicit cell backgrounds (e.g., checkout card interior)
  const bgBuckets = new Map<string, string[]>();
  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor(padTop + r * cellH);
    const y1 = Math.ceil(padTop + (r + 1) * cellH);
    for (let c = 0; c < cols; c++) {
      const cell = cells[r * cols + c];
      if (!cell?.bg) continue;
      const x0 = Math.floor(padX + c * cellW);
      const x1 = Math.ceil(padX + (c + 1) * cellW);
      const cmd = `rectangle ${x0},${y0} ${x1},${y1}`;
      const bucket = bgBuckets.get(cell.bg);
      if (bucket) bucket.push(cmd);
      else bgBuckets.set(cell.bg, [cmd]);
    }
  }
  lines.push('stroke "none"');
  for (const [bgCol, rects] of bgBuckets.entries()) {
    lines.push(`fill "${bgCol}"`);
    lines.push(...rects);
  }

  // Group characters by foreground color to minimize MVG state changes
  const byColor = new Map<string, string[]>();
  for (let r = 0; r < rows; r++) {
    const y = Math.round(padTop + r * cellH + cellH * 0.76);
    for (let c = 0; c < cols; c++) {
      const cell = cells[r * cols + c];
      if (!cell || cell.char === ' ') continue;
      const x = Math.round(padX + c * cellW + cellW * 0.2);
      const cmd = `text ${x},${y} '${escapeMvgText(cell.char)}'`;
      const bucket = byColor.get(cell.fg);
      if (bucket) {
        bucket.push(cmd);
      } else {
        byColor.set(cell.fg, [cmd]);
      }
    }
  }

  lines.push('stroke "none" font "JetBrains-Mono-Bold" font-size 17');
  for (const [color, cmds] of byColor.entries()) {
    lines.push(`fill "${color}"`);
    lines.push(...cmds);
  }

  // Clean bottom brand + preset caption
  lines.push('font "JetBrains-Mono-Bold" font-size 14');
  lines.push(`fill "#f1f5f9" text 52,${height - 35} 'ChromaGlyph'`);
  lines.push(`fill "#64748b" text 164,${height - 35} '·  ${escapeMvgText(preset.title)}'`);
  lines.push(`fill "#38bdf8" text ${width - 266},${height - 35} '${cols}x${rows} · ${preset.fps} FPS TrueColor'`);

  return lines.join('\n');
}

async function generateAll() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.rmSync(TMP_ROOT, { recursive: true, force: true });
  fs.mkdirSync(TMP_ROOT, { recursive: true });

  const onlyArg = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
  const targets = onlyArg
    ? PRESETS.filter((p) => onlyArg.split(',').includes(p.slug))
    : PRESETS;

  for (const preset of targets) {
    console.log(`Generating ${preset.slug}...`);
    const frameDir = path.join(TMP_ROOT, preset.slug);
    fs.mkdirSync(frameDir, { recursive: true });

    const engine = createAsciiEngine({
      shader: preset.shader,
      paletteId: preset.paletteId,
      charsetId: preset.charsetId,
      colorMapping: preset.colorMapping,
      cols: preset.cols,
      rows: preset.rows,
      fps: preset.fps,
      speed: preset.speed,
      scale: preset.scale,
      contrast: preset.contrast,
      bgColor: preset.bgColor,
      ditherMode: preset.ditherMode,
      checkoutScenario: preset.checkoutScenario,
    });

    // Warm up stateful shaders (like Digital Rain) so frame 0 is already populated
    if (preset.shader !== 'checkout') {
      for (let w = 0; w < 18; w++) {
        engine.step(1 / preset.fps);
      }
    }

    const totalFrames = Math.round(preset.fps * preset.durationSec);
    const heroFrameIndex =
      preset.shader === 'checkout'
        ? Math.floor(totalFrames * 0.45)
        : Math.floor(totalFrames * 0.4);

    for (let f = 0; f < totalFrames; f++) {
      const grid = engine.step(1 / preset.fps);
      const mvg = buildMvgForGrid(grid.cols, grid.rows, grid.cells, preset);
      const pngPath = path.join(frameDir, `frame_${String(f).padStart(4, '0')}.png`);

      execFileSync(
        'convert',
        ['-size', '1280x720', `xc:${preset.bgColor}`, '-draw', mvg, pngPath],
        { stdio: 'ignore' }
      );

      if (f === heroFrameIndex) {
        fs.copyFileSync(pngPath, path.join(OUT_DIR, `${preset.slug}.png`));
        fs.writeFileSync(path.join(OUT_DIR, `${preset.slug}.svg`), engine.renderSvg(), 'utf8');
      }
    }

    // Encode Twitter-compatible H.264 MP4
    const mp4Out = path.join(OUT_DIR, `${preset.slug}.mp4`);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        String(preset.fps),
        '-i',
        path.join(frameDir, 'frame_%04d.png'),
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '18',
        '-movflags',
        '+faststart',
        mp4Out,
      ],
      { stdio: 'ignore' }
    );

    // Encode palette-optimized GIF
    const palettePng = path.join(frameDir, 'palette.png');
    const gifOut = path.join(OUT_DIR, `${preset.slug}.gif`);
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        String(preset.fps),
        '-i',
        path.join(frameDir, 'frame_%04d.png'),
        '-vf',
        'scale=900:-1:flags=lanczos,palettegen=stats_mode=diff',
        palettePng,
      ],
      { stdio: 'ignore' }
    );
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-framerate',
        String(preset.fps),
        '-i',
        path.join(frameDir, 'frame_%04d.png'),
        '-i',
        palettePng,
        '-lavfi',
        'scale=900:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5',
        gifOut,
      ],
      { stdio: 'ignore' }
    );

    console.log(`  Done: ${preset.slug} (mp4, gif, png, svg)`);
  }

  fs.rmSync(TMP_ROOT, { recursive: true, force: true });
  console.log('All 4 ChromaGlyph promo generations created in public/promo/');
}

generateAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
