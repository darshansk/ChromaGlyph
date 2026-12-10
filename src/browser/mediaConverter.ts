import { AsciiCell, AsciiGrid, EngineSettings } from '../core/types';
import {
  applyOrderedDither,
  hslToRgb,
  resolveCharset,
  resolvePaletteStops,
  rgbToHex,
  samplePalette,
} from '../core/palettes';

export interface MediaSourceOptions {
  useOriginalColors: boolean;
  saturation: number;
  invertBrightness: boolean;
  animateWaves: boolean;
}

export function convertImageToAsciiGrid(
  imageData: ImageData,
  settings: EngineSettings,
  options: MediaSourceOptions,
  time = 0
): AsciiGrid {
  const { cols, rows } = settings;
  const charset = resolveCharset(settings.charsetId, settings.customCharset);
  const stops = resolvePaletteStops(settings.paletteId, settings.customStops);
  const srcW = imageData.width;
  const srcH = imageData.height;
  const data = imageData.data;

  const cells: AsciiCell[] = new Array(cols * rows);

  for (let r = 0; r < rows; r++) {
    const ny = r / Math.max(1, rows - 1);
    for (let c = 0; c < cols; c++) {
      const nx = c / Math.max(1, cols - 1);

      let sampleX = nx;
      let sampleY = ny;
      if (options.animateWaves) {
        sampleX += Math.sin(ny * 8 + time * settings.speed * 2.2) * 0.014;
        sampleY += Math.cos(nx * 8 + time * settings.speed * 1.8) * 0.014;
      }

      const px = Math.max(0, Math.min(srcW - 1, Math.floor(sampleX * (srcW - 1))));
      const py = Math.max(0, Math.min(srcH - 1, Math.floor(sampleY * (srcH - 1))));
      const offset = (py * srcW + px) * 4;

      let rVal = data[offset];
      let gVal = data[offset + 1];
      let bVal = data[offset + 2];
      const aVal = data[offset + 3] / 255;

      let lum = ((0.2126 * rVal + 0.7152 * gVal + 0.0722 * bVal) / 255) * aVal;
      if (options.invertBrightness) lum = 1 - lum;
      lum = Math.max(0, Math.min(1, (lum - 0.5) * settings.contrast + 0.5));
      if (settings.ditherMode && settings.ditherMode !== 'none') {
        lum = applyOrderedDither(lum, c, r, settings.ditherMode, Math.max(2, charset.length - 1));
      }

      const charIdx =
        lum <= 0.03
          ? 0
          : Math.min(charset.length - 1, Math.max(0, Math.floor(lum * (charset.length - 0.001))));
      const char = charset[charIdx];

      let fg: string;
      if (options.useOriginalColors) {
        const avg = (rVal + gVal + bVal) / 3;
        rVal = Math.max(0, Math.min(255, avg + (rVal - avg) * options.saturation));
        gVal = Math.max(0, Math.min(255, avg + (gVal - avg) * options.saturation));
        bVal = Math.max(0, Math.min(255, avg + (bVal - avg) * options.saturation));

        if (settings.hueShift !== 0 || options.animateWaves) {
          const shift =
            settings.hueShift + (options.animateWaves ? Math.sin(time * settings.speed + nx * 3) * 18 : 0);
          const rad = (shift * Math.PI) / 180;
          const cos = Math.cos(rad);
          const sin = Math.sin(rad);
          const nr =
            rVal * (0.213 + cos * 0.787 - sin * 0.213) +
            gVal * (0.715 - cos * 0.715 - sin * 0.715) +
            bVal * (0.072 - cos * 0.072 + sin * 0.928);
          const ng =
            rVal * (0.213 - cos * 0.213 + sin * 0.143) +
            gVal * (0.715 + cos * 0.285 + sin * 0.14) +
            bVal * (0.072 - cos * 0.072 - sin * 0.283);
          const nb =
            rVal * (0.213 - cos * 0.213 - sin * 0.787) +
            gVal * (0.715 - cos * 0.715 + sin * 0.715) +
            bVal * (0.072 + cos * 0.928 + sin * 0.072);
          fg = rgbToHex(nr, ng, nb);
        } else {
          fg = rgbToHex(rVal, gVal, bVal);
        }
      } else {
        if (settings.colorMapping === 'rainbow') {
          const hue =
            (nx * 180 + ny * 120 + settings.hueShift + (options.animateWaves ? time * 40 : 0)) % 360;
          const rgb = hslToRgb(hue, 0.88, Math.max(0.14, Math.min(0.75, 0.14 + lum * 0.6)));
          fg = rgbToHex(rgb.r, rgb.g, rgb.b);
        } else {
          const rgb = samplePalette(stops, lum, settings.hueShift);
          fg = rgbToHex(rgb.r, rgb.g, rgb.b);
        }
      }

      cells[r * cols + c] = { char, fg };
    }
  }

  return { cols, rows, cells };
}

export function createSampleArtworkImageData(width = 320, height = 180): ImageData {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090d16');
  bg.addColorStop(0.5, '#132238');
  bg.addColorStop(1, '#090d16');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const radGrad = ctx.createRadialGradient(width * 0.36, height * 0.42, 6, width * 0.36, height * 0.42, 68);
  radGrad.addColorStop(0, '#fef08a');
  radGrad.addColorStop(0.45, '#f97316');
  radGrad.addColorStop(0.85, '#db2777');
  radGrad.addColorStop(1, 'rgba(219, 39, 119, 0)');
  ctx.fillStyle = radGrad;
  ctx.beginPath();
  ctx.arc(width * 0.36, height * 0.42, 68, 0, Math.PI * 2);
  ctx.fill();

  const peaks: Array<[number, number, string]> = [
    [width * 0.15, height * 0.88, '#0284c7'],
    [width * 0.48, height * 0.9, '#0d9488'],
    [width * 0.78, height * 0.88, '#6366f1'],
  ];
  peaks.forEach(([cx, base, color], i) => {
    const g = ctx.createLinearGradient(cx, height * 0.3, cx, base);
    g.addColorStop(0, '#e0f2fe');
    g.addColorStop(0.35, color);
    g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx - 85, base);
    ctx.lineTo(cx, height * (0.28 + i * 0.08));
    ctx.lineTo(cx + 85, base);
    ctx.closePath();
    ctx.fill();
  });

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(width * 0.66, height * 0.34, 48, 18, -0.35, 0, Math.PI * 2);
  ctx.stroke();

  return ctx.getImageData(0, 0, width, height);
}
