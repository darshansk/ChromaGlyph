import { useCallback, useEffect, useRef, useState } from 'react';
import { Grid3X3, Maximize2, Minimize2, Pause, Play, RotateCcw, StepForward } from 'lucide-react';
import { AgentSdkView } from './components/AgentSdkView';
import { ExportModal } from './components/ExportModal';
import { FrameTimeline } from './components/FrameTimeline';
import { InspectorPanel } from './components/InspectorPanel';
import { SourceSidebar } from './components/SourceSidebar';
import { TopBar } from './components/TopBar';
import {
  AGENT_STATE_PRESETS,
  AgentState,
  AsciiGrid,
  CHARSET_PRESETS,
  EngineSettings,
  PaintToolState,
  PALETTES,
  PointerState,
  SavedProject,
  ShaderId,
  StudioMode,
} from './core/index';
import { generateShaderFrame, resetShaderState, SHADER_CATALOG } from './core/shaders';
import { getCellDimensions, renderAsciiGridToCanvas } from './browser/canvasRenderer';
import {
  convertImageToAsciiGrid,
  createSampleArtworkImageData,
  MediaSourceOptions,
} from './browser/mediaConverter';
import { cloneGrid, createEmptyGrid, createSampleSpriteFrames, resizeGrid } from './browser/samples';

const STORAGE_KEY = 'chromaglyph_saved_projects_v1';

const DEFAULT_SETTINGS: EngineSettings = {
  cols: 68,
  rows: 28,
  fontSize: 15,
  fps: 30,
  speed: 1.0,
  scale: 1.0,
  contrast: 1.15,
  hueShift: 0,
  glow: 4,
  scanlines: false,
  mouseReactive: true,
  paletteId: 'prism',
  customStops: ['#0f172a', '#0ea5e9', '#34d399', '#facc15'],
  colorMapping: 'luminance',
  cellFillMode: 'foreground',
  charsetId: 'standard',
  customCharset: ' .:-=+*#%@',
  bgColor: '#07090e',
  ditherMode: 'none',
};

const DEFAULT_PAINT: PaintToolState = {
  tool: 'brush',
  char: '█',
  fg: '#38bdf8',
  bg: '#0f172a',
  useBg: false,
  brushSize: 1,
  onionSkin: true,
};

const DEFAULT_MEDIA_OPTIONS: MediaSourceOptions = {
  useOriginalColors: true,
  saturation: 1.25,
  invertBrightness: false,
  animateWaves: true,
};

