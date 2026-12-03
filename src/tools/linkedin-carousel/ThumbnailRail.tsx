import React from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy,
  horizontalListSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Copy,
  Trash2,
  RotateCw,
  GripVertical,
  FilePlus,
  ImagePlus,
  SlidersHorizontal,
} from 'lucide-react';
import type { CarouselPage } from './types';

interface SortableThumbProps {
  page: CarouselPage;
  index: number;
  isSelected: boolean;
  orientation: 'vertical' | 'horizontal';
  onSelect: (id: string) => void;
  onDuplicate: (id: string) => void;
  onRotate: (id: string) => void;
  onDelete: (id: string) => void;
}

const SortableThumbItem: React.FC<SortableThumbProps> = ({
  page,
  index,
  isSelected,
  orientation,
  onSelect,
  onDuplicate,
  onRotate,
  onDelete,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: page.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 40 : 1,
    opacity: isDragging ? 0.65 : 1,
  };

  const isHorizontal = orientation === 'horizontal';

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group relative flex flex-col rounded-[4px] border transition-colors ${
        isHorizontal ? 'w-32 shrink-0' : 'w-full'
      } ${
        isSelected
          ? 'border-[var(--accent)] bg-[var(--accent)]/5 ring-1 ring-[var(--accent)]'
          : 'border-[var(--ink-faint)] bg-[var(--bg)] hover:border-[var(--ink)]'
      }`}
    >
      {/* Top Row: Page Number + Dimensions + Drag Handle */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--ink-faint)]">
        <span
          className={`font-mono text-xs font-bold tabular-nums ${
            isSelected ? 'text-[var(--accent)]' : 'text-[var(--ink)]'
          }`}
        >
          {String(index + 1).padStart(2, '0')}
        </span>

        <span className="text-[10px] text-[var(--ink-muted)] font-mono tabular-nums truncate mx-1">
          {page.naturalWidth}×{page.naturalHeight}
        </span>

        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder page ${index + 1}`}
          title="Drag to reorder"
          className="inline-flex h-7 w-7 lg:h-6 lg:w-6 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--ink-faint)] hover:text-[var(--ink)] cursor-grab active:cursor-grabbing touch-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Clickable Preview Area */}
      <button
        type="button"
        onClick={() => onSelect(page.id)}
        aria-label={`Select page ${index + 1}: ${page.name}`}
        aria-current={isSelected ? 'page' : undefined}
        className="relative flex w-full items-center justify-center bg-[var(--canvas)] p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
      >
        <div
          className={`relative flex items-center justify-center overflow-hidden rounded-[2px] border border-[var(--ink-faint)] bg-white ${
            isHorizontal ? 'h-20 w-full' : 'h-32 w-full'
          }`}
        >
          {page.sourceType === 'blank' ? (
            <div
              className="flex items-center justify-center border border-dashed border-neutral-300 bg-white font-mono text-[10px] uppercase text-neutral-400"
              style={{
                aspectRatio: `${page.naturalWidth} / ${page.naturalHeight}`,
                maxWidth: '100%',
                maxHeight: '100%',
                height: page.naturalHeight >= page.naturalWidth ? '100%' : 'auto',
                width: page.naturalWidth > page.naturalHeight ? '100%' : 'auto',
              }}
            >
              Blank
            </div>
          ) : (
            <img
              src={page.thumbnailUrl || page.previewUrl}
              alt={`Page ${index + 1}: ${page.name}`}
              loading="lazy"
              draggable={false}
              className="max-h-full max-w-full object-contain select-none"
            />
          )}
        </div>
      </button>

      {/* Bottom Row: Quick Actions (Duplicate, Rotate [Ph.2], Delete) */}
      <div className="flex items-center justify-between gap-1 px-1.5 py-1 border-t border-[var(--ink-faint)]">
        <button
          type="button"
          onClick={() => onDuplicate(page.id)}
          title={`Duplicate page ${index + 1}`}
          aria-label={`Duplicate page ${index + 1}`}
          className="inline-flex min-h-[36px] lg:min-h-[28px] flex-1 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--ink-faint)] hover:text-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onRotate(page.id)}
          title={`Rotate page ${index + 1} 90° right`}
          aria-label={`Rotate page ${index + 1} 90° right`}
          className="inline-flex min-h-[36px] lg:min-h-[28px] flex-1 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--ink-faint)] hover:text-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onDelete(page.id)}
          title={`Delete page ${index + 1}`}
          aria-label={`Delete page ${index + 1}`}
          className="inline-flex min-h-[36px] lg:min-h-[28px] flex-1 items-center justify-center rounded-[4px] text-[var(--ink-muted)] hover:bg-[var(--accent)]/10 hover:text-[var(--accent)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface ThumbnailRailProps {
  pages: CarouselPage[];
  selectedPageId: string | null;
  orientation: 'vertical' | 'horizontal';
  onSelectPage: (id: string) => void;
  onReorder: (fromIndex: number, toIndex: number) => void;
  onDuplicatePage: (id: string) => void;
  onRotatePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  onInsertBlankAfter: () => void;
  onAddImagesAfter: () => void;
  onOpenMobileProperties?: () => void;
}

