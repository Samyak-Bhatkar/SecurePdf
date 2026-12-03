export type CarouselPageSource = 'pdf' | 'image' | 'blank';

export type CarouselRotation = 0 | 90 | 180 | 270;

export type OrientationOverride = 'original' | 'landscape' | 'portrait';

export interface NormalizedCrop {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface PixelCropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OrientationSourceSnapshot {
  sourceType: CarouselPageSource;
  naturalWidth: number;
  naturalHeight: number;
  previewUrl?: string;
  thumbnailUrl?: string;
  backgroundColor: string;
}

export interface CarouselOverlayObject {
  id: string;
  kind: 'image' | 'patch';
  assetId?: string;
  previewUrl?: string;
  x: number; // fraction 0..1 of page width
  y: number; // fraction 0..1 of page height
  width: number; // fraction 0..1 of page width
  height: number; // fraction 0..1 of page height
  rotation: number;
  roundedCorners?: boolean;
  redOutline?: boolean;
  fillColor?: string;
}

export interface CarouselPage {
  id: string;
  sourceType: CarouselPageSource;
  sourceAssetId?: string;
  sourcePageNumber?: number; // 1-based for PDF pages
  name: string;
  naturalWidth: number;
  naturalHeight: number;
  thumbnailUrl?: string;
  previewUrl?: string;
  backgroundColor: string;
  // Phase 2 transform metadata
  rotation: CarouselRotation;
  crop?: NormalizedCrop;
  orientationOverride: OrientationOverride;
  orientationFillColor?: string;
  detectedEdgeColor?: string;
  orientationSource?: OrientationSourceSnapshot;
  // Phase 3 overlays (defaulted empty in Phase 1-2)
  overlays: CarouselOverlayObject[];
}

export interface CarouselAsset {
  id: string;
  fileName: string;
  mimeType: string;
  size: number;
  blob: Blob;
  objectUrl?: string;
}

export interface CarouselSnapshot {
  pages: CarouselPage[];
  selectedPageId: string | null;
}

export interface CarouselHistoryState {
  past: CarouselSnapshot[];
  present: CarouselSnapshot;
  future: CarouselSnapshot[];
}

export type InsertPlacement = 'before' | 'after' | 'end' | 'start';

export interface ImportProgress {
  active: boolean;
  label: string;
  completed: number;
  total: number;
}

export interface ImportError {
  id: string;
  fileName: string;
  message: string;
}
