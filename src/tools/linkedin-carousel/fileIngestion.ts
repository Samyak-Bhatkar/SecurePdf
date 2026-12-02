import { pdfjsLib } from '../../lib/pdfjs';
import type { CarouselAsset, CarouselPage } from './types';

const SUPPORTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const SUPPORTED_IMAGE_EXT = /\.(jpe?g|png|webp|gif)$/i;
const SUPPORTED_PDF_EXT = /\.pdf$/i;

export const ACCEPTED_FILE_EXTENSIONS = '.pdf,.jpg,.jpeg,.png,.webp,.gif';
export const ACCEPTED_IMAGE_EXTENSIONS = '.jpg,.jpeg,.png,.webp,.gif';

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function isSupportedCarouselPdf(file: File): boolean {
  return file.type === 'application/pdf' || SUPPORTED_PDF_EXT.test(file.name);
}

export function isSupportedCarouselImage(file: File): boolean {
  return SUPPORTED_IMAGE_TYPES.has(file.type.toLowerCase()) || SUPPORTED_IMAGE_EXT.test(file.name);
}

export function isSupportedCarouselFile(file: File): boolean {
  return isSupportedCarouselPdf(file) || isSupportedCarouselImage(file);
}

/**
 * Yield back to the browser main thread so multi-page imports never freeze the UI.
 */
function yieldToMainThread(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window !== 'undefined' && 'requestAnimationFrame' in window) {
      window.requestAnimationFrame(() => resolve());
    } else {
      setTimeout(resolve, 0);
    }
  });
}

function loadImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
      } else {
        reject(new Error('Image has invalid dimensions'));
      }
    };
    img.onerror = () => reject(new Error('Image could not be decoded'));
    img.src = url;
  });
}

function createImageThumbnail(
  url: string,
  naturalWidth: number,
  naturalHeight: number,
  maxEdge: number = 360
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxEdge / Math.max(naturalWidth, naturalHeight));
        const w = Math.max(1, Math.round(naturalWidth * scale));
        const h = Math.max(1, Math.round(naturalHeight * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(URL.createObjectURL(blob));
            } else {
              resolve(url);
            }
          },
          'image/jpeg',
          0.82
        );
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

export interface IngestResult {
  pages: CarouselPage[];
  assets: CarouselAsset[];
  errors: { fileName: string; message: string }[];
}

