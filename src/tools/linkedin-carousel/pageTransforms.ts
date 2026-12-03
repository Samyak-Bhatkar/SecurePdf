import type {
  CarouselPage,
  CarouselRotation,
  OrientationSourceSnapshot,
  PixelCropRect,
} from './types';

export type CropHandle = 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se' | 'move';

export const MIN_CROP_SIZE = 24;

/**
 * Clamp a pixel crop rectangle so it stays strictly within [0..pageWidth] × [0..pageHeight]
 * with at least MIN_CROP_SIZE (or page dimension if smaller).
 */
export function clampCropRect(
  rect: PixelCropRect,
  pageWidth: number,
  pageHeight: number
): PixelCropRect {
  const safePageW = Math.max(1, Math.round(pageWidth));
  const safePageH = Math.max(1, Math.round(pageHeight));
  const minW = Math.min(MIN_CROP_SIZE, safePageW);
  const minH = Math.min(MIN_CROP_SIZE, safePageH);

  const rawX = Number.isFinite(rect.x) ? Math.round(rect.x) : 0;
  const rawY = Number.isFinite(rect.y) ? Math.round(rect.y) : 0;
  const rawW = Number.isFinite(rect.width) ? Math.round(rect.width) : safePageW;
  const rawH = Number.isFinite(rect.height) ? Math.round(rect.height) : safePageH;

  const x = Math.max(0, Math.min(rawX, safePageW - minW));
  const y = Math.max(0, Math.min(rawY, safePageH - minH));
  const width = Math.max(minW, Math.min(rawW, safePageW - x));
  const height = Math.max(minH, Math.min(rawH, safePageH - y));

  return { x, y, width, height };
}

/**
 * Pure helper: apply a pointer drag delta (in page pixels) to a starting crop rect.
 */
