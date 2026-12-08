import { useRef } from 'react';
import {
  Brush,
  Camera,
  Eraser,
  FolderOpen,
  PaintBucket,
  Pipette,
  Shuffle,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { SHADER_CATALOG } from '../core/shaders';
import { MediaSourceOptions } from '../browser/mediaConverter';
import { PaintToolState, SavedProject, ShaderId, StudioMode } from '../core/types';

interface SourceSidebarProps {
  mode: StudioMode;
  shaderId: ShaderId;
  onSelectShader: (id: ShaderId) => void;
  onRandomizeLook: () => void;
  onSaveProject: () => void;
  onCaptureShaderToFrame: () => void;
  paintState: PaintToolState;
  onUpdatePaint: (patch: Partial<PaintToolState>) => void;
  mediaOptions: MediaSourceOptions;
  onUpdateMediaOptions: (patch: Partial<MediaSourceOptions>) => void;
  onUploadImage: (file: File) => void;
  onLoadSampleMedia: () => void;
  mediaFileName: string | null;
  savedProjects: SavedProject[];
  onLoadProject: (project: SavedProject) => void;
  onDeleteProject: (id: string) => void;
  onImportProjectJson: (file: File) => void;
}

const QUICK_GLYPHS = [
  '█', '▓', '▒', '░', '●', '◎', '○', '◆',
  '★', '✦', '✧', '▲', '▼', '◄', '►', '■',
  '/', '\\', '|', '─', '═', '+', '*', '#',
  '@', '%', '&', '$', '~', ':', '.', '·',
];

const QUICK_COLORS = [
  '#38bdf8', '#22d3ee', '#34d399', '#a3e635',
  '#facc15', '#fb923c', '#fb7185', '#f472b6',
  '#a78bfa', '#818cf8', '#f8fafc', '#94a3b8',
];

export function SourceSidebar({
  mode,
  shaderId,
  onSelectShader,
  onRandomizeLook,
  onSaveProject,
  onCaptureShaderToFrame,
  paintState,
  onUpdatePaint,
  mediaOptions,
  onUpdateMediaOptions,
  onUploadImage,
  onLoadSampleMedia,
  mediaFileName,
  savedProjects,
  onLoadProject,
  onDeleteProject,
  onImportProjectJson,
}: SourceSidebarProps) {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800/90 bg-[#121721] flex flex-col overflow-y-auto">
      {mode === 'procedural' && (
        <div className="p-4 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-300">Generators</h2>
            <button
              type="button"
              onClick={onRandomizeLook}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-sky-400 hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <Shuffle className="h-3 w-3" />
              <span>Shuffle</span>
            </button>
          </div>

          <div className="space-y-1">
            {SHADER_CATALOG.map((shader) => {
              const active = shaderId === shader.id;
              return (
                <button
                  key={shader.id}
                  type="button"
                  onClick={() => onSelectShader(shader.id)}
                  className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    active
                      ? 'bg-sky-400/10 text-slate-100 ring-1 ring-sky-400/40'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold">{shader.name}</div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {shader.description}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="border-t border-slate-800/80 pt-4 space-y-2">
            <button
              type="button"
              onClick={onCaptureShaderToFrame}
              className="w-full flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#0B0E14] hover:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5 text-sky-400" />
              <span>Send Frame to Studio</span>
            </button>
            <button
              type="button"
              onClick={onSaveProject}
              className="w-full rounded-lg border border-slate-800 hover:border-slate-700 bg-transparent hover:bg-slate-800/40 px-3 py-2 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
            >
              Save Preset to Library
            </button>
          </div>
        </div>
      )}

      {mode === 'frames' && (
        <div className="p-4 space-y-5">
          <div>
            <h2 className="text-xs font-semibold text-slate-300 mb-2.5">Paint Tools</h2>
            <div className="grid grid-cols-5 gap-1.5">
              {(
                [
                  { id: 'brush', icon: Brush, label: 'Brush' },
                  { id: 'eraser', icon: Eraser, label: 'Eraser' },
                  { id: 'fill', icon: PaintBucket, label: 'Bucket Fill' },
                  { id: 'text', icon: Type, label: 'Type Text' },
                  { id: 'eyedropper', icon: Pipette, label: 'Eyedropper' },
                ] as const
              ).map(({ id, icon: Icon, label }) => {
                const active = paintState.tool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={label}
                    aria-label={label}
                    onClick={() => onUpdatePaint({ tool: id })}
                    className={`flex items-center justify-center rounded-md py-2 transition-colors ${
                      active
                        ? 'bg-sky-400 text-slate-950'
                        : 'bg-[#0B0E14] text-slate-300 border border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>
            {paintState.tool === 'text' && (
              <p className="mt-2 text-[11px] text-slate-400">
                Click any cell on the stage and type directly with your keyboard.
              </p>
            )}
          </div>

          <div className="border-t border-slate-800/80 pt-4">
            <div className="flex items-center justify-between mb-2">
              <label htmlFor="active-glyph-input" className="text-xs font-semibold text-slate-300">
                Active Glyph
              </label>
              <input
                id="active-glyph-input"
                type="text"
                maxLength={2}
                value={paintState.char}
                onChange={(e) => {
                  const val = e.target.value;
                  onUpdatePaint({ char: val ? val.slice(-1) : ' ' });
                }}
                className="w-10 h-8 rounded-md border border-slate-700 bg-[#0B0E14] text-center font-mono text-sm font-semibold text-sky-300 focus:border-sky-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-8 gap-1">
              {QUICK_GLYPHS.map((g) => {
                const active = paintState.char === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onUpdatePaint({ char: g })}
                    className={`h-7 rounded font-mono text-xs transition-colors ${
                      active
                        ? 'bg-sky-400/20 text-sky-300 ring-1 ring-sky-400'
                        : 'bg-[#0B0E14] text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-300">Ink Color</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Foreground ink color"
                  value={paintState.fg}
                  onChange={(e) => onUpdatePaint({ fg: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                />
                <span className="font-mono text-[11px] text-slate-400 uppercase">{paintState.fg}</span>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {QUICK_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Select color ${hex}`}
                  onClick={() => onUpdatePaint({ fg: hex })}
                  className={`h-6 rounded transition-transform ${
                    paintState.fg.toLowerCase() === hex ? 'ring-2 ring-white scale-105' : ''
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paintState.useBg}
                  onChange={(e) => onUpdatePaint({ useBg: e.target.checked })}
                  className="rounded border-slate-700 bg-[#0B0E14] text-sky-400 focus:ring-sky-400"
                />
                <span>Cell Background</span>
              </label>
              {paintState.useBg && (
                <input
                  type="color"
                  aria-label="Cell background color"
                  value={paintState.bg}
                  onChange={(e) => onUpdatePaint({ bg: e.target.value })}
                  className="h-6 w-8 cursor-pointer rounded border border-slate-700 bg-transparent p-0"
                />
              )}
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4 space-y-3">
            <div>
              <span className="text-xs font-semibold text-slate-300 block mb-2">Brush Size</span>
              <div className="grid grid-cols-3 gap-1.5">
                {([1, 2, 3] as const).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onUpdatePaint({ brushSize: size })}
                    className={`py-1.5 rounded-md text-xs font-mono tabular-nums transition-colors ${
                      paintState.brushSize === size
                        ? 'bg-slate-800 text-sky-300 ring-1 ring-sky-400/50'
                        : 'bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {size}×{size}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer pt-1">
              <span>Onion Skinning</span>
              <input
                type="checkbox"
                checked={paintState.onionSkin}
                onChange={(e) => onUpdatePaint({ onionSkin: e.target.checked })}
                className="rounded border-slate-700 bg-[#0B0E14] text-sky-400 focus:ring-sky-400"
              />
            </label>

            <button
              type="button"
              onClick={onSaveProject}
              className="w-full rounded-lg border border-slate-700 bg-[#0B0E14] hover:bg-slate-800/70 px-3 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              Save Animation to Library
            </button>
          </div>
        </div>
      )}

      {mode === 'media' && (
        <div className="p-4 space-y-5">
          <div>
            <h2 className="text-xs font-semibold text-slate-300 mb-2.5">Image Source</h2>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadImage(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-700 bg-[#0B0E14] hover:border-sky-400/60 hover:bg-slate-800/40 px-4 py-6 text-center transition-colors"
            >
              <Upload className="h-5 w-5 text-sky-400" />
              <span className="text-xs font-medium text-slate-200">Upload Image File</span>
              <span className="text-[11px] text-slate-400">PNG, JPG, WebP, or GIF</span>
            </button>

            {mediaFileName && (
              <p className="mt-2 truncate text-[11px] text-slate-400" title={mediaFileName}>
                Active: {mediaFileName}
              </p>
            )}

            <button
              type="button"
              onClick={onLoadSampleMedia}
              className="mt-2.5 w-full rounded-lg border border-slate-800 bg-transparent hover:bg-slate-800/50 px-3 py-2 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
            >
              Load Sample Prism Scene
            </button>
          </div>

          <div className="border-t border-slate-800/80 pt-4 space-y-4">
            <h3 className="text-xs font-semibold text-slate-300">Conversion Controls</h3>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Preserve Source Colors</span>
              <input
                type="checkbox"
                checked={mediaOptions.useOriginalColors}
                onChange={(e) => onUpdateMediaOptions({ useOriginalColors: e.target.checked })}
                className="rounded border-slate-700 bg-[#0B0E14] text-sky-400"
              />
            </label>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-300">Color Saturation</span>
                <span className="font-mono tabular-nums text-slate-400">
                  {Math.round(mediaOptions.saturation * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.05}
                value={mediaOptions.saturation}
                onChange={(e) => onUpdateMediaOptions({ saturation: parseFloat(e.target.value) })}
                className="studio-slider"
              />
            </div>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Invert Luminance</span>
              <input
                type="checkbox"
                checked={mediaOptions.invertBrightness}
                onChange={(e) => onUpdateMediaOptions({ invertBrightness: e.target.checked })}
                className="rounded border-slate-700 bg-[#0B0E14] text-sky-400"
              />
            </label>

            <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
              <span>Animate Wave Shimmer</span>
              <input
                type="checkbox"
                checked={mediaOptions.animateWaves}
                onChange={(e) => onUpdateMediaOptions({ animateWaves: e.target.checked })}
                className="rounded border-slate-700 bg-[#0B0E14] text-sky-400"
              />
            </label>
          </div>
        </div>
      )}

      {mode === 'library' && (
        <div className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-slate-300">Saved Projects</h2>
            <span className="text-xs font-mono tabular-nums text-slate-400">
              {savedProjects.length}
            </span>
          </div>

          <input
            ref={jsonInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportProjectJson(file);
              e.target.value = '';
            }}
          />

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onSaveProject}
              className="flex-1 rounded-lg bg-sky-400 hover:bg-sky-300 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap"
            >
              Save Current
            </button>
            <button
              type="button"
              onClick={() => jsonInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Import</span>
            </button>
          </div>

          <div className="space-y-1.5 pt-1">
            {savedProjects.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 p-4 text-center">
                <p className="text-xs text-slate-400">
                  No saved animations yet. Click Save Current to store your configuration locally.
                </p>
              </div>
            ) : (
              savedProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="group flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 hover:border-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => onLoadProject(proj)}
                    className="flex-1 text-left min-w-0"
                  >
                    <div className="truncate text-xs font-semibold text-slate-200 group-hover:text-sky-300">
                      {proj.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400 tabular-nums">
                      {proj.mode === 'frames'
                        ? `${proj.frames?.length ?? 1} frames`
                        : proj.shaderId}{' '}
                      · {proj.settings.cols}×{proj.settings.rows}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${proj.name}`}
                    onClick={() => onDeleteProject(proj.id)}
                    className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
