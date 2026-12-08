import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CopyPlus, Eraser, Plus, Trash2 } from 'lucide-react';
import { AsciiGrid } from '../core/types';

interface FrameTimelineProps {
  frames: AsciiGrid[];
  currentFrameIndex: number;
  bgColor: string;
  onSelectFrame: (index: number) => void;
  onAddFrame: () => void;
  onDuplicateFrame: () => void;
  onDeleteFrame: () => void;
  onClearFrame: () => void;
  onNudgeFrame: (dx: number, dy: number) => void;
}

function FrameThumbnail({
  grid,
  bgColor,
  active,
  index,
  onClick,
}: {
  grid: AsciiGrid;
  bgColor: string;
  active: boolean;
  index: number;
  onClick: () => void;
}) {
  const thumbRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = thumbRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 84;
    const h = 44;
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = bgColor || '#07090e';
    ctx.fillRect(0, 0, w, h);

    const cellW = w / Math.max(1, grid.cols);
    const cellH = h / Math.max(1, grid.rows);

    for (let r = 0; r < grid.rows; r++) {
      for (let c = 0; c < grid.cols; c++) {
        const cell = grid.cells[r * grid.cols + c];
        if (!cell) continue;
        if (cell.bg) {
          ctx.fillStyle = cell.bg;
          ctx.fillRect(c * cellW, r * cellH, Math.ceil(cellW), Math.ceil(cellH));
        }
        if (cell.char !== ' ') {
          ctx.fillStyle = cell.fg;
          ctx.fillRect(
            c * cellW,
            r * cellH,
            Math.max(1, Math.ceil(cellW)),
            Math.max(1, Math.ceil(cellH))
          );
        }
      }
    }
  }, [grid, bgColor]);

  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative shrink-0 rounded-lg p-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
        active
          ? 'bg-sky-400/15 ring-2 ring-sky-400'
          : 'bg-[#0B0E14] border border-slate-800 hover:border-slate-600'
      }`}
    >
      <canvas ref={thumbRef} className="block rounded-[4px]" style={{ width: 84, height: 44 }} />
      <div className="mt-1 flex items-center justify-between px-0.5 text-[10px] font-mono tabular-nums text-slate-400">
        <span>F{index + 1}</span>
      </div>
    </button>
  );
}

export function FrameTimeline({
  frames,
  currentFrameIndex,
  bgColor,
  onSelectFrame,
  onAddFrame,
  onDuplicateFrame,
  onDeleteFrame,
  onClearFrame,
  onNudgeFrame,
}: FrameTimelineProps) {
  return (
    <div className="shrink-0 border-t border-slate-800/90 bg-[#121721] px-4 py-3">
      <div className="flex items-center justify-between gap-4 mb-2.5">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-300">Timeline</span>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            Frame {currentFrameIndex + 1} / {frames.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-md border border-slate-800 bg-[#0B0E14] p-0.5 mr-1">
            <button
              type="button"
              title="Shift Left"
              aria-label="Shift frame left"
              onClick={() => onNudgeFrame(-1, 0)}
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Shift Up"
              aria-label="Shift frame up"
              onClick={() => onNudgeFrame(0, -1)}
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Shift Down"
              aria-label="Shift frame down"
              onClick={() => onNudgeFrame(0, 1)}
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              title="Shift Right"
              aria-label="Shift frame right"
              onClick={() => onNudgeFrame(1, 0)}
              className="p-1 text-slate-400 hover:text-slate-100 transition-colors"
            >
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onAddFrame}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-sky-400" />
            <span>New</span>
          </button>

          <button
            type="button"
            onClick={onDuplicateFrame}
            className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-[#0B0E14] hover:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
          >
            <CopyPlus className="h-3.5 w-3.5 text-slate-300" />
            <span>Duplicate</span>
          </button>

          <button
            type="button"
            onClick={onClearFrame}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0E14] hover:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>

          <button
            type="button"
            onClick={onDeleteFrame}
            disabled={frames.length <= 1}
            className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0E14] hover:bg-slate-800 disabled:opacity-40 px-2.5 py-1 text-xs font-medium text-rose-400 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {frames.map((frame, idx) => (
          <FrameThumbnail
            key={idx}
            grid={frame}
            bgColor={bgColor}
            active={idx === currentFrameIndex}
            index={idx}
            onClick={() => onSelectFrame(idx)}
          />
        ))}
      </div>
    </div>
  );
}
