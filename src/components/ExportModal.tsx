import { useState } from 'react';
import { Check, Copy, Download, FileCode2, Film, Image as ImageIcon, Terminal, X } from 'lucide-react';
import {
  exportGridToAnsi,
  exportGridToHtml,
  exportGridToPlainText,
  exportGridToSvg,
} from '../core/exporters';
import { AsciiGrid, EngineSettings, SavedProject } from '../core/types';
import {
  downloadPngFromCanvas,
  downloadTextFile,
  startCanvasWebmRecording,
} from '../browser/browserExporters';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  getCurrentGrid: () => AsciiGrid;
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  settings: EngineSettings;
  projectSnapshot: SavedProject;
}

export function ExportModal({
  open,
  onClose,
  getCurrentGrid,
  canvasRef,
  settings,
  projectSnapshot,
}: ExportModalProps) {
  const [copiedType, setCopiedType] = useState<'ansi' | 'html' | 'svg' | 'plain' | null>(null);
  const [recordSeconds, setRecordSeconds] = useState<number>(4);
  const [recordingPct, setRecordingPct] = useState<number | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);

  if (!open) return null;

  const handleCopy = async (kind: 'ansi' | 'html' | 'svg' | 'plain') => {
    const grid = getCurrentGrid();
    const content =
      kind === 'ansi'
        ? exportGridToAnsi(grid)
        : kind === 'html'
        ? exportGridToHtml(grid, settings)
        : kind === 'svg'
        ? exportGridToSvg(grid, settings)
        : exportGridToPlainText(grid);

    try {
      await navigator.clipboard.writeText(content);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType((prev) => (prev === kind ? null : prev)), 2000);
    } catch {
      downloadTextFile(
        content,
        kind === 'html'
          ? 'chromaglyph.html'
          : kind === 'svg'
          ? 'chromaglyph.svg'
          : kind === 'ansi'
          ? 'chromaglyph.ans'
          : 'chromaglyph.txt'
      );
    }
  };

  const handleDownloadPng = () => {
    if (!canvasRef.current) return;
    downloadPngFromCanvas(canvasRef.current, `chromaglyph-${Date.now()}.png`);
  };

  const handleDownloadJson = () => {
    downloadTextFile(
      JSON.stringify(projectSnapshot, null, 2),
      `${projectSnapshot.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'chromaglyph'}.json`,
      'application/json'
    );
  };

  const handleRecordWebm = async () => {
    if (!canvasRef.current || recordingPct !== null) return;
    setRecordError(null);
    setRecordingPct(0);
    try {
      const blob = await startCanvasWebmRecording(
        canvasRef.current,
        settings.fps,
        recordSeconds * 1000,
        (pct) => setRecordingPct(pct)
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `chromaglyph-animation-${recordSeconds}s.webm`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setRecordError(err instanceof Error ? err.message : 'Recording failed.');
    } finally {
      setRecordingPct(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-[#121721] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 id="export-modal-title" className="text-base font-semibold text-slate-100">
              Export Animation & Frame
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {settings.cols} × {settings.rows} grid · {settings.fps} FPS
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5">
          <div>
            <h3 className="text-xs font-medium text-slate-400 mb-2.5">Agent & Terminal Output</h3>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => handleCopy('ansi')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-700 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
              >
                {copiedType === 'ansi' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Terminal className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span>{copiedType === 'ansi' ? 'Copied' : 'ANSI'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('svg')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-700 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
              >
                {copiedType === 'svg' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <FileCode2 className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span>{copiedType === 'svg' ? 'Copied' : 'SVG'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('html')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-700 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
              >
                {copiedType === 'html' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-sky-400" />
                )}
                <span>{copiedType === 'html' ? 'Copied' : 'HTML'}</span>
              </button>

              <button
                type="button"
                onClick={() => handleCopy('plain')}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2.5 text-xs font-medium text-slate-200 hover:border-slate-700 hover:bg-slate-800/60 transition-colors whitespace-nowrap"
              >
                {copiedType === 'plain' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{copiedType === 'plain' ? 'Copied' : 'Text'}</span>
              </button>
            </div>
          </div>

          <div className="border-t border-slate-800/80 pt-4">
            <h3 className="text-xs font-medium text-slate-400 mb-2.5">Video Recording (WebM)</h3>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0E14] p-1">
                {[3, 4, 6, 8].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setRecordSeconds(sec)}
                    disabled={recordingPct !== null}
                    className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap ${
                      recordSeconds === sec
                        ? 'bg-slate-800 text-slate-100'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleRecordWebm}
                disabled={recordingPct !== null}
                className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-sky-400 hover:bg-sky-300 disabled:opacity-60 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors whitespace-nowrap"
              >
                <Film className="h-3.5 w-3.5" />
                <span className="tabular-nums">
                  {recordingPct !== null ? `Recording ${recordingPct}%` : `Record ${recordSeconds}s Video`}
                </span>
              </button>
            </div>
            {recordingPct !== null && (
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full bg-sky-400 transition-all duration-100"
                  style={{ width: `${recordingPct}%` }}
                />
              </div>
            )}
            {recordError && <p className="mt-2 text-xs text-rose-400">{recordError}</p>}
          </div>

          <div className="border-t border-slate-800/80 pt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
            >
              <ImageIcon className="h-3.5 w-3.5 text-sky-400" />
              <span>Download PNG</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex-1 flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800/40 hover:bg-slate-800 px-4 py-2 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-slate-300" />
              <span>Save Project JSON</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
