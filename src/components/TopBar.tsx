import { StudioMode } from '../core/types';

interface TopBarProps {
  mode: StudioMode;
  onModeChange: (mode: StudioMode) => void;
  onOpenExport: () => void;
}

const NAV_ITEMS: Array<{ id: StudioMode; label: string }> = [
  { id: 'procedural', label: 'Playground' },
  { id: 'sdk', label: 'Agent SDK' },
  { id: 'frames', label: 'Frame Studio' },
  { id: 'media', label: 'Media Import' },
  { id: 'library', label: 'Library' },
];

export function TopBar({ mode, onModeChange, onOpenExport }: TopBarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-slate-800/90 bg-[#0B0E14] px-6 flex items-center justify-between gap-8">
      <button
        type="button"
        onClick={() => onModeChange('procedural')}
        className="text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded"
      >
        ChromaGlyph
      </button>

      <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Workspace modes">
        {NAV_ITEMS.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              className={`relative py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded ${
                active ? 'text-slate-100' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-sky-400"
                />
              )}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenExport}
          className="px-4 py-2 text-xs font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14]"
        >
          Export
        </button>
      </div>
    </header>
  );
}
