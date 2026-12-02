import React, { useEffect, useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import type { CarouselPage } from './types';

interface PageCanvasProps {
  selectedPage: CarouselPage | null;
  pageIndex: number;
  totalPages: number;
  zoom: number;
  onViewportResize: (width: number, height: number) => void;
  onFilesDropped: (files: File[]) => void;
  onClickAddFiles: () => void;
  onInsertBlankPage: () => void;
}

export const PageCanvas: React.FC<PageCanvasProps> = ({
  selectedPage,
  pageIndex,
  totalPages,
  zoom,
  onViewportResize,
  onFilesDropped,
  onClickAddFiles,
  onInsertBlankPage,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Measure canvas stage viewport for accurate Fit-to-Screen zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      onViewportResize(el.clientWidth, el.clientHeight);
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => {
        updateSize();
      });
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [onViewportResize]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.types.includes('Files')) {
      e.dataTransfer.dropEffect = 'copy';
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.currentTarget === e.target) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length > 0) {
      onFilesDropped(files);
    }
  };

  const renderedWidth = selectedPage ? Math.round(selectedPage.naturalWidth * zoom) : 0;
  const renderedHeight = selectedPage ? Math.round(selectedPage.naturalHeight * zoom) : 0;

  return (
    <div
      ref={containerRef}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      aria-label="Page editor canvas"
      className="relative flex-1 min-w-0 min-h-0 overflow-auto bg-[var(--canvas)]"
    >
      {/* Drag-over highlight overlay */}
      {isDragOver && (
        <div className="pointer-events-none sticky inset-0 z-30 flex h-full w-full items-center justify-center bg-[var(--accent)]/10 backdrop-blur-[1px] border-2 border-dashed border-[var(--accent)]">
          <div className="rounded-[4px] bg-[var(--bg)] px-6 py-5 text-center border-[1.5px] border-[var(--ink)]">
            <UploadCloud className="mx-auto h-8 w-8 text-[var(--accent)]" />
            <p className="mt-2 font-display text-base font-extrabold text-[var(--ink)]">
              Drop PDF or images to add pages
            </p>
            <p className="mt-1 font-mono-label text-[var(--ink-muted)]">
              Every page keeps its exact natural size
            </p>
          </div>
        </div>
      )}

      {!selectedPage ? (
        /* Variation 2 Archival Editorial Drop Zone */
        <div className="flex h-full min-h-[380px] w-full items-center justify-center p-4 sm:p-10">
          <div className="w-full max-w-[600px] border-2 border-dashed border-[var(--ink)] bg-[var(--bg)] px-6 py-10 sm:px-14 sm:py-14 text-center">
            <div className="mb-6">
              <UploadCloud
                className="mx-auto h-14 w-14 text-[var(--ink)] opacity-20"
                strokeWidth={1.25}
              />
            </div>

            <span className="font-mono-label text-[var(--ink-muted)] block">
              [ LINKEDIN CAROUSEL BUILDER ]
            </span>

            <h2 className="mt-4 font-display text-2xl sm:text-[2.5rem] font-extrabold leading-[0.96] tracking-[-0.04em] text-[var(--ink)] text-balance">
              Every slide keeps its exact natural size.
            </h2>

            <p className="mx-auto mt-5 max-w-[410px] text-xs sm:text-sm leading-relaxed text-[var(--ink-muted)]">
              Drop a Gemini PDF or multiple images. Mix portrait, square, and landscape freely in a 100% private environment.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onClickAddFiles}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] bg-[var(--ink)] px-6 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[var(--bg)] hover:bg-[var(--accent)] hover:text-white active:scale-[0.98] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Choose PDF or Images
              </button>

              <button
                type="button"
                onClick={onInsertBlankPage}
                className="inline-flex min-h-[44px] items-center justify-center rounded-[4px] border border-[var(--ink)] bg-transparent px-6 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--bg)] active:scale-[0.98] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                Blank Page
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Active Slide Viewport */
        <div className="flex min-h-full min-w-full flex-col items-center justify-center p-6 sm:p-8">
          <div className="mb-3 flex items-center gap-2 font-mono-label text-[var(--ink-muted)]">
            <span className="font-bold text-[var(--ink)] tabular-nums">
              Page {pageIndex + 1} of {totalPages}
            </span>
            <span aria-hidden="true">·</span>
            <span className="max-w-[200px] sm:max-w-xs truncate normal-case tracking-normal font-sans text-xs">
              {selectedPage.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {selectedPage.naturalWidth} × {selectedPage.naturalHeight}
            </span>
          </div>

          <div
            data-testid="carousel-active-page"
            style={{
              width: `${renderedWidth}px`,
              height: `${renderedHeight}px`,
              backgroundColor: selectedPage.backgroundColor || '#ffffff',
            }}
            className="relative shrink-0 overflow-hidden border border-[var(--ink)]/25 shadow-xl shadow-black/15 dark:shadow-black/50 transition-[width,height] duration-100"
          >
            {selectedPage.sourceType === 'blank' ? (
              <div className="flex h-full w-full flex-col items-center justify-center border border-dashed border-neutral-300 text-neutral-400 select-none">
                <p className="font-display text-sm font-extrabold uppercase">Blank Page</p>
                <p className="mt-1 text-xs font-mono tabular-nums">
                  {selectedPage.naturalWidth} × {selectedPage.naturalHeight}
                </p>
              </div>
            ) : (
              <img
                src={selectedPage.previewUrl || selectedPage.thumbnailUrl}
                alt={selectedPage.name}
                draggable={false}
                className="h-full w-full object-contain select-none"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
