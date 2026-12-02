import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AlertCircle, Loader2, X } from 'lucide-react';
import type {
  CarouselAsset,
  ImportError,
  ImportProgress,
  InsertPlacement,
} from './types';
import {
  carouselHistoryReducer,
  computeFitZoom,
  createBlankPage,
  createInitialHistory,
  resolveInsertIndex,
} from './historyReducer';
import {
  ACCEPTED_FILE_EXTENSIONS,
  ACCEPTED_IMAGE_EXTENSIONS,
  ingestCarouselFiles,
} from './fileIngestion';
import { TopToolbar } from './TopToolbar';
import { ThumbnailRail } from './ThumbnailRail';
import { PageCanvas } from './PageCanvas';
import { PropertiesPanel } from './PropertiesPanel';

export const LinkedInCarouselTool: React.FC = () => {
  const [history, dispatch] = useReducer(
    carouselHistoryReducer,
    undefined,
    () => createInitialHistory([])
  );

  const { pages, selectedPageId } = history.present;
  const selectedIndex = pages.findIndex((p) => p.id === selectedPageId);
  const selectedPage = selectedIndex >= 0 ? pages[selectedIndex] : null;

  // Local asset registry (kept in memory in Phase 1; IndexedDB added in Phase 4)
  const assetsRef = useRef<Map<string, CarouselAsset>>(new Map());
  const objectUrlsRef = useRef<Set<string>>(new Set());

  // Zoom & viewport sizing
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [isFitMode, setIsFitMode] = useState(true);
  const [manualZoom, setManualZoom] = useState(0.75);

  // Mobile properties sheet
  const [isMobilePropsOpen, setIsMobilePropsOpen] = useState(false);

  // File picker refs and pending insertion placement
  const allFilesInputRef = useRef<HTMLInputElement>(null);
  const imagesAtPosInputRef = useRef<HTMLInputElement>(null);
  const pendingPlacementRef = useRef<InsertPlacement>('end');

  // Import progress & plain-language errors
  const [progress, setProgress] = useState<ImportProgress>({
    active: false,
    label: '',
    completed: 0,
    total: 0,
  });
  const [errors, setErrors] = useState<ImportError[]>([]);

  // Cleanup generated object URLs on unmount
  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => {
        try {
          URL.revokeObjectURL(url);
        } catch {
          // ignore
        }
      });
      urls.clear();
    };
  }, []);

  // Compute active zoom
  const fitZoom = selectedPage
    ? computeFitZoom(
        viewportSize.width,
        viewportSize.height,
        selectedPage.naturalWidth,
        selectedPage.naturalHeight,
        64
      )
    : 1;
  const activeZoom = isFitMode ? fitZoom : manualZoom;

  const handleViewportResize = useCallback((width: number, height: number) => {
    setViewportSize((prev) =>
      prev.width === width && prev.height === height ? prev : { width, height }
    );
  }, []);

  // Global keyboard shortcuts: Ctrl+Z / Cmd+Z (Undo), Ctrl+Y / Cmd+Shift+Z (Redo)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        dispatch({ type: 'UNDO' });
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        dispatch({ type: 'REDO' });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Import files handler (PDFs + images, never crashes or loses existing pages)
  const handleImportFiles = useCallback(
    async (
      files: File[],
      options: { placement: InsertPlacement; imagesOnly?: boolean }
    ) => {
      if (files.length === 0) return;

      setProgress({
        active: true,
        label: `Preparing ${files.length} ${files.length === 1 ? 'file' : 'files'}…`,
        completed: 0,
        total: files.length,
      });

      try {
        const result = await ingestCarouselFiles(files, {
          imagesOnly: options.imagesOnly,
          onProgress: (label, completed, total) => {
            setProgress({ active: true, label, completed, total });
          },
        });

        // Register assets and track generated object URLs
        result.assets.forEach((asset) => {
          assetsRef.current.set(asset.id, asset);
          if (asset.objectUrl) objectUrlsRef.current.add(asset.objectUrl);
        });
        result.pages.forEach((page) => {
          if (page.previewUrl?.startsWith('blob:')) objectUrlsRef.current.add(page.previewUrl);
          if (page.thumbnailUrl?.startsWith('blob:')) objectUrlsRef.current.add(page.thumbnailUrl);
        });

        if (result.pages.length > 0) {
          const targetIndex = resolveInsertIndex(pages, selectedPageId, options.placement);
          dispatch({
            type: 'INSERT_PAGES',
            pages: result.pages,
            index: targetIndex,
            selectFirstInserted: true,
          });
          setIsFitMode(true);
        }

        if (result.errors.length > 0) {
          const timestamp = Date.now();
          setErrors((prev) => [
            ...prev,
            ...result.errors.map((err, i) => ({
              id: `err_${timestamp}_${i}`,
              fileName: err.fileName,
              message: err.message,
            })),
          ]);
        }
      } catch {
        setErrors((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            fileName: 'Import',
            message: 'One or more files could not be read. Your existing pages are safe.',
          },
        ]);
      } finally {
        setProgress({ active: false, label: '', completed: 0, total: 0 });
      }
    },
    [pages, selectedPageId]
  );

  const openAllFilesPicker = () => {
    pendingPlacementRef.current = 'end';
    allFilesInputRef.current?.click();
  };

  const openImagesAtPositionPicker = (placement: InsertPlacement) => {
    pendingPlacementRef.current = placement;
    imagesAtPosInputRef.current?.click();
  };

  const handleInsertBlank = (placement: InsertPlacement) => {
    const newBlank = createBlankPage(
      `blank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      pages,
      selectedPageId
    );
    const targetIndex = resolveInsertIndex(pages, selectedPageId, placement);
    dispatch({
      type: 'INSERT_PAGES',
      pages: [newBlank],
      index: targetIndex,
      selectFirstInserted: true,
    });
    setIsFitMode(true);
  };

  const handleDuplicatePage = (pageId: string) => {
    dispatch({
      type: 'DUPLICATE_PAGE',
      pageId,
      newId: `page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    });
  };

  const handleDeletePage = (pageId: string) => {
    dispatch({ type: 'DELETE_PAGE', pageId });
  };

  const handleReorder = (fromIndex: number, toIndex: number) => {
    dispatch({ type: 'REORDER_PAGES', fromIndex, toIndex });
  };

  const handleMoveEarlier = () => {
    if (selectedIndex > 0) {
      dispatch({
        type: 'REORDER_PAGES',
        fromIndex: selectedIndex,
        toIndex: selectedIndex - 1,
      });
    }
  };

  const handleMoveLater = () => {
    if (selectedIndex >= 0 && selectedIndex < pages.length - 1) {
      dispatch({
        type: 'REORDER_PAGES',
        fromIndex: selectedIndex,
        toIndex: selectedIndex + 1,
      });
    }
  };

  const handleMoveToPosition = (position1Indexed: number) => {
    if (!selectedPage) return;
    dispatch({
      type: 'MOVE_PAGE_TO_POSITION',
      pageId: selectedPage.id,
      position1Indexed,
    });
  };

  const handleZoomOut = () => {
    const base = isFitMode ? fitZoom : manualZoom;
    setIsFitMode(false);
    setManualZoom(Math.max(0.15, Number((base - 0.15).toFixed(2))));
  };

  const handleZoomIn = () => {
    const base = isFitMode ? fitZoom : manualZoom;
    setIsFitMode(false);
    setManualZoom(Math.min(3, Number((base + 0.15).toFixed(2))));
  };

  const handleFitToScreen = () => {
    setIsFitMode(true);
  };

  const progressPercent =
    progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0;

  return (
    <div className="flex h-[calc(100vh-4rem-2.75rem)] min-h-[540px] w-full flex-col lg:flex-row overflow-hidden bg-[var(--canvas)] text-[var(--ink)]">
      {/* Hidden File Inputs */}
      <input
        ref={allFilesInputRef}
        type="file"
        accept={ACCEPTED_FILE_EXTENSIONS}
        multiple
        className="hidden"
        aria-label="Upload PDF or image files"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            handleImportFiles(picked, { placement: pendingPlacementRef.current });
          }
        }}
      />

      <input
        ref={imagesAtPosInputRef}
        type="file"
        accept={ACCEPTED_IMAGE_EXTENSIONS}
        multiple
        className="hidden"
        aria-label="Add images as new pages"
        onChange={(e) => {
          const picked = Array.from(e.target.files || []);
          e.target.value = '';
          if (picked.length > 0) {
            handleImportFiles(picked, {
              placement: pendingPlacementRef.current,
              imagesOnly: true,
            });
          }
        }}
      />

      {/* Desktop Left Vertical Thumbnail Rail (260px, full height) */}
      <div className="hidden lg:flex min-h-0">
        <ThumbnailRail
          pages={pages}
          selectedPageId={selectedPageId}
          orientation="vertical"
          onSelectPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
          onReorder={handleReorder}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleDeletePage}
          onInsertBlankAfter={() => handleInsertBlank('after')}
          onAddImagesAfter={() => openImagesAtPositionPicker('after')}
        />
      </div>

      {/* Center Workspace Column: Toolbar + Status Banners + Canvas */}
      <div className="flex flex-1 min-w-0 min-h-0 flex-col overflow-hidden">
        <TopToolbar
          pageCount={pages.length}
          canUndo={history.past.length > 0}
          canRedo={history.future.length > 0}
          zoom={activeZoom}
          isFitMode={isFitMode}
          isImporting={progress.active}
          onAddFiles={openAllFilesPicker}
          onUndo={() => dispatch({ type: 'UNDO' })}
          onRedo={() => dispatch({ type: 'REDO' })}
          onZoomOut={handleZoomOut}
          onZoomIn={handleZoomIn}
          onFitToScreen={handleFitToScreen}
          onOpenMobileProperties={() => setIsMobilePropsOpen(true)}
        />

        {/* Non-blocking Progress Banner for Multi-Page Imports */}
        {progress.active && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center gap-3 border-b border-[var(--ink-faint)] bg-[var(--bg)] px-4 py-2 text-xs font-medium text-[var(--ink)]"
          >
            <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]" />
            <span className="truncate">{progress.label}</span>
            <div className="ml-auto flex items-center gap-2 shrink-0">
              <div className="h-1.5 w-24 sm:w-36 overflow-hidden rounded-[2px] bg-[var(--ink-faint)]">
                <div
                  className="h-full bg-[var(--accent)] transition-all duration-150"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className="font-mono tabular-nums text-[11px]">{progressPercent}%</span>
            </div>
          </div>
        )}

        {/* Plain-Language Error Banner */}
        {errors.length > 0 && (
          <div
            role="alert"
            className="border-b border-[var(--accent)] bg-[var(--accent)]/10 px-4 py-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2 text-xs text-[var(--ink)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
                <div className="space-y-1">
                  {errors.map((err) => (
                    <p key={err.id}>
                      <span className="font-semibold">{err.fileName}:</span> {err.message}
                    </p>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrors([])}
                aria-label="Dismiss error messages"
                className="rounded-[4px] p-1 text-[var(--ink)] hover:bg-[var(--ink-faint)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Center Page Canvas */}
        <PageCanvas
          selectedPage={selectedPage}
          pageIndex={selectedIndex}
          totalPages={pages.length}
          zoom={activeZoom}
          onViewportResize={handleViewportResize}
          onFilesDropped={(files) => handleImportFiles(files, { placement: 'end' })}
          onClickAddFiles={openAllFilesPicker}
          onInsertBlankPage={() => handleInsertBlank('end')}
        />
      </div>

      {/* Mobile Bottom Horizontal Thumbnail Strip */}
      <div className="lg:hidden shrink-0">
        <ThumbnailRail
          pages={pages}
          selectedPageId={selectedPageId}
          orientation="horizontal"
          onSelectPage={(pageId) => dispatch({ type: 'SELECT_PAGE', pageId })}
          onReorder={handleReorder}
          onDuplicatePage={handleDuplicatePage}
          onDeletePage={handleDeletePage}
          onInsertBlankAfter={() => handleInsertBlank('after')}
          onAddImagesAfter={() => openImagesAtPositionPicker('after')}
          onOpenMobileProperties={() => setIsMobilePropsOpen(true)}
        />
      </div>

      {/* Desktop Right Properties Panel (300px) + Mobile Bottom Sheet */}
      <PropertiesPanel
        selectedPage={selectedPage}
        selectedIndex={selectedIndex}
        totalPages={pages.length}
        isOpenMobile={isMobilePropsOpen}
        onCloseMobile={() => setIsMobilePropsOpen(false)}
        onMoveEarlier={handleMoveEarlier}
        onMoveLater={handleMoveLater}
        onMoveToPosition={handleMoveToPosition}
        onInsertBlank={(placement) => {
          handleInsertBlank(placement);
          setIsMobilePropsOpen(false);
        }}
        onAddImagesAt={(placement) => {
          setIsMobilePropsOpen(false);
          openImagesAtPositionPicker(placement);
        }}
        onDuplicate={() => {
          if (selectedPage) handleDuplicatePage(selectedPage.id);
        }}
        onDelete={() => {
          if (selectedPage) handleDeletePage(selectedPage.id);
        }}
      />
    </div>
  );
};