export const ThumbnailRail: React.FC<ThumbnailRailProps> = ({
  pages,
  selectedPageId,
  orientation,
  onSelectPage,
  onReorder,
  onDuplicatePage,
  onRotatePage,
  onDeletePage,
  onInsertBlankAfter,
  onAddImagesAfter,
  onOpenMobileProperties,
}) => {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fromIndex = pages.findIndex((p) => p.id === active.id);
    const toIndex = pages.findIndex((p) => p.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) {
      onReorder(fromIndex, toIndex);
    }
  };

  if (orientation === 'horizontal') {
    return (
      <section
        aria-label="Page thumbnails strip"
        className="border-t border-[var(--ink)] bg-[var(--surface)] px-3 py-2"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="font-mono-label text-[var(--ink-muted)] tabular-nums">
            Pages ({pages.length})
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onInsertBlankAfter}
              aria-label="Insert blank page"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] px-2.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition"
            >
              <FilePlus className="h-3.5 w-3.5" />
              <span>Blank</span>
            </button>
            <button
              type="button"
              onClick={onAddImagesAfter}
              aria-label="Add images as new pages"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[var(--ink-faint)] bg-[var(--bg)] px-2.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] transition"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              <span>Images</span>
            </button>
            {onOpenMobileProperties && (
              <button
                type="button"
                onClick={onOpenMobileProperties}
                aria-label="Open page properties sheet"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-[4px] border border-[var(--ink)] bg-[var(--ink)] px-2.5 text-xs font-semibold text-[var(--bg)] hover:bg-[var(--accent)] hover:border-[var(--accent)] hover:text-white transition"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Props</span>
              </button>
            )}
          </div>
        </div>

        {pages.length === 0 ? (
          <p className="py-3 text-center text-xs text-[var(--ink-muted)]">
            Pages appear here · Drag to reorder once added
          </p>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={pages.map((p) => p.id)}
              strategy={horizontalListSortingStrategy}
            >
              <div className="flex items-stretch gap-2 overflow-x-auto pb-1">
                {pages.map((page, index) => (
                  <SortableThumbItem
                    key={page.id}
                    page={page}
                    index={index}
                    isSelected={page.id === selectedPageId}
                    orientation="horizontal"
                    onSelect={onSelectPage}
                    onDuplicate={onDuplicatePage}
                    onRotate={onRotatePage}
                    onDelete={onDeletePage}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>
    );
  }

  return (
    <aside
      aria-label="Page thumbnails"
      className="flex w-[260px] shrink-0 flex-col border-r border-[var(--ink-faint)] bg-[var(--surface)]"
    >
      {/* Rail Header */}
      <div className="flex items-center justify-between border-b border-[var(--ink-faint)] px-4 py-3.5">
        <span className="font-mono-label text-[var(--ink-muted)] tabular-nums">
          Pages ({pages.length})
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onInsertBlankAfter}
            title="Insert blank page"
            aria-label="Insert blank page"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-transparent text-[var(--ink)] hover:border-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <FilePlus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onAddImagesAfter}
            title="Add images as new pages"
            aria-label="Add images as new pages"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-[var(--ink-faint)] bg-transparent text-[var(--ink)] hover:border-[var(--ink)] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <ImagePlus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Vertical Thumbnails */}
      <div className="flex-1 overflow-y-auto p-3">
        {pages.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-4 text-center">
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Pages appear here
            </p>
            <p className="mt-1.5 text-[11px] text-[var(--ink-muted)] opacity-80">
              Drag to reorder once added
            </p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={pages.map((p) => p.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-3">
                {pages.map((page, index) => (
                  <SortableThumbItem
                    key={page.id}
                    page={page}
                    index={index}
                    isSelected={page.id === selectedPageId}
                    orientation="vertical"
                    onSelect={onSelectPage}
                    onDuplicate={onDuplicatePage}
                    onRotate={onRotatePage}
                    onDelete={onDeletePage}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </aside>
  );
};
