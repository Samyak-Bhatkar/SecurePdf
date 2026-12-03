import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCropHandleDrag,
  clampCropRect,
  computeCenteredFitRect,
  computeSwappedOrientationDimensions,
  detectEdgeColorFromImageData,
  detectTrimBoundsFromImageData,
  MIN_CROP_SIZE,
} from './pageTransforms';
import {
  carouselHistoryReducer,
  createBlankPage,
  createInitialHistory,
} from './historyReducer';

function makeSolidRgba(
  width: number,
  height: number,
  fill: [number, number, number, number]
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    buf[i * 4] = fill[0];
    buf[i * 4 + 1] = fill[1];
    buf[i * 4 + 2] = fill[2];
    buf[i * 4 + 3] = fill[3];
  }
  return buf;
}

test('clampCropRect enforces bounds and minimum size', () => {
  const clamped = clampCropRect({ x: -20, y: 990, width: 5, height: 500 }, 1080, 1000);
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, 1000 - MIN_CROP_SIZE);
  assert.equal(clamped.width, MIN_CROP_SIZE);
  assert.equal(clamped.height, MIN_CROP_SIZE);
});

test('applyCropHandleDrag resizes edges, corners, and pans safely within bounds', () => {
  const start = { x: 100, y: 100, width: 400, height: 300 };

  const nw = applyCropHandleDrag(start, 'nw', 30, 20, 1000, 1000);
  assert.deepEqual(nw, { x: 130, y: 120, width: 370, height: 280 });

  const se = applyCropHandleDrag(start, 'se', 50, -40, 1000, 1000);
  assert.deepEqual(se, { x: 100, y: 100, width: 450, height: 260 });

  const movedClamped = applyCropHandleDrag(start, 'move', 900, -300, 1000, 1000);
  assert.deepEqual(movedClamped, { x: 600, y: 0, width: 400, height: 300 });
});

test('detectEdgeColorFromImageData identifies dominant outer edge color accurately', () => {
  const w = 40;
  const h = 40;
  const buf = makeSolidRgba(w, h, [18, 36, 72, 255]); // #122448 navy border
  // Paint inner white content
  for (let y = 8; y < 32; y++) {
    for (let x = 8; x < 32; x++) {
      const idx = (y * w + x) * 4;
      buf[idx] = 255;
      buf[idx + 1] = 255;
      buf[idx + 2] = 255;
    }
  }
  const edge = detectEdgeColorFromImageData(buf, w, h);
  assert.equal(edge, '#122448');
});

test('detectTrimBoundsFromImageData trims black letterbox bars cleanly', () => {
  const w = 100;
  const h = 100;
  // Black canvas simulating black bars on top (0..14), bottom (85..99), left (0..9), right (90..99)
  const buf = makeSolidRgba(w, h, [0, 0, 0, 255]);
  for (let y = 15; y < 85; y++) {
    for (let x = 10; x < 90; x++) {
      const idx = (y * w + x) * 4;
      buf[idx] = 240;
      buf[idx + 1] = 235;
      buf[idx + 2] = 225;
    }
  }
  const trimmed = detectTrimBoundsFromImageData(buf, w, h, 20);
  assert.deepEqual(trimmed, { x: 10, y: 15, width: 80, height: 70 });
});

test('computeSwappedOrientationDimensions swaps portrait/landscape and expands square cleanly', () => {
  assert.deepEqual(computeSwappedOrientationDimensions(1080, 1350, 'landscape'), {
    width: 1350,
    height: 1080,
  });
  assert.deepEqual(computeSwappedOrientationDimensions(1920, 1080, 'portrait'), {
    width: 1080,
    height: 1920,
  });
  assert.deepEqual(computeSwappedOrientationDimensions(1000, 1000, 'landscape'), {
    width: 1250,
    height: 1000,
  });
  assert.deepEqual(computeSwappedOrientationDimensions(1000, 1000, 'portrait'), {
    width: 1000,
    height: 1250,
  });
});

test('computeCenteredFitRect scales and centers without distortion', () => {
  const fit = computeCenteredFitRect(1080, 1350, 1350, 1080);
  // Scale = 1080 / 1350 = 0.8 => 864 × 1080 centered horizontally at x = (1350 - 864) / 2 = 243
  assert.deepEqual(fit, { x: 243, y: 0, width: 864, height: 1080 });
});

test('UPDATE_PAGE updates a page and supports full undo/redo', () => {
  const p1 = createBlankPage('p1', [], null); // 1080x1350
  let state = createInitialHistory([p1]);

  // Simulate Phase 2 orientation swap to horizontal
  state = carouselHistoryReducer(state, {
    type: 'UPDATE_PAGE',
    pageId: 'p1',
    updatedPage: {
      ...p1,
      naturalWidth: 1350,
      naturalHeight: 1080,
      orientationOverride: 'landscape',
      orientationFillColor: '#1a1a1a',
    },
  });
  assert.equal(state.present.pages[0].naturalWidth, 1350);
  assert.equal(state.present.pages[0].naturalHeight, 1080);
  assert.equal(state.past.length, 1);

  // Undo restores original dimensions
  state = carouselHistoryReducer(state, { type: 'UNDO' });
  assert.equal(state.present.pages[0].naturalWidth, 1080);
  assert.equal(state.present.pages[0].naturalHeight, 1350);

  // Redo reapplies horizontal orientation
  state = carouselHistoryReducer(state, { type: 'REDO' });
  assert.equal(state.present.pages[0].naturalWidth, 1350);
  assert.equal(state.present.pages[0].orientationFillColor, '#1a1a1a');
});
