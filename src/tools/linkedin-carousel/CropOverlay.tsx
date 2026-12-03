import React, { useRef } from 'react';
import type { PixelCropRect } from './types';
import { applyCropHandleDrag, type CropHandle } from './pageTransforms';

interface CropOverlayProps {
  pageWidth: number;
  pageHeight: number;
  zoom: number;
  cropRect: PixelCropRect;
  onChange: (nextRect: PixelCropRect) => void;
}

interface DragSession {
  pointerId: number;
  handle: CropHandle;
  startClientX: number;
  startClientY: number;
  startRect: PixelCropRect;
}

export const CropOverlay: React.FC<CropOverlayProps> = ({
  pageWidth,
  pageHeight,
  zoom,
  cropRect,
  onChange,
}) => {
  const dragRef = useRef<DragSession | null>(null);
  const safeZoom = Math.max(0.05, zoom);

  const leftPct = (cropRect.x / Math.max(1, pageWidth)) * 100;
  const topPct = (cropRect.y / Math.max(1, pageHeight)) * 100;
  const widthPct = (cropRect.width / Math.max(1, pageWidth)) * 100;
  const heightPct = (cropRect.height / Math.max(1, pageHeight)) * 100;

  const startDrag = (handle: CropHandle) => (e: React.PointerEvent<HTMLElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startRect: cropRect,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const session = dragRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();

    const deltaX = (e.clientX - session.startClientX) / safeZoom;
    const deltaY = (e.clientY - session.startClientY) / safeZoom;

    const next = applyCropHandleDrag(
      session.startRect,
      session.handle,
      deltaX,
      deltaY,
      pageWidth,
      pageHeight
    );
    onChange(next);
  };

  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const session = dragRef.current;
    if (!session || session.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already released
    }
    dragRef.current = null;
  };

  return (
    <div
      data-testid="carousel-crop-overlay"
      aria-label="Crop selection overlay"
      className="absolute inset-0 z-20 select-none touch-none"
    >
      {/* Active Crop Frame with outside dimmed scrim */}
      <div
        role="region"
        aria-label={`Crop box ${cropRect.width} by ${cropRect.height} pixels`}
        onPointerDown={startDrag('move')}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        style={{
          left: `${leftPct}%`,
          top: `${topPct}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          boxShadow: '0 0 0 9999px rgba(10, 10, 10, 0.56)',
        }}
        className="absolute border-2 border-[var(--accent)] cursor-move touch-none"
      >
        {/* Subtle Rule-of-Thirds Grid */}
        <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
          <div className="border-r border-b border-white/30" />
          <div className="border-r border-b border-white/30" />
          <div className="border-b border-white/30" />
          <div className="border-r border-b border-white/30" />
          <div className="border-r border-b border-white/30" />
          <div className="border-b border-white/30" />
          <div className="border-r border-white/30" />
          <div className="border-r border-white/30" />
          <div />
        </div>

        {/* Live Pixel Dimensions Readout */}
        <div className="pointer-events-none absolute left-2 top-2 rounded-[2px] bg-[#1a1a1a]/90 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#f8f7f4] tabular-nums shadow">
          {cropRect.width} × {cropRect.height}
        </div>

        {/* 4 Corner Handles (large touch targets, crisp editorial squares) */}
        <button
          type="button"
          aria-label="Resize crop top-left corner"
          onPointerDown={startDrag('nw')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -left-4 -top-4 flex h-8 w-8 items-center justify-center cursor-nwse-resize touch-none focus-visible:outline-none"
        >
          <span className="h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop top-right corner"
          onPointerDown={startDrag('ne')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -right-4 -top-4 flex h-8 w-8 items-center justify-center cursor-nesw-resize touch-none focus-visible:outline-none"
        >
          <span className="h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop bottom-left corner"
          onPointerDown={startDrag('sw')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -bottom-4 -left-4 flex h-8 w-8 items-center justify-center cursor-nesw-resize touch-none focus-visible:outline-none"
        >
          <span className="h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop bottom-right corner"
          onPointerDown={startDrag('se')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -bottom-4 -right-4 flex h-8 w-8 items-center justify-center cursor-nwse-resize touch-none focus-visible:outline-none"
        >
          <span className="h-3.5 w-3.5 rounded-[2px] border-2 border-[var(--accent)] bg-white shadow" />
        </button>

        {/* 4 Edge Handles */}
        <button
          type="button"
          aria-label="Resize crop top edge"
          onPointerDown={startDrag('n')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -top-3 left-1/2 -translate-x-1/2 flex h-6 w-12 items-center justify-center cursor-ns-resize touch-none focus-visible:outline-none"
        >
          <span className="h-1.5 w-7 rounded-full border border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop bottom edge"
          onPointerDown={startDrag('s')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex h-6 w-12 items-center justify-center cursor-ns-resize touch-none focus-visible:outline-none"
        >
          <span className="h-1.5 w-7 rounded-full border border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop left edge"
          onPointerDown={startDrag('w')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -left-3 top-1/2 -translate-y-1/2 flex h-12 w-6 items-center justify-center cursor-ew-resize touch-none focus-visible:outline-none"
        >
          <span className="h-7 w-1.5 rounded-full border border-[var(--accent)] bg-white shadow" />
        </button>

        <button
          type="button"
          aria-label="Resize crop right edge"
          onPointerDown={startDrag('e')}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          className="absolute -right-3 top-1/2 -translate-y-1/2 flex h-12 w-6 items-center justify-center cursor-ew-resize touch-none focus-visible:outline-none"
        >
          <span className="h-7 w-1.5 rounded-full border border-[var(--accent)] bg-white shadow" />
        </button>
      </div>
    </div>
  );
};