export function applyCropHandleDrag(
  startRect: PixelCropRect,
  handle: CropHandle,
  deltaX: number,
  deltaY: number,
  pageWidth: number,
  pageHeight: number
): PixelCropRect {
  const safeW = Math.max(1, Math.round(pageWidth));
  const safeH = Math.max(1, Math.round(pageHeight));
  const minW = Math.min(MIN_CROP_SIZE, safeW);
  const minH = Math.min(MIN_CROP_SIZE, safeH);

  let left = startRect.x;
  let top = startRect.y;
  let right = startRect.x + startRect.width;
  let bottom = startRect.y + startRect.height;

  if (handle === 'move') {
    const dx = Math.round(deltaX);
    const dy = Math.round(deltaY);
    const nextX = Math.max(0, Math.min(startRect.x + dx, safeW - startRect.width));
    const nextY = Math.max(0, Math.min(startRect.y + dy, safeH - startRect.height));
    return {
      x: nextX,
      y: nextY,
      width: startRect.width,
      height: startRect.height,
    };
  }

  if (handle.includes('w')) {
    left = Math.max(0, Math.min(Math.round(startRect.x + deltaX), right - minW));
  }
  if (handle.includes('e')) {
    right = Math.min(safeW, Math.max(Math.round(startRect.x + startRect.width + deltaX), left + minW));
  }
  if (handle.includes('n')) {
    top = Math.max(0, Math.min(Math.round(startRect.y + deltaY), bottom - minH));
  }
  if (handle.includes('s')) {
    bottom = Math.min(safeH, Math.max(Math.round(startRect.y + startRect.height + deltaY), top + minH));
  }

  return clampCropRect(
    {
      x: left,
      y: top,
      width: right - left,
      height: bottom - top,
    },
    safeW,
    safeH
  );
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Pure helper: detect the dominant edge color along all 4 outer borders of an RGBA image buffer.
 * Uses quantized mode bucketing so dark/light solid backgrounds aren't muddied by border text.
 */
export function detectEdgeColorFromImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number
): string {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return '#ffffff';
  }

  const buckets = new Map<string, { count: number; rSum: number; gSum: number; bSum: number }>();

  const recordPixel = (px: number, py: number) => {
    const x = Math.max(0, Math.min(width - 1, px));
    const y = Math.max(0, Math.min(height - 1, py));
    const idx = (y * width + x) * 4;
    const a = rgba[idx + 3];
    if (a < 24) return;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    // Bucket in steps of 8 to absorb minor JPEG compression variance
    const key = `${r >> 3},${g >> 3},${b >> 3}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.count += 1;
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
    } else {
      buckets.set(key, { count: 1, rSum: r, gSum: g, bSum: b });
    }
  };

  const insetX = width > 6 ? 2 : 0;
  const insetY = height > 6 ? 2 : 0;
  const stepX = Math.max(1, Math.floor(width / 64));
  const stepY = Math.max(1, Math.floor(height / 64));

  for (let x = insetX; x < width - insetX; x += stepX) {
    recordPixel(x, insetY);
    recordPixel(x, height - 1 - insetY);
  }
  for (let y = insetY; y < height - insetY; y += stepY) {
    recordPixel(insetX, y);
    recordPixel(width - 1 - insetX, y);
  }

  let best: { count: number; rSum: number; gSum: number; bSum: number } | null = null;
  for (const bucket of buckets.values()) {
    if (!best || bucket.count > best.count) {
      best = bucket;
    }
  }

  if (!best || best.count === 0) {
    return '#ffffff';
  }

  return rgbToHex(best.rSum / best.count, best.gSum / best.count, best.bSum / best.count);
}

/**
 * Pure helper: detect uniform border bars (such as black letterbox bars or solid padding edges)
 * and return the tightest inner content rectangle.
 */
export function detectTrimBoundsFromImageData(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  tolerance: number = 22
): PixelCropRect {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) {
    return { x: 0, y: 0, width: Math.max(1, width), height: Math.max(1, height) };
  }

  const getPixel = (x: number, y: number): [number, number, number] => {
    const idx = (y * width + x) * 4;
    return [rgba[idx], rgba[idx + 1], rgba[idx + 2]];
  };

  const colorDist = (a: [number, number, number], b: [number, number, number]) =>
    Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));

  const isUniformRow = (y: number, ref: [number, number, number]) => {
    const step = Math.max(1, Math.floor(width / 80));
    let mismatch = 0;
    let total = 0;
    for (let x = 0; x < width; x += step) {
      total += 1;
      if (colorDist(getPixel(x, y), ref) > tolerance) {
        mismatch += 1;
        if (mismatch / Math.max(1, total) > 0.03 && mismatch > 2) return false;
      }
    }
    return mismatch / Math.max(1, total) <= 0.03;
  };

  const isUniformCol = (x: number, topBound: number, bottomBound: number, ref: [number, number, number]) => {
    const span = Math.max(1, bottomBound - topBound);
    const step = Math.max(1, Math.floor(span / 80));
    let mismatch = 0;
    let total = 0;
    for (let y = topBound; y <= bottomBound; y += step) {
      total += 1;
      if (colorDist(getPixel(x, y), ref) > tolerance) {
        mismatch += 1;
        if (mismatch / Math.max(1, total) > 0.03 && mismatch > 2) return false;
      }
    }
    return mismatch / Math.max(1, total) <= 0.03;
  };

  const topRef = getPixel(Math.floor(width / 2), 0);
  const bottomRef = getPixel(Math.floor(width / 2), height - 1);

  let top = 0;
  while (top < height - 1 && isUniformRow(top, topRef)) {
    top += 1;
  }

  let bottom = height - 1;
  while (bottom > top && isUniformRow(bottom, bottomRef)) {
    bottom -= 1;
  }

  const midY = Math.floor((top + bottom) / 2);
  const leftRef = getPixel(0, midY);
  const rightRef = getPixel(width - 1, midY);

  let left = 0;
  while (left < width - 1 && isUniformCol(left, top, bottom, leftRef)) {
    left += 1;
  }

  let right = width - 1;
  while (right > left && isUniformCol(right, top, bottom, rightRef)) {
    right -= 1;
  }

  const trimmedW = right - left + 1;
  const trimmedH = bottom - top + 1;

  // Guard against solid-color images collapsing to tiny slivers
  if (trimmedW < Math.min(MIN_CROP_SIZE, width) || trimmedH < Math.min(MIN_CROP_SIZE, height)) {
    return { x: 0, y: 0, width, height };
  }

  return clampCropRect({ x: left, y: top, width: trimmedW, height: trimmedH }, width, height);
}

/**
 * Pure helper: compute target canvas dimensions when switching a page's orientation.
 * Non-square pages swap their exact width and height.
 * Square pages expand along the target axis using a 5:4 / 4:5 ratio.
 */
export function computeSwappedOrientationDimensions(
  baseWidth: number,
  baseHeight: number,
  target: 'landscape' | 'portrait'
): { width: number; height: number } {
  const w = Math.max(1, Math.round(baseWidth));
  const h = Math.max(1, Math.round(baseHeight));

  if (target === 'landscape') {
    if (w > h) return { width: w, height: h };
    if (h > w) return { width: h, height: w };
    return { width: Math.round(h * 1.25), height: h };
  } else {
    if (h > w) return { width: w, height: h };
    if (w > h) return { width: h, height: w };
    return { width: w, height: Math.round(w * 1.25) };
  }
}

/**
 * Pure helper: center and scale source content to fit inside destination canvas without distortion.
 */
export function computeCenteredFitRect(
  srcWidth: number,
  srcHeight: number,
  dstWidth: number,
  dstHeight: number
): PixelCropRect {
  const safeSrcW = Math.max(1, srcWidth);
  const safeSrcH = Math.max(1, srcHeight);
  const safeDstW = Math.max(1, dstWidth);
  const safeDstH = Math.max(1, dstHeight);

  const scale = Math.min(safeDstW / safeSrcW, safeDstH / safeSrcH);
  const width = Math.max(1, Math.round(safeSrcW * scale));
  const height = Math.max(1, Math.round(safeSrcH * scale));
  const x = Math.round((safeDstW - width) / 2);
  const y = Math.round((safeDstH - height) / 2);

  return { x, y, width, height };
}

/* -------------------------------------------------------------------------- */
/* Browser Canvas Helpers (100% local, in-memory)                             */
/* -------------------------------------------------------------------------- */

function loadHtmlImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image could not be loaded for editing'));
    img.src = url;
  });
}

async function canvasToBlobUrl(
  canvas: HTMLCanvasElement,
  mime: string = 'image/png',
  quality: number = 0.94
): Promise<string> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, quality)
  );
  if (blob) {
    return URL.createObjectURL(blob);
  }
  return canvas.toDataURL(mime, quality);
}

async function createThumbnailFromCanvas(
  sourceCanvas: HTMLCanvasElement,
  maxEdge: number = 340
): Promise<string> {
  const scale = Math.min(1, maxEdge / Math.max(sourceCanvas.width, sourceCanvas.height));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = Math.max(1, Math.round(sourceCanvas.width * scale));
  thumbCanvas.height = Math.max(1, Math.round(sourceCanvas.height * scale));
  const ctx = thumbCanvas.getContext('2d');
  if (!ctx) {
    return canvasToBlobUrl(sourceCanvas, 'image/jpeg', 0.85);
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
  ctx.drawImage(sourceCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
  const url = await canvasToBlobUrl(thumbCanvas, 'image/jpeg', 0.84);
  thumbCanvas.width = 0;
  thumbCanvas.height = 0;
  return url;
}

/**
 * Sample a page's outer border pixels and return its dominant hex color.
 */
export async function detectPageEdgeColor(page: CarouselPage): Promise<string> {
  if (page.sourceType === 'blank' || !page.previewUrl) {
    return page.backgroundColor || '#ffffff';
  }
  try {
    const img = await loadHtmlImage(page.previewUrl);
    const maxSample = 256;
    const scale = Math.min(1, maxSample / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return page.backgroundColor || '#ffffff';
    ctx.fillStyle = page.backgroundColor || '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const hex = detectEdgeColorFromImageData(data, w, h);
    canvas.width = 0;
    canvas.height = 0;
    return hex;
  } catch {
    return page.backgroundColor || '#ffffff';
  }
}

/**
 * Auto-detect uniform black bars or solid padding borders on a page and map bounds back to natural page pixels.
 */
export async function detectPageTrimBounds(page: CarouselPage): Promise<PixelCropRect> {
  const full: PixelCropRect = {
    x: 0,
    y: 0,
    width: page.naturalWidth,
    height: page.naturalHeight,
  };
  if (page.sourceType === 'blank' || !page.previewUrl) {
    return full;
  }
  try {
    const img = await loadHtmlImage(page.previewUrl);
    const maxSample = 640;
    const scale = Math.min(1, maxSample / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return full;
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    const sampleRect = detectTrimBoundsFromImageData(data, w, h, 24);
    canvas.width = 0;
    canvas.height = 0;

    const scaleX = page.naturalWidth / w;
    const scaleY = page.naturalHeight / h;
    return clampCropRect(
      {
        x: Math.round(sampleRect.x * scaleX),
        y: Math.round(sampleRect.y * scaleY),
        width: Math.round(sampleRect.width * scaleX),
        height: Math.round(sampleRect.height * scaleY),
      },
      page.naturalWidth,
      page.naturalHeight
    );
  } catch {
    return full;
  }
}

/**
 * Crop a page to the given pixel rectangle (updating naturalWidth/naturalHeight and rendered bitmaps).
 */
export async function cropCarouselPage(
  page: CarouselPage,
  rect: PixelCropRect
): Promise<{ page: CarouselPage; createdUrls: string[] }> {
  const safeRect = clampCropRect(rect, page.naturalWidth, page.naturalHeight);

  if (page.sourceType === 'blank' || !page.previewUrl) {
    return {
      page: {
        ...page,
        naturalWidth: safeRect.width,
        naturalHeight: safeRect.height,
        orientationOverride: 'original',
        orientationSource: undefined,
      },
      createdUrls: [],
    };
  }

  const img = await loadHtmlImage(page.previewUrl);
  const scaleX = img.naturalWidth / Math.max(1, page.naturalWidth);
  const scaleY = img.naturalHeight / Math.max(1, page.naturalHeight);

  const srcX = Math.max(0, Math.round(safeRect.x * scaleX));
  const srcY = Math.max(0, Math.round(safeRect.y * scaleY));
  const srcW = Math.max(1, Math.min(img.naturalWidth - srcX, Math.round(safeRect.width * scaleX)));
  const srcH = Math.max(1, Math.min(img.naturalHeight - srcY, Math.round(safeRect.height * scaleY)));

  const canvas = document.createElement('canvas');
  canvas.width = srcW;
  canvas.height = srcH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable for cropping');
  }

  ctx.fillStyle = page.backgroundColor || '#ffffff';
  ctx.fillRect(0, 0, srcW, srcH);
  ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, srcW, srcH);

  const previewUrl = await canvasToBlobUrl(canvas, 'image/png', 0.95);
  const thumbnailUrl = await createThumbnailFromCanvas(canvas);
  const edgeSampleCanvas = document.createElement('canvas');
  const edgeScale = Math.min(1, 200 / Math.max(srcW, srcH));
  edgeSampleCanvas.width = Math.max(1, Math.round(srcW * edgeScale));
  edgeSampleCanvas.height = Math.max(1, Math.round(srcH * edgeScale));
  const edgeCtx = edgeSampleCanvas.getContext('2d', { willReadFrequently: true });
  let detectedEdgeColor = page.detectedEdgeColor;
  if (edgeCtx) {
    edgeCtx.drawImage(canvas, 0, 0, edgeSampleCanvas.width, edgeSampleCanvas.height);
    detectedEdgeColor = detectEdgeColorFromImageData(
      edgeCtx.getImageData(0, 0, edgeSampleCanvas.width, edgeSampleCanvas.height).data,
      edgeSampleCanvas.width,
      edgeSampleCanvas.height
    );
  }
  edgeSampleCanvas.width = 0;
  edgeSampleCanvas.height = 0;
  canvas.width = 0;
  canvas.height = 0;

  return {
    page: {
      ...page,
      naturalWidth: safeRect.width,
      naturalHeight: safeRect.height,
      previewUrl,
      thumbnailUrl,
      detectedEdgeColor,
      orientationOverride: 'original',
      orientationSource: undefined,
    },
    createdUrls: [previewUrl, thumbnailUrl],
  };
}

/**
 * Rotate a page 90 degrees left ('left') or right ('right').
 */
export async function rotateCarouselPage(
  page: CarouselPage,
  direction: 'left' | 'right'
): Promise<{ page: CarouselPage; createdUrls: string[] }> {
  const delta = direction === 'right' ? 90 : 270;
  const nextRotation = ((page.rotation + delta) % 360) as CarouselRotation;
  const nextWidth = page.naturalHeight;
  const nextHeight = page.naturalWidth;

  if (page.sourceType === 'blank' || !page.previewUrl) {
    return {
      page: {
        ...page,
        naturalWidth: nextWidth,
        naturalHeight: nextHeight,
        rotation: nextRotation,
        orientationOverride: 'original',
        orientationSource: undefined,
      },
      createdUrls: [],
    };
  }

  const img = await loadHtmlImage(page.previewUrl);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalHeight;
  canvas.height = img.naturalWidth;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable for rotation');
  }

  ctx.save();
  if (direction === 'right') {
    ctx.translate(canvas.width, 0);
    ctx.rotate(Math.PI / 2);
  } else {
    ctx.translate(0, canvas.height);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.drawImage(img, 0, 0);
  ctx.restore();

  const previewUrl = await canvasToBlobUrl(canvas, 'image/png', 0.95);
  const thumbnailUrl = await createThumbnailFromCanvas(canvas);
  canvas.width = 0;
  canvas.height = 0;

  return {
    page: {
      ...page,
      naturalWidth: nextWidth,
      naturalHeight: nextHeight,
      previewUrl,
      thumbnailUrl,
      rotation: nextRotation,
      orientationOverride: 'original',
      orientationSource: undefined,
    },
    createdUrls: [previewUrl, thumbnailUrl],
  };
}

/**
 * Switch a page's orientation to 'landscape' ("Make horizontal") or 'portrait' ("Make vertical").
 * Swaps width & height, centers and scales content to fit without distortion, and fills
 * empty space with fillColor (defaulting to the page's detected edge color).
 */
export async function switchCarouselPageOrientation(
  page: CarouselPage,
  target: 'landscape' | 'portrait',
  fillColorOverride?: string
): Promise<{ page: CarouselPage; createdUrls: string[] }> {
  const base: OrientationSourceSnapshot = page.orientationSource ?? {
    sourceType: page.sourceType,
    naturalWidth: page.naturalWidth,
    naturalHeight: page.naturalHeight,
    previewUrl: page.previewUrl,
    thumbnailUrl: page.thumbnailUrl,
    backgroundColor: page.backgroundColor,
  };

  // If switching back to the exact original natural orientation of the saved source, restore crisp source
  const baseIsLandscape = base.naturalWidth > base.naturalHeight;
  const baseIsPortrait = base.naturalHeight > base.naturalWidth;
  if (
    page.orientationSource &&
    ((target === 'landscape' && baseIsLandscape) || (target === 'portrait' && baseIsPortrait))
  ) {
    return {
      page: {
        ...page,
        sourceType: base.sourceType,
        naturalWidth: base.naturalWidth,
        naturalHeight: base.naturalHeight,
        previewUrl: base.previewUrl,
        thumbnailUrl: base.thumbnailUrl,
        backgroundColor: base.backgroundColor,
        orientationOverride: 'original',
        orientationFillColor: fillColorOverride ?? page.orientationFillColor,
        orientationSource: undefined,
      },
      createdUrls: [],
    };
  }

  const targetDims = computeSwappedOrientationDimensions(
    base.naturalWidth,
    base.naturalHeight,
    target
  );

  // Determine fill color: explicit override -> existing orientationFillColor -> detected edge color
  let fillColor = fillColorOverride ?? page.orientationFillColor ?? page.detectedEdgeColor;
  if (!fillColor) {
    fillColor = await detectPageEdgeColor(page);
  }

  if (base.sourceType === 'blank' || !base.previewUrl) {
    return {
      page: {
        ...page,
        naturalWidth: targetDims.width,
        naturalHeight: targetDims.height,
        backgroundColor: fillColor,
        orientationOverride: target,
        orientationFillColor: fillColor,
        detectedEdgeColor: page.detectedEdgeColor ?? fillColor,
        orientationSource: base,
      },
      createdUrls: [],
    };
  }

  const img = await loadHtmlImage(base.previewUrl);
  // Keep full bitmap resolution proportional to the source image
  const pixelScale = Math.max(
    img.naturalWidth / Math.max(1, base.naturalWidth),
    img.naturalHeight / Math.max(1, base.naturalHeight)
  );
  const canvasW = Math.max(1, Math.round(targetDims.width * pixelScale));
  const canvasH = Math.max(1, Math.round(targetDims.height * pixelScale));

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas unavailable for orientation switch');
  }

  ctx.fillStyle = fillColor;
  ctx.fillRect(0, 0, canvasW, canvasH);

  const fit = computeCenteredFitRect(img.naturalWidth, img.naturalHeight, canvasW, canvasH);
  ctx.drawImage(img, fit.x, fit.y, fit.width, fit.height);

  const previewUrl = await canvasToBlobUrl(canvas, 'image/png', 0.95);
  const thumbnailUrl = await createThumbnailFromCanvas(canvas);
  canvas.width = 0;
  canvas.height = 0;

  return {
    page: {
      ...page,
      naturalWidth: targetDims.width,
      naturalHeight: targetDims.height,
      previewUrl,
      thumbnailUrl,
      backgroundColor: fillColor,
      orientationOverride: target,
      orientationFillColor: fillColor,
      detectedEdgeColor: page.detectedEdgeColor ?? fillColor,
      orientationSource: base,
    },
    createdUrls: [previewUrl, thumbnailUrl],
  };
}