export default function App() {
  const [mode, setMode] = useState<StudioMode>('procedural');
  const [shaderId, setShaderId] = useState<ShaderId>('plasma');
  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_SETTINGS);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showEditGrid, setShowEditGrid] = useState<boolean>(true);
  const [notice, setNotice] = useState<string | null>(null);

  const [frames, setFrames] = useState<AsciiGrid[]>(() =>
    createSampleSpriteFrames(DEFAULT_SETTINGS.cols, DEFAULT_SETTINGS.rows)
  );
  const [currentFrameIndex, setCurrentFrameIndex] = useState<number>(0);
  const [paintState, setPaintState] = useState<PaintToolState>(DEFAULT_PAINT);
  const [hoverCell, setHoverCell] = useState<{ col: number; row: number } | null>(null);
  const [textCursor, setTextCursor] = useState<{ col: number; row: number } | null>(null);

  const [mediaImageData, setMediaImageData] = useState<ImageData | null>(null);
  const [mediaFileName, setMediaFileName] = useState<string | null>('Sample Prism Scene');
  const [mediaOptions, setMediaOptions] = useState<MediaSourceOptions>(DEFAULT_MEDIA_OPTIONS);

  const [savedProjects, setSavedProjects] = useState<SavedProject[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SavedProject[]) : [];
    } catch {
      return [];
    }
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const timeRef = useRef<number>(0);
  const lastGridRef = useRef<AsciiGrid>(createEmptyGrid(DEFAULT_SETTINGS.cols, DEFAULT_SETTINGS.rows));
  const pointerRef = useRef<PointerState>({ x: 0.5, y: 0.5, active: false, down: false, pulse: 0 });
  const isDrawingRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  useEffect(() => {
    setMediaImageData(createSampleArtworkImageData(320, 180));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProjects));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedProjects]);

  const updateSettings = useCallback((patch: Partial<EngineSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleGridResize = useCallback((newCols: number, newRows: number) => {
    setSettings((prev) => ({ ...prev, cols: newCols, rows: newRows }));
    setFrames((prev) => prev.map((f) => resizeGrid(f, newCols, newRows)));
  }, []);

  const handleRandomizeLook = useCallback(() => {
    const randomShader = SHADER_CATALOG[Math.floor(Math.random() * SHADER_CATALOG.length)].id;
    const randomPalette = PALETTES[Math.floor(Math.random() * PALETTES.length)].id;
    const randomCharset = CHARSET_PRESETS[Math.floor(Math.random() * CHARSET_PRESETS.length)].id;
    const mappings: EngineSettings['colorMapping'][] = ['luminance', 'spatial', 'rainbow', 'radial', 'banded'];
    const randomMapping = mappings[Math.floor(Math.random() * mappings.length)];
    resetShaderState();
    setShaderId(randomShader);
    setSettings((prev) => ({
      ...prev,
      paletteId: randomPalette,
      charsetId: randomCharset,
      colorMapping: randomMapping,
      hueShift: Math.floor(Math.random() * 12) * 30,
    }));
  }, []);

  const handleApplyAgentState = useCallback(
    (state: AgentState) => {
      const preset = AGENT_STATE_PRESETS[state];
      if (!preset) return;
      resetShaderState();
      setShaderId(preset.shader);
      setSettings((prev) => ({
        ...prev,
        paletteId: preset.paletteId,
        charsetId: preset.charsetId,
        colorMapping: preset.colorMapping,
        speed: preset.speed,
        scale: preset.scale,
      }));
      setMode('procedural');
      setIsPlaying(true);
      showToast(`Loaded "${preset.label}" preset.`);
    },
    [showToast]
  );

  useEffect(() => {
    if (mode === 'sdk') return;

    let rafId = 0;
    let lastTimestamp = performance.now();
    let frameAccumulator = 0;

    const renderTick = (now: number) => {
      const rawDt = Math.min(0.1, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const frameInterval = 1 / Math.max(1, settings.fps);
      frameAccumulator += rawDt;

      if (pointerRef.current.pulse > 0) {
        pointerRef.current.pulse = Math.max(0, pointerRef.current.pulse - rawDt * 1.6);
      }

      if (frameAccumulator >= frameInterval) {
        const stepDt = frameAccumulator;
        frameAccumulator = frameAccumulator % frameInterval;

        if (isPlaying) {
          timeRef.current += stepDt;
        }

        if (mode === 'procedural' || mode === 'library') {
          const grid = generateShaderFrame(
            shaderId,
            timeRef.current,
            isPlaying ? stepDt : 0,
            settings,
            pointerRef.current
          );
          lastGridRef.current = grid;
          if (canvasRef.current) {
            renderAsciiGridToCanvas(canvasRef.current, grid, settings);
          }
        } else if (mode === 'media') {
          if (mediaImageData) {
            const grid = convertImageToAsciiGrid(
              mediaImageData,
              settings,
              mediaOptions,
              timeRef.current
            );
            lastGridRef.current = grid;
            if (canvasRef.current) {
              renderAsciiGridToCanvas(canvasRef.current, grid, settings);
            }
          }
        } else if (mode === 'frames') {
          if (isPlaying && frames.length > 1) {
            setCurrentFrameIndex((idx) => (idx + 1) % frames.length);
          }
        }
      }

      rafId = requestAnimationFrame(renderTick);
    };

    rafId = requestAnimationFrame(renderTick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, shaderId, settings, isPlaying, mediaImageData, mediaOptions, frames.length]);

  useEffect(() => {
    if (mode !== 'frames' || !canvasRef.current) return;
    const currentGrid = frames[currentFrameIndex] ?? frames[0];
    if (!currentGrid) return;
    lastGridRef.current = currentGrid;
    const prevIdx = (currentFrameIndex - 1 + frames.length) % frames.length;
    const onionGrid =
      paintState.onionSkin && !isPlaying && frames.length > 1 && prevIdx !== currentFrameIndex
        ? frames[prevIdx]
        : null;

    renderAsciiGridToCanvas(canvasRef.current, currentGrid, settings, {
      onionGrid,
      hoverCell: !isPlaying ? hoverCell ?? textCursor : null,
      showGridLines: showEditGrid && !isPlaying,
    });
  }, [mode, frames, currentFrameIndex, settings, paintState.onionSkin, isPlaying, hoverCell, textCursor, showEditGrid]);

  const applyPaintAt = useCallback(
    (col: number, row: number) => {
      if (mode !== 'frames') return;

      if (paintState.tool === 'eyedropper') {
        const current = frames[currentFrameIndex];
        const cell = current?.cells[row * current.cols + col];
        if (cell) {
          setPaintState((prev) => ({
            ...prev,
            char: cell.char === ' ' ? prev.char : cell.char,
            fg: cell.fg,
            bg: cell.bg ?? prev.bg,
            useBg: Boolean(cell.bg),
            tool: 'brush',
          }));
        }
        return;
      }

      if (paintState.tool === 'text') {
        setTextCursor({ col, row });
        return;
      }

      if (paintState.tool === 'fill') {
        setFrames((prev) => {
          const next = [...prev];
          const grid = cloneGrid(next[currentFrameIndex]);
          const target = grid.cells[row * grid.cols + col];
          if (!target) return prev;
          const targetChar = target.char;
          const targetFg = target.fg;
          const fillChar = paintState.char || '█';
          const fillFg = paintState.fg;
          const fillBg = paintState.useBg ? paintState.bg : undefined;
          if (targetChar === fillChar && targetFg === fillFg && target.bg === fillBg) return prev;

          const queue: Array<[number, number]> = [[col, row]];
          const visited = new Uint8Array(grid.cols * grid.rows);
          while (queue.length > 0) {
            const [cx, cy] = queue.shift()!;
            if (cx < 0 || cx >= grid.cols || cy < 0 || cy >= grid.rows) continue;
            const idx = cy * grid.cols + cx;
            if (visited[idx]) continue;
            const cell = grid.cells[idx];
            if (cell.char !== targetChar || cell.fg !== targetFg) continue;
            visited[idx] = 1;
            grid.cells[idx] = { char: fillChar, fg: fillFg, bg: fillBg };
            queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
          }
          next[currentFrameIndex] = grid;
          return next;
        });
        return;
      }

      const radius = paintState.brushSize - 1;
      setFrames((prev) => {
        const next = [...prev];
        const grid = cloneGrid(next[currentFrameIndex]);
        for (let dr = -radius; dr <= radius; dr++) {
          for (let dc = -radius; dc <= radius; dc++) {
            const rr = row + dr;
            const cc = col + dc;
            if (rr < 0 || rr >= grid.rows || cc < 0 || cc >= grid.cols) continue;
            const idx = rr * grid.cols + cc;
            if (paintState.tool === 'eraser') {
              grid.cells[idx] = { char: ' ', fg: paintState.fg, bg: undefined };
            } else {
              grid.cells[idx] = {
                char: paintState.char || '█',
                fg: paintState.fg,
                bg: paintState.useBg ? paintState.bg : undefined,
              };
            }
          }
        }
        next[currentFrameIndex] = grid;
        return next;
      });
    },
    [mode, paintState, frames, currentFrameIndex]
  );

  const getCellFromMouseEvent = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const { cellW, cellH } = getCellDimensions(settings.fontSize);
      const scaleX = (settings.cols * cellW) / Math.max(1, rect.width);
      const scaleY = (settings.rows * cellH) / Math.max(1, rect.height);
      const x = (e.clientX - rect.left) * scaleX;
      const y = (e.clientY - rect.top) * scaleY;
      const col = Math.max(0, Math.min(settings.cols - 1, Math.floor(x / cellW)));
      const row = Math.max(0, Math.min(settings.rows - 1, Math.floor(y / cellH)));
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
      return { col, row, nx, ny };
    },
    [settings.fontSize, settings.cols, settings.rows]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (mode === 'frames' && paintState.tool === 'text' && textCursor && !isPlaying) {
        if (e.key === 'Escape') {
          setTextCursor(null);
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          const prevCol = Math.max(0, textCursor.col - 1);
          setFrames((prev) => {
            const next = [...prev];
            const grid = cloneGrid(next[currentFrameIndex]);
            grid.cells[textCursor.row * grid.cols + prevCol] = { char: ' ', fg: paintState.fg };
            next[currentFrameIndex] = grid;
            return next;
          });
          setTextCursor({ col: prevCol, row: textCursor.row });
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          setTextCursor({
            col: textCursor.col,
            row: Math.min(settings.rows - 1, textCursor.row + 1),
          });
          return;
        }
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          setFrames((prev) => {
            const next = [...prev];
            const grid = cloneGrid(next[currentFrameIndex]);
            grid.cells[textCursor.row * grid.cols + textCursor.col] = {
              char: e.key,
              fg: paintState.fg,
              bg: paintState.useBg ? paintState.bg : undefined,
            };
            next[currentFrameIndex] = grid;
            return next;
          });
          setTextCursor({
            col: Math.min(settings.cols - 1, textCursor.col + 1),
            row: textCursor.row,
          });
          return;
        }
      }

      if (e.code === 'Space' && mode !== 'sdk') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, paintState, textCursor, isPlaying, currentFrameIndex, settings.cols, settings.rows]);

  const handleStepForward = () => {
    setIsPlaying(false);
    if (mode === 'frames') {
      setCurrentFrameIndex((idx) => (idx + 1) % frames.length);
    } else {
      timeRef.current += 0.08;
      if (mode === 'procedural' || mode === 'library') {
        const grid = generateShaderFrame(shaderId, timeRef.current, 0.08, settings, pointerRef.current);
        lastGridRef.current = grid;
        if (canvasRef.current) renderAsciiGridToCanvas(canvasRef.current, grid, settings);
      } else if (mode === 'media' && mediaImageData) {
        const grid = convertImageToAsciiGrid(mediaImageData, settings, mediaOptions, timeRef.current);
        lastGridRef.current = grid;
        if (canvasRef.current) renderAsciiGridToCanvas(canvasRef.current, grid, settings);
      }
    }
  };

  const handleReset = () => {
    timeRef.current = 0;
    resetShaderState();
    if (mode === 'frames') {
      setCurrentFrameIndex(0);
    }
  };

  const handleCaptureShaderToFrame = () => {
    const captured = cloneGrid(lastGridRef.current);
    setFrames((prev) => [...prev, captured]);
    setCurrentFrameIndex(frames.length);
    setMode('frames');
    setIsPlaying(false);
    showToast('Captured shader frame into Frame Studio.');
  };

  const handleUploadImage = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const offscreen = document.createElement('canvas');
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        offscreen.width = Math.max(1, Math.round(img.width * scale));
        offscreen.height = Math.max(1, Math.round(img.height * scale));
        const ctx = offscreen.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, offscreen.width, offscreen.height);
        setMediaImageData(ctx.getImageData(0, 0, offscreen.width, offscreen.height));
        setMediaFileName(file.name);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProject = () => {
    const shaderName = SHADER_CATALOG.find((s) => s.id === shaderId)?.name ?? 'Custom Animation';
    const projectName =
      mode === 'frames'
        ? `Sprite Sequence (${frames.length}f)`
        : mode === 'media'
        ? `Media: ${mediaFileName || 'Image'}`
        : `${shaderName}`;
    const newProj: SavedProject = {
      id: `proj_${Date.now()}`,
      name: projectName,
      updatedAt: Date.now(),
      mode: mode === 'library' || mode === 'sdk' ? 'procedural' : mode,
      shaderId,
      settings: { ...settings },
      frames: mode === 'frames' ? frames.map(cloneGrid) : undefined,
    };
    setSavedProjects((prev) => [newProj, ...prev]);
    showToast(`Saved "${projectName}" to Library.`);
  };

  const handleLoadProject = (proj: SavedProject) => {
    setSettings({ ...proj.settings });
    setShaderId(proj.shaderId);
    if (proj.frames && proj.frames.length > 0) {
      setFrames(proj.frames.map(cloneGrid));
      setCurrentFrameIndex(0);
    }
    setMode(proj.mode);
    showToast(`Loaded "${proj.name}".`);
  };

  const handleImportProjectJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result as string) as SavedProject;
        if (!parsed.settings || !parsed.mode) throw new Error('Invalid format');
        handleLoadProject(parsed);
        setSavedProjects((prev) => [{ ...parsed, id: `proj_${Date.now()}` }, ...prev]);
      } catch {
        showToast('Could not import JSON file: invalid ChromaGlyph project format.');
      }
    };
    reader.readAsText(file);
  };

  const toggleFullscreen = () => {
    if (!stageContainerRef.current) return;
    if (!document.fullscreenElement) {
      stageContainerRef.current.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const currentProjectSnapshot: SavedProject = {
    id: 'current',
    name:
      mode === 'frames'
        ? 'ChromaGlyph Sprite'
        : SHADER_CATALOG.find((s) => s.id === shaderId)?.name ?? 'ChromaGlyph',
    updatedAt: Date.now(),
    mode: mode === 'library' || mode === 'sdk' ? 'procedural' : mode,
    shaderId,
    settings,
    frames: mode === 'frames' ? frames : undefined,
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#0B0E14] text-slate-100">
      <TopBar mode={mode} onModeChange={setMode} onOpenExport={() => setExportOpen(true)} />

      {mode === 'sdk' ? (
        <AgentSdkView
          settings={settings}
          shaderId={shaderId}
          onApplyAgentState={handleApplyAgentState}
        />
      ) : (
        <div className="flex-1 min-h-0 flex">
          <SourceSidebar
            mode={mode}
            shaderId={shaderId}
            onSelectShader={(id) => {
              resetShaderState();
              setShaderId(id);
              setIsPlaying(true);
            }}
            onRandomizeLook={handleRandomizeLook}
            onSaveProject={handleSaveProject}
            onCaptureShaderToFrame={handleCaptureShaderToFrame}
            paintState={paintState}
            onUpdatePaint={(patch) => setPaintState((prev) => ({ ...prev, ...patch }))}
            mediaOptions={mediaOptions}
            onUpdateMediaOptions={(patch) => setMediaOptions((prev) => ({ ...prev, ...patch }))}
            onUploadImage={handleUploadImage}
            onLoadSampleMedia={() => {
              setMediaImageData(createSampleArtworkImageData(320, 180));
              setMediaFileName('Sample Prism Scene');
            }}
            mediaFileName={mediaFileName}
            savedProjects={savedProjects}
            onLoadProject={handleLoadProject}
            onDeleteProject={(id) => setSavedProjects((prev) => prev.filter((p) => p.id !== id))}
            onImportProjectJson={handleImportProjectJson}
          />

          <main ref={stageContainerRef} className="flex-1 min-w-0 flex flex-col bg-[#0B0E14]">
            <div className="h-12 shrink-0 border-b border-slate-800/90 bg-[#0E121A] px-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-3.5 w-3.5 text-sky-400" />
                      <span>Pause</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5 text-sky-400" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleStepForward}
                  title="Step Forward"
                  aria-label="Step Forward"
                  className="rounded-md border border-slate-800 bg-[#0B0E14] hover:bg-slate-800 p-1.5 text-slate-300 transition-colors"
                >
                  <StepForward className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  title="Reset Clock"
                  aria-label="Reset Clock"
                  className="rounded-md border border-slate-800 bg-[#0B0E14] hover:bg-slate-800 p-1.5 text-slate-300 transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>

                <div className="ml-3 flex items-center gap-2.5">
                  <span className="text-xs text-slate-400 whitespace-nowrap">FPS</span>
                  <input
                    type="range"
                    aria-label="Frames per second"
                    min={4}
                    max={60}
                    step={1}
                    value={settings.fps}
                    onChange={(e) => updateSettings({ fps: parseInt(e.target.value, 10) })}
                    className="studio-slider w-24"
                  />
                  <span className="w-7 text-right font-mono text-xs tabular-nums text-slate-200">
                    {settings.fps}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4">
                {notice && (
                  <span className="text-xs font-medium text-sky-300 whitespace-nowrap">{notice}</span>
                )}
                <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
                  <span>
                    {settings.cols} × {settings.rows}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{(settings.cols * settings.rows).toLocaleString()} cells</span>
                </div>

                {mode === 'frames' && (
                  <button
                    type="button"
                    onClick={() => setShowEditGrid((g) => !g)}
                    title="Toggle Cell Grid"
                    aria-label="Toggle Cell Grid"
                    className={`rounded-md p-1.5 border transition-colors ${
                      showEditGrid
                        ? 'border-sky-400/50 bg-sky-400/10 text-sky-300'
                        : 'border-slate-800 bg-[#0B0E14] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Grid3X3 className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Stage'}
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Stage'}
                  className="rounded-md border border-slate-800 bg-[#0B0E14] hover:bg-slate-800 p-1.5 text-slate-300 transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-6">
              <div className="rounded-xl border border-slate-800/90 bg-[#07090e] p-3 shadow-2xl">
                <canvas
                  ref={canvasRef}
                  onMouseMove={(e) => {
                    const pos = getCellFromMouseEvent(e);
                    if (!pos) return;
                    pointerRef.current.x = pos.nx;
                    pointerRef.current.y = pos.ny;
                    pointerRef.current.active = true;
                    if (mode === 'frames' && !isPlaying) {
                      setHoverCell({ col: pos.col, row: pos.row });
                      if (isDrawingRef.current && (paintState.tool === 'brush' || paintState.tool === 'eraser')) {
                        applyPaintAt(pos.col, pos.row);
                      }
                    }
                  }}
                  onMouseLeave={() => {
                    pointerRef.current.active = false;
                    isDrawingRef.current = false;
                    setHoverCell(null);
                  }}
                  onMouseDown={(e) => {
                    const pos = getCellFromMouseEvent(e);
                    if (!pos) return;
                    pointerRef.current.x = pos.nx;
                    pointerRef.current.y = pos.ny;
                    pointerRef.current.down = true;
                    pointerRef.current.pulse = 1;
                    if (mode === 'frames' && !isPlaying) {
                      isDrawingRef.current = true;
                      applyPaintAt(pos.col, pos.row);
                    }
                  }}
                  onMouseUp={() => {
                    pointerRef.current.down = false;
                    isDrawingRef.current = false;
                  }}
                  className={`block select-none rounded ${
                    mode === 'frames' && !isPlaying ? 'cursor-crosshair' : 'cursor-pointer'
                  }`}
                />
              </div>
            </div>

            {mode === 'frames' && (
              <FrameTimeline
                frames={frames}
                currentFrameIndex={currentFrameIndex}
                bgColor={settings.bgColor}
                onSelectFrame={(idx) => {
                  setIsPlaying(false);
                  setCurrentFrameIndex(idx);
                }}
                onAddFrame={() => {
                  setIsPlaying(false);
                  setFrames((prev) => {
                    const next = [...prev];
                    next.splice(
                      currentFrameIndex + 1,
                      0,
                      createEmptyGrid(settings.cols, settings.rows, paintState.fg)
                    );
                    return next;
                  });
                  setCurrentFrameIndex((idx) => idx + 1);
                }}
                onDuplicateFrame={() => {
                  setIsPlaying(false);
                  setFrames((prev) => {
                    const next = [...prev];
                    next.splice(currentFrameIndex + 1, 0, cloneGrid(prev[currentFrameIndex]));
                    return next;
                  });
                  setCurrentFrameIndex((idx) => idx + 1);
                }}
                onDeleteFrame={() => {
                  if (frames.length <= 1) return;
                  setIsPlaying(false);
                  setFrames((prev) => prev.filter((_, i) => i !== currentFrameIndex));
                  setCurrentFrameIndex((idx) => Math.max(0, idx - 1));
                }}
                onClearFrame={() => {
                  setIsPlaying(false);
                  setFrames((prev) => {
                    const next = [...prev];
                    next[currentFrameIndex] = createEmptyGrid(settings.cols, settings.rows, paintState.fg);
                    return next;
                  });
                }}
                onNudgeFrame={(dx, dy) => {
                  setIsPlaying(false);
                  setFrames((prev) => {
                    const next = [...prev];
                    const src = prev[currentFrameIndex];
                    const dst = createEmptyGrid(src.cols, src.rows, paintState.fg);
                    for (let r = 0; r < src.rows; r++) {
                      for (let c = 0; c < src.cols; c++) {
                        const nr = (r + dy + src.rows) % src.rows;
                        const nc = (c + dx + src.cols) % src.cols;
                        dst.cells[nr * src.cols + nc] = { ...src.cells[r * src.cols + c] };
                      }
                    }
                    next[currentFrameIndex] = dst;
                    return next;
                  });
                }}
              />
            )}
          </main>

          <InspectorPanel
            settings={settings}
            onUpdate={updateSettings}
            onGridResize={handleGridResize}
          />
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        getCurrentGrid={() => lastGridRef.current}
        canvasRef={canvasRef}
        settings={settings}
        projectSnapshot={currentProjectSnapshot}
      />
    </div>
  );
}