export async function ingestCarouselFiles(
  files: File[],
  options: {
    imagesOnly?: boolean;
    onProgress?: (label: string, completed: number, total: number) => void;
  } = {}
): Promise<IngestResult> {
  const pages: CarouselPage[] = [];
  const assets: CarouselAsset[] = [];
  const errors: { fileName: string; message: string }[] = [];

  let totalSteps = files.length;
  let completedSteps = 0;

  for (const file of files) {
    const isPdf = isSupportedCarouselPdf(file);
    const isImg = isSupportedCarouselImage(file);

    if (options.imagesOnly && !isImg) {
      errors.push({
        fileName: file.name,
        message: 'Only JPG, PNG, WEBP, or GIF images can be added here.',
      });
      completedSteps += 1;
      continue;
    }

    if (!isPdf && !isImg) {
      errors.push({
        fileName: file.name,
        message: 'Unsupported file type. Please choose PDF, JPG, PNG, WEBP, or GIF files.',
      });
      completedSteps += 1;
      continue;
    }

    if (isImg) {
      options.onProgress?.(`Loading ${file.name}…`, completedSteps, totalSteps);
      const objectUrl = URL.createObjectURL(file);
      try {
        const { width, height } = await loadImageDimensions(objectUrl);
        const thumbnailUrl = await createImageThumbnail(objectUrl, width, height);
        const assetId = makeId('asset_img');
        assets.push({
          id: assetId,
          fileName: file.name,
          mimeType: file.type || 'image/png',
          size: file.size,
          blob: file,
          objectUrl,
        });
        pages.push({
          id: makeId('page'),
          sourceType: 'image',
          sourceAssetId: assetId,
          name: file.name,
          naturalWidth: width,
          naturalHeight: height,
          previewUrl: objectUrl,
          thumbnailUrl,
          backgroundColor: '#ffffff',
          rotation: 0,
          orientationOverride: 'original',
          overlays: [],
        });
      } catch {
        URL.revokeObjectURL(objectUrl);
        errors.push({
          fileName: file.name,
          message: 'This image could not be read. The file may be damaged or incomplete.',
        });
      }
      completedSteps += 1;
      options.onProgress?.(`Loaded ${file.name}`, completedSteps, totalSteps);
      await yieldToMainThread();
      continue;
    }

    // Handle PDF file — open once, extract all pages at their own natural sizes
    if (isPdf) {
      options.onProgress?.(`Opening ${file.name}…`, completedSteps, totalSteps);
      let pdfDoc: any = null;
      try {
        const arrayBuffer = await file.arrayBuffer();
        if (arrayBuffer.byteLength === 0) {
          throw new Error('Empty file');
        }
        const loadingTask = pdfjsLib.getDocument({
          data: new Uint8Array(arrayBuffer).slice(),
        });
        pdfDoc = await loadingTask.promise;
        const numPages: number = pdfDoc.numPages;

        if (!numPages || numPages < 1) {
          throw new Error('No pages');
        }

        const assetId = makeId('asset_pdf');
        assets.push({
          id: assetId,
          fileName: file.name,
          mimeType: 'application/pdf',
          size: file.size,
          blob: file,
        });

        // Expand totalSteps for smooth progress feedback on multi-page PDFs
        totalSteps += Math.max(0, numPages - 1);

        for (let pageNum = 1; pageNum <= numPages; pageNum++) {
          options.onProgress?.(
            `Reading ${file.name} (page ${pageNum} of ${numPages})…`,
            completedSteps,
            totalSteps
          );

          const pdfPage = await pdfDoc.getPage(pageNum);
          // Natural size in PDF points (scale = 1)
          const baseViewport = pdfPage.getViewport({ scale: 1 });
          const naturalWidth = Math.max(1, Math.round(baseViewport.width));
          const naturalHeight = Math.max(1, Math.round(baseViewport.height));

          // Render crisp preview (~1600px max edge for fast sharp canvas viewing)
          const previewScale = Math.min(2, Math.max(1, 1600 / Math.max(naturalWidth, naturalHeight)));
          const previewViewport = pdfPage.getViewport({ scale: previewScale });
          const previewCanvas = document.createElement('canvas');
          previewCanvas.width = Math.max(1, Math.round(previewViewport.width));
          previewCanvas.height = Math.max(1, Math.round(previewViewport.height));
          const previewCtx = previewCanvas.getContext('2d');

          if (!previewCtx) {
            throw new Error('Canvas unavailable');
          }
          previewCtx.fillStyle = '#ffffff';
          previewCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

          await (
            pdfPage.render({
              canvas: previewCanvas as any,
              canvasContext: previewCtx,
              viewport: previewViewport,
            }) as any
          ).promise;

          const previewBlob = await new Promise<Blob | null>((resolve) =>
            previewCanvas.toBlob(resolve, 'image/jpeg', 0.9)
          );
          const previewUrl = previewBlob
            ? URL.createObjectURL(previewBlob)
            : previewCanvas.toDataURL('image/jpeg', 0.9);

          // Generate lightweight thumbnail (~320px max edge) from previewCanvas
          const thumbScale = Math.min(1, 320 / Math.max(previewCanvas.width, previewCanvas.height));
          const thumbCanvas = document.createElement('canvas');
          thumbCanvas.width = Math.max(1, Math.round(previewCanvas.width * thumbScale));
          thumbCanvas.height = Math.max(1, Math.round(previewCanvas.height * thumbScale));
          const thumbCtx = thumbCanvas.getContext('2d');
          let thumbnailUrl = previewUrl;
          if (thumbCtx) {
            thumbCtx.drawImage(previewCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
            const thumbBlob = await new Promise<Blob | null>((resolve) =>
              thumbCanvas.toBlob(resolve, 'image/jpeg', 0.8)
            );
            if (thumbBlob) {
              thumbnailUrl = URL.createObjectURL(thumbBlob);
            }
          }

          pages.push({
            id: makeId('page'),
            sourceType: 'pdf',
            sourceAssetId: assetId,
            sourcePageNumber: pageNum,
            name: `${file.name} · Page ${pageNum}`,
            naturalWidth,
            naturalHeight,
            previewUrl,
            thumbnailUrl,
            backgroundColor: '#ffffff',
            rotation: 0,
            orientationOverride: 'original',
            overlays: [],
          });

          // Release temporary canvas memory immediately
          previewCanvas.width = 0;
          previewCanvas.height = 0;
          thumbCanvas.width = 0;
          thumbCanvas.height = 0;

          completedSteps += 1;
          // Yield to UI between pages so 20+ page PDFs never freeze the screen
          await yieldToMainThread();
        }
      } catch (err: any) {
        const isPassword =
          err?.name === 'PasswordException' ||
          String(err?.message || '').toLowerCase().includes('password');
        errors.push({
          fileName: file.name,
          message: isPassword
            ? 'This PDF is password-protected and could not be opened.'
            : 'This file could not be read. Please check that it is a valid, undamaged PDF.',
        });
        completedSteps += 1;
      } finally {
        if (pdfDoc && typeof pdfDoc.destroy === 'function') {
          try {
            await pdfDoc.destroy();
          } catch {
            // ignore cleanup errors
          }
        }
      }
    }
  }

  return { pages, assets, errors };
}
