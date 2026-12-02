import React from 'react';
import {
  FilePlus2,
  Undo2,
  Redo2,
  ZoomIn,
  ZoomOut,
  Smartphone,
  Download,
  SlidersHorizontal,
} from 'lucide-react';

interface TopToolbarProps {
  pageCount: number;
  canUndo: boolean;
  canRedo: boolean;
  zoom: number;
  isFitMode: boolean;
  isImporting: boolean;
  onAddFiles: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onFitToScreen: () => void;
  onOpenMobileProperties: () => void;
}

export const TopToolbar: React.FC<TopToolbarProps> = ({
  pageCount,
  canUndo,
  canRedo,
  zoom,
  isFitMode,
  isImporting,
  onAddFiles,
  onUndo,
  onRedo,
  onZoomOut,
  onZoomIn,
  onFitToScreen,
  onOpenMobileProperties,
}) => {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div
      role="toolbar"
      aria-label="LinkedIn Carousel toolbar"
      className="flex items-center justify-between gap-2 overflow-x-auto border-b border-[var(--ink)] bg-[var(--bg)] px-2.5 sm:px-4 py-2"
    >
      {/* Left: Add Files + Undo/Redo */}
      <div className="flex items-center gap-1.5 pr-2 border-r border-[var(--ink-faint)] shrink-0">
        <button
          type="button"
          onClick={onAddFiles}
          disabled={isImporting}
          aria-label="Add files"
          className="inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1.5 rounded-[4px] bg-[var(--ink)] px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--bg)] hover:bg-[var(--accent)] hover:text-white active:scale-[0.98] disabled:opacity-50 transition whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <FilePlus2 className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Add files</span>
          <span className="sm:hidden">Add</span>
        </button>

        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo (Ctrl+Z)"
          className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[34px] lg:min-w-[34px] items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35 disabled:hover:border-[var(--ink-faint)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Undo2 className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          aria-label="Redo (Ctrl+Y)"
          className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[34px] lg:min-w-[34px] items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35 disabled:hover:border-[var(--ink-faint)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Redo2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Center: Zoom & Fit Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onZoomOut}
          disabled={pageCount === 0 || zoom <= 0.15}
          title="Zoom out"
          aria-label="Zoom out"
          className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[34px] lg:min-w-[34px] items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ZoomOut className="h-3.5 w-3.5" />
        </button>

        <span
          aria-label="Current zoom level"
          className="hidden sm:inline-flex min-w-[42px] items-center justify-center font-mono-label text-[var(--ink-muted)] tabular-nums select-none"
        >
          {pageCount === 0 ? '---' : `${zoomPercent}%`}
        </span>

        <button
          type="button"
          onClick={onZoomIn}
          disabled={pageCount === 0 || zoom >= 3}
          title="Zoom in"
          aria-label="Zoom in"
          className="inline-flex min-h-[44px] min-w-[44px] lg:min-h-[34px] lg:min-w-[34px] items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)] disabled:opacity-35 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <ZoomIn className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={onFitToScreen}
          disabled={pageCount === 0}
          title="Fit page to screen"
          aria-label="Fit to screen"
          className={`inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1 rounded-[4px] border px-2.5 text-[11px] font-semibold uppercase tracking-wider transition whitespace-nowrap shrink-0 disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
            isFitMode && pageCount > 0
              ? 'border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]'
              : 'border-[var(--ink)] bg-transparent text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)]'
          }`}
        >
          <span className="hidden md:inline">Fit to screen</span>
          <span className="md:hidden">Fit</span>
        </button>
      </div>

      {/* Right: Tablet Properties + Phase 4 Preview & Export */}
      <div className="ml-auto flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onOpenMobileProperties}
          aria-label="Open page properties"
          className="hidden sm:inline-flex lg:hidden min-h-[44px] items-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span>Props</span>
        </button>

        <button
          type="button"
          disabled
          title="Coming in Phase 4: Swipeable phone frame preview"
          aria-label="Phone preview (Phase 4)"
          className="hidden xl:inline-flex min-h-[34px] items-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)] opacity-45 cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-3.5 w-3.5 shrink-0" />
          <span>Phone preview</span>
          <span className="rounded-[2px] bg-[var(--ink-faint)] px-1 py-0.5 font-mono text-[9px]">
            PH. 4
          </span>
        </button>

        <button
          type="button"
          disabled
          title="Coming in Phase 4: Export sharp carousel PDF under 20 MB"
          aria-label="Export PDF (Phase 4)"
          className="inline-flex min-h-[44px] lg:min-h-[34px] items-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink)] opacity-45 cursor-not-allowed whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">Export PDF</span>
          <span className="sm:hidden">Export</span>
          <span className="hidden sm:inline rounded-[2px] bg-[var(--ink-faint)] px-1 py-0.5 font-mono text-[9px]">
            PH. 4
          </span>
        </button>
      </div>
    </div>
  );
};
