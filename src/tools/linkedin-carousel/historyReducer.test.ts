import test from 'node:test';
import assert from 'node:assert/strict';
import {
  carouselHistoryReducer,
  createInitialHistory,
  createBlankPage,
  getBlankPageDimensions,
  resolveInsertIndex,
  computeFitZoom,
  DEFAULT_BLANK_WIDTH,
  DEFAULT_BLANK_HEIGHT,
  MAX_HISTORY_STEPS,
} from './historyReducer';
import type { CarouselPage } from './types';

function makePage(id: string, w = 1080, h = 1350): CarouselPage {
  return {
    id,
    sourceType: 'image',
    name: `${id}.png`,
    naturalWidth: w,
    naturalHeight: h,
    backgroundColor: '#ffffff',
    rotation: 0,
    orientationOverride: 'original',
    overlays: [],
  };
}

test('insert pages preserves mixed natural dimensions and selects first inserted', () => {
  let state = createInitialHistory();
  const p1 = makePage('p1', 1200, 900);
  const p2 = makePage('p2', 800, 1400);

  state = carouselHistoryReducer(state, {
    type: 'INSERT_PAGES',
    pages: [p1, p2],
    index: 0,
  });

  assert.equal(state.present.pages.length, 2);
  assert.equal(state.present.pages[0].naturalWidth, 1200);
  assert.equal(state.present.pages[1].naturalHeight, 1400);
  assert.equal(state.present.selectedPageId, 'p1');
});

test('insert pages at arbitrary position inserts cleanly between slides', () => {
  let state = createInitialHistory([makePage('a'), makePage('b')]);
  const c = makePage('c', 1920, 1080);

  state = carouselHistoryReducer(state, {
    type: 'INSERT_PAGES',
    pages: [c],
    index: 1,
  });

  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['a', 'c', 'b']
  );
  assert.equal(state.present.selectedPageId, 'c');
});

test('duplicate, reorder, move to position, and delete work with undo/redo', () => {
  let state = createInitialHistory([makePage('p1'), makePage('p2')]);

  state = carouselHistoryReducer(state, {
    type: 'DUPLICATE_PAGE',
    pageId: 'p1',
    newId: 'p1-copy',
  });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p1', 'p1-copy', 'p2']
  );

  state = carouselHistoryReducer(state, {
    type: 'REORDER_PAGES',
    fromIndex: 2,
    toIndex: 0,
  });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p2', 'p1', 'p1-copy']
  );

  state = carouselHistoryReducer(state, {
    type: 'MOVE_PAGE_TO_POSITION',
    pageId: 'p2',
    position1Indexed: 3,
  });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p1', 'p1-copy', 'p2']
  );

  state = carouselHistoryReducer(state, {
    type: 'DELETE_PAGE',
    pageId: 'p1-copy',
  });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p1', 'p2']
  );

  // Undo delete
  state = carouselHistoryReducer(state, { type: 'UNDO' });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p1', 'p1-copy', 'p2']
  );

  // Redo delete
  state = carouselHistoryReducer(state, { type: 'REDO' });
  assert.deepEqual(
    state.present.pages.map((p) => p.id),
    ['p1', 'p2']
  );
});

test('undo/redo supports at least 50 steps and caps cleanly at MAX_HISTORY_STEPS', () => {
  let state = createInitialHistory();
  for (let i = 1; i <= 70; i++) {
    state = carouselHistoryReducer(state, {
      type: 'INSERT_PAGES',
      pages: [makePage(`p${i}`)],
      index: state.present.pages.length,
    });
  }

  assert.equal(state.present.pages.length, 70);
  assert.equal(state.past.length, MAX_HISTORY_STEPS);
  assert.ok(state.past.length >= 50);

  // Undo 55 steps
  for (let i = 0; i < 55; i++) {
    state = carouselHistoryReducer(state, { type: 'UNDO' });
  }
  assert.equal(state.present.pages.length, 15);
  assert.equal(state.future.length, 55);

  // Redo 55 steps
  for (let i = 0; i < 55; i++) {
    state = carouselHistoryReducer(state, { type: 'REDO' });
  }
  assert.equal(state.present.pages.length, 70);
});

test('blank page matches currently selected page size or falls back to 1080x1350', () => {
  const emptyDims = getBlankPageDimensions([], null);
  assert.deepEqual(emptyDims, {
    width: DEFAULT_BLANK_WIDTH,
    height: DEFAULT_BLANK_HEIGHT,
  });

  const pages = [makePage('p1', 1920, 1080), makePage('p2', 1000, 1000)];
  const blank = createBlankPage('blank-1', pages, 'p1');
  assert.equal(blank.naturalWidth, 1920);
  assert.equal(blank.naturalHeight, 1080);
  assert.equal(blank.sourceType, 'blank');
});

test('resolveInsertIndex handles start, before, after, and end accurately', () => {
  const pages = [makePage('p1'), makePage('p2'), makePage('p3')];
  assert.equal(resolveInsertIndex(pages, 'p2', 'start'), 0);
  assert.equal(resolveInsertIndex(pages, 'p2', 'before'), 1);
  assert.equal(resolveInsertIndex(pages, 'p2', 'after'), 2);
  assert.equal(resolveInsertIndex(pages, 'p2', 'end'), 3);
});

test('computeFitZoom calculates safe positive zoom fitting container bounds', () => {
  const zoom = computeFitZoom(800, 700, 1080, 1350, 60);
  // availW = 740, availH = 640 -> min(740/1080, 640/1350) = 0.474
  assert.ok(zoom > 0.4 && zoom < 0.5);
  assert.equal(computeFitZoom(0, 0, 1080, 1350), 1);
});
