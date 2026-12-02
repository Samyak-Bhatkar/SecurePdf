import React, { useEffect, useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  X,
} from 'lucide-react';
import type { CarouselPage, InsertPlacement } from './types';
import { DEFAULT_BLANK_HEIGHT, DEFAULT_BLANK_WIDTH } from './historyReducer';

interface PropertiesPanelProps {
  selectedPage: CarouselPage | null;
  selectedIndex: number;
  totalPages: number;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onMoveEarlier: () => void;
  onMoveLater: () => void;
  onMoveToPosition: (position1Indexed: number) => void;
  onInsertBlank: (placement: InsertPlacement) => void;
  onAddImagesAt: (placement: InsertPlacement) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  selectedPage,
  selectedIndex,
  totalPages,
  isOpenMobile,
  onCloseMobile,
  onMoveEarlier,
  onMoveLater,
  onMoveToPosition,
  onInsertBlank,
  onAddImagesAt,
  onDuplicate,
  onDelete,
}) => {
  const [placement, setPlacement] = useState<InsertPlacement>('after');
  const [positionInput, setPositionInput] = useState<string>(
    selectedIndex >= 0 ? String(selectedIndex + 1) : '1'
  );

  useEffect(() => {
    if (selectedIndex >= 0) {
      setPositionInput(String(selectedIndex + 1));
    }
  }, [selectedIndex, totalPages]);

  const handlePositionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(positionInput, 10);
    if (!isNaN(parsed) && totalPages > 0) {
      const clamped = Math.max(1, Math.min(parsed, totalPages));
      onMoveToPosition(clamped);
      setPositionInput(String(clamped));
    }
  };

  const orientationLabel = !selectedPage
    ? '—'
    : selectedPage.naturalWidth > selectedPage.naturalHeight
      ? 'Landscape'
      : selectedPage.naturalWidth < selectedPage.naturalHeight
        ? 'Portrait'
        : 'Square';

  const blankDimsLabel = selectedPage
    ? `${selectedPage.naturalWidth}×${selectedPage.naturalHeight}`
    : `${DEFAULT_BLANK_WIDTH}×${DEFAULT_BLANK_HEIGHT}`;

  const panelBody = (
    <div className="flex flex-col flex-1">
      {/* Panel Header */}
      <div className="hidden lg:flex items-center justify-between border-b border-[var(--ink-faint)] px-5 py-3.5">
        <h2 className="font-mono-label text-[var(--ink-muted)]">Page Properties</h2>
        {selectedPage && (
          <span className="font-mono-label text-[var(--ink)] tabular-nums">
            {selectedIndex + 1} / {totalPages}
          </span>
        )}
      </div>

      <div className="flex-1 p-5 space-y-6">
        {/* Selected Page Info */}
        {!selectedPage ? (
          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            Add content to inspect dimensions, reorder slides, and apply transformations.
          </p>
        ) : (
          <div className="space-y-2 pb-4 border-b border-[var(--ink-faint)] text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[var(--ink-muted)]">Source</span>
              <span className="font-medium text-[var(--ink)] truncate max-w-[165px]">
                {selectedPage.name}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[var(--ink-muted)]">Size</span>
              <span className="font-mono font-semibold text-[var(--ink)] tabular-nums">
                {selectedPage.naturalWidth} × {selectedPage.naturalHeight}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono-label text-[var(--ink-muted)]">Ratio</span>
              <span className="font-medium text-[var(--ink)]">{orientationLabel}</span>
            </div>
          </div>
        )}

        {/* Order & Insert Section */}
        <div className="space-y-3">
          <span className="font-mono-label text-[var(--ink-muted)] block">
            Order & Insert
          </span>

          {selectedPage && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onMoveEarlier}
                  disabled={selectedIndex <= 0}
                  aria-label="Move page earlier"
                  className="inline-flex min-h-[44px] lg:min-h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] disabled:opacity-30 transition"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>Up</span>
                </button>
                <button
                  type="button"
                  onClick={onMoveLater}
                  disabled={selectedIndex >= totalPages - 1}
                  aria-label="Move page later"
                  className="inline-flex min-h-[44px] lg:min-h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[var(--ink)] bg-transparent px-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] disabled:opacity-30 transition"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>Down</span>
                </button>
              </div>

              <form onSubmit={handlePositionSubmit} className="flex items-center gap-2">
                <label
                  htmlFor="carousel-page-pos"
                  className="font-mono-label text-[var(--ink-muted)] whitespace-nowrap"
                >
                  Pos
                </label>
                <input
                  id="carousel-page-pos"
                  type="number"
                  min={1}
                  max={Math.max(1, totalPages)}
                  value={positionInput}
                  onChange={(e) => setPositionInput(e.target.value)}
                  className="min-h-[44px] lg:min-h-[34px] w-full rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] px-2.5 text-xs font-mono tabular-nums text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={totalPages < 2}
                  className="inline-flex min-h-[44px] lg:min-h-[34px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] disabled:opacity-30 transition"
                >
                  Move
                </button>
              </form>
            </div>
          )}

          {/* Segmented Insert Position Bar */}
          <div className="flex rounded-[4px] bg-[var(--ink-faint)] p-[3px]">
            {(
              [
                { id: 'before', label: 'Before' },
                { id: 'after', label: 'After' },
                { id: 'end', label: 'End' },
              ] as { id: InsertPlacement; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPlacement(opt.id)}
                className={`flex-1 rounded-[2px] py-1.5 text-[11px] font-semibold uppercase tracking-wider transition ${
                  placement === opt.id
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                    : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onInsertBlank(placement)}
            className="flex min-h-[44px] lg:min-h-[38px] w-full items-center justify-between gap-2 rounded-[4px] border border-[var(--ink)] bg-transparent px-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition"
          >
            <span>Insert blank</span>
            <span className="font-mono text-[10px] opacity-60 tabular-nums">
              {blankDimsLabel}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onAddImagesAt(placement)}
            className="flex min-h-[44px] lg:min-h-[38px] w-full items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-3.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] transition"
          >
            Add images as new pages
          </button>

          {selectedPage && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={onDuplicate}
                className="inline-flex min-h-[44px] lg:min-h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] px-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] hover:border-[var(--ink)] transition"
              >
                <Copy className="h-3.5 w-3.5" />
                <span>Duplicate</span>
              </button>
              <button
                type="button"
                onClick={onDelete}
                className="inline-flex min-h-[44px] lg:min-h-[34px] items-center justify-center gap-1.5 rounded-[4px] border border-[var(--accent)] bg-transparent px-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            </div>
          )}
        </div>

        {/* Editing Toolset (Phase 2-3 Disabled Preview Grid) */}
        <div className="space-y-3 opacity-45">
          <div className="flex items-center justify-between">
            <span className="font-mono-label text-[var(--ink-muted)]">Editing Toolset</span>
            <span className="font-mono-label text-[var(--ink-muted)]">Phase 2-3</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled
              title="Coming in Phase 2: Visual crop box with handles and numeric fields"
              className="col-span-2 inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Crop page
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 2: Rotate 90° left"
              className="inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Rotate L
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 2: Rotate 90° right"
              className="inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Rotate R
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 2: Make horizontal with edge color fill"
              className="inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Horizontal
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 2: Make vertical with edge color fill"
              className="inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Vertical
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 3: Paste screenshot with Ctrl+V or add image onto page"
              className="col-span-2 inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Add screenshot
            </button>

            <button
              type="button"
              disabled
              title="Coming in Phase 3: 1-click bottom-right cover patch to hide sparkle"
              className="col-span-2 inline-flex min-h-[44px] lg:min-h-[36px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-3 text-xs font-semibold uppercase tracking-wider text-[var(--ink)] cursor-not-allowed"
            >
              Cover patch
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Right Panel (300px) */}
      <aside
        aria-label="Page properties panel"
        className="hidden lg:flex w-[300px] shrink-0 flex-col border-l border-[var(--ink-faint)] bg-[var(--surface)] overflow-y-auto"
      >
        {panelBody}
      </aside>

      {/* Mobile Bottom Sheet */}
      {isOpenMobile && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Page properties sheet"
          className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden"
        >
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
          />
          <div className="relative z-10 flex max-h-[82vh] flex-col rounded-t-xl border-t-[1.5px] border-[var(--ink)] bg-[var(--surface)] shadow-2xl">
            <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-[var(--ink-faint)]">
              <span className="font-mono-label text-[var(--ink)]">
                Page Properties {selectedPage ? `(${selectedIndex + 1}/${totalPages})` : ''}
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close properties panel"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--ink-faint)] hover:text-[var(--ink)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto pb-6">{panelBody}</div>
          </div>
        </div>
      )}
    </>
  );
};
