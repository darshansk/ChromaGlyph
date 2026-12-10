import { CHARSET_PRESETS, PALETTES } from '../core/palettes';
import { CellFillMode, ColorMappingMode, DitherMode, EngineSettings } from '../core/types';

interface InspectorPanelProps {
  settings: EngineSettings;
  onUpdate: (patch: Partial<EngineSettings>) => void;
  onGridResize: (cols: number, rows: number) => void;
}

const COLOR_MAPPINGS: Array<{ id: ColorMappingMode; label: string }> = [
  { id: 'luminance', label: 'Luminance' },
  { id: 'spatial', label: 'Spatial' },
  { id: 'rainbow', label: 'Spectrum' },
  { id: 'radial', label: 'Radial' },
  { id: 'banded', label: 'Banded' },
];

const FILL_MODES: Array<{ id: CellFillMode; label: string }> = [
  { id: 'foreground', label: 'Glyph' },
  { id: 'tinted-bg', label: 'Tinted' },
  { id: 'inverted', label: 'Block' },
];

const DITHER_MODES: Array<{ id: DitherMode; label: string }> = [
  { id: 'none', label: 'Off' },
  { id: 'bayer4', label: '4×4 Bayer' },
  { id: 'bayer8', label: '8×8 Bayer' },
];

export function InspectorPanel({ settings, onUpdate, onGridResize }: InspectorPanelProps) {
  return (
    <aside className="w-72 shrink-0 border-l border-slate-800/90 bg-[#121721] flex flex-col overflow-y-auto p-4 space-y-5">
      <div>
        <h2 className="text-xs font-semibold text-slate-300 mb-3">Color Palette</h2>
        <div className="grid grid-cols-2 gap-1.5">
          {PALETTES.map((pal) => {
            const active = settings.paletteId === pal.id;
            return (
              <button
                key={pal.id}
                type="button"
                onClick={() => onUpdate({ paletteId: pal.id })}
                className={`rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                  active
                    ? 'bg-sky-400/10 ring-1 ring-sky-400/60'
                    : 'bg-[#0B0E14] border border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="truncate text-[11px] font-medium text-slate-200">{pal.name}</div>
                <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full">
                  {pal.stops.map((hex, i) => (
                    <span key={i} className="flex-1" style={{ backgroundColor: hex }} />
                  ))}
                </div>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onUpdate({ paletteId: 'custom' })}
          className={`mt-2 w-full rounded-lg px-2.5 py-2 text-left transition-colors ${
            settings.paletteId === 'custom'
              ? 'bg-sky-400/10 ring-1 ring-sky-400/60'
              : 'bg-[#0B0E14] border border-slate-800 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-slate-200">Custom 4-Stop Gradient</span>
            <span className="text-[10px] text-slate-400">
              {settings.paletteId === 'custom' ? 'Active' : 'Select'}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {settings.customStops.map((stop, idx) => (
              <input
                key={idx}
                type="color"
                aria-label={`Custom gradient stop ${idx + 1}`}
                value={stop}
                onChange={(e) => {
                  const next = [...settings.customStops];
                  next[idx] = e.target.value;
                  onUpdate({ paletteId: 'custom', customStops: next });
                }}
                className="h-6 flex-1 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
              />
            ))}
          </div>
        </button>
      </div>

      <div className="border-t border-slate-800/80 pt-4 space-y-3">
        <div>
          <span className="text-xs font-semibold text-slate-300 block mb-2">Color Mapping</span>
          <div className="grid grid-cols-3 gap-1">
            {COLOR_MAPPINGS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdate({ colorMapping: m.id })}
                className={`rounded-md py-1.5 px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  settings.colorMapping === m.id
                    ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-400/40'
                    : 'bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold text-slate-300 block mb-2">Cell Rendering</span>
          <div className="grid grid-cols-3 gap-1">
            {FILL_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdate({ cellFillMode: m.id })}
                className={`rounded-md py-1.5 px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  settings.cellFillMode === m.id
                    ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-400/40'
                    : 'bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="text-xs font-semibold text-slate-300 block mb-2">Ordered Dithering</span>
          <div className="grid grid-cols-3 gap-1">
            {DITHER_MODES.map((m) => {
              const active = (settings.ditherMode ?? 'none') === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdate({ ditherMode: m.id })}
                  className={`rounded-md py-1.5 px-2 text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-400/40'
                      : 'bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80 pt-4 space-y-2.5">
        <label htmlFor="charset-select" className="text-xs font-semibold text-slate-300 block">
          Character Ramp
        </label>
        <select
          id="charset-select"
          value={settings.charsetId}
          onChange={(e) => onUpdate({ charsetId: e.target.value })}
          className="w-full rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
        >
          {CHARSET_PRESETS.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
          <option value="custom">Custom Ramp</option>
        </select>

        {settings.charsetId === 'custom' && (
          <input
            type="text"
            value={settings.customCharset}
            onChange={(e) => onUpdate({ customCharset: e.target.value || ' .:#@' })}
            placeholder="Dark to dense (e.g.  .:=+*#%@)"
            className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] px-3 py-1.5 font-mono text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          />
        )}
      </div>

      <div className="border-t border-slate-800/80 pt-4 space-y-3.5">
        <h3 className="text-xs font-semibold text-slate-300">Motion & Optics</h3>

        <SliderRow
          label="Animation Speed"
          valueLabel={`${settings.speed.toFixed(2)}×`}
          min={0.1}
          max={3}
          step={0.05}
          value={settings.speed}
          onChange={(v) => onUpdate({ speed: v })}
        />

        <SliderRow
          label="Pattern Scale"
          valueLabel={`${settings.scale.toFixed(2)}×`}
          min={0.4}
          max={2.4}
          step={0.05}
          value={settings.scale}
          onChange={(v) => onUpdate({ scale: v })}
        />

        <SliderRow
          label="Contrast"
          valueLabel={`${settings.contrast.toFixed(2)}`}
          min={0.5}
          max={2.2}
          step={0.05}
          value={settings.contrast}
          onChange={(v) => onUpdate({ contrast: v })}
        />

        <SliderRow
          label="Hue Rotation"
          valueLabel={`${Math.round(settings.hueShift)}°`}
          min={0}
          max={360}
          step={5}
          value={settings.hueShift}
          onChange={(v) => onUpdate({ hueShift: v })}
        />

        <SliderRow
          label="Phosphor Glow"
          valueLabel={`${settings.glow}px`}
          min={0}
          max={14}
          step={1}
          value={settings.glow}
          onChange={(v) => onUpdate({ glow: v })}
        />
      </div>

      <div className="border-t border-slate-800/80 pt-4 space-y-3.5">
        <h3 className="text-xs font-semibold text-slate-300">Grid Geometry</h3>

        <SliderRow
          label="Columns"
          valueLabel={`${settings.cols}`}
          min={32}
          max={140}
          step={2}
          value={settings.cols}
          onChange={(v) => onGridResize(v, settings.rows)}
        />

        <SliderRow
          label="Rows"
          valueLabel={`${settings.rows}`}
          min={16}
          max={60}
          step={1}
          value={settings.rows}
          onChange={(v) => onGridResize(settings.cols, v)}
        />

        <SliderRow
          label="Glyph Size"
          valueLabel={`${settings.fontSize}px`}
          min={10}
          max={24}
          step={1}
          value={settings.fontSize}
          onChange={(v) => onUpdate({ fontSize: v })}
        />

        <div className="flex items-center justify-between pt-1">
          <span className="text-xs text-slate-300">Stage Backdrop</span>
          <input
            type="color"
            aria-label="Stage backdrop color"
            value={settings.bgColor}
            onChange={(e) => onUpdate({ bgColor: e.target.value })}
            className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
          />
        </div>

        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
          <span>CRT Scanlines</span>
          <input
            type="checkbox"
            checked={settings.scanlines}
            onChange={(e) => onUpdate({ scanlines: e.target.checked })}
            className="rounded border-slate-700 bg-[#0B0E14] text-sky-400"
          />
        </label>

        <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
          <span>Pointer Physics</span>
          <input
            type="checkbox"
            checked={settings.mouseReactive}
            onChange={(e) => onUpdate({ mouseReactive: e.target.checked })}
            className="rounded border-slate-700 bg-[#0B0E14] text-sky-400"
          />
        </label>
      </div>
    </aside>
  );
}

interface SliderRowProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

function SliderRow({ label, valueLabel, min, max, step, value, onChange }: SliderRowProps) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1.5">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono tabular-nums text-slate-400">{valueLabel}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}
