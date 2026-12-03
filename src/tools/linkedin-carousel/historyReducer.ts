import type {
  CarouselHistoryState,
  CarouselPage,
  CarouselSnapshot,
  InsertPlacement,
} from './types';

export const MAX_HISTORY_STEPS = 60;
export const DEFAULT_BLANK_WIDTH = 1080;
export const DEFAULT_BLANK_HEIGHT = 1350;

export type CarouselAction =
  | { type: 'SELECT_PAGE'; pageId: string | null }
  | { type: 'INSERT_PAGES'; pages: CarouselPage[]; index: number; selectFirstInserted?: boolean }
  | { type: 'UPDATE_PAGE'; pageId: string; updatedPage: CarouselPage }
  | { type: 'CACHE_EDGE_COLOR'; pageId: string; edgeColor: string }
  | { type: 'REORDER_PAGES'; fromIndex: number; toIndex: number }
  | { type: 'DELETE_PAGE'; pageId: string }
  | { type: 'DUPLICATE_PAGE'; pageId: string; newId: string }
  | { type: 'MOVE_PAGE_TO_POSITION'; pageId: string; position1Indexed: number }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'RESET_ALL' };

export function createInitialHistory(
  initialPages: CarouselPage[] = []
): CarouselHistoryState {
  return {
    past: [],
    present: {
      pages: initialPages,
      selectedPageId: initialPages[0]?.id ?? null,
    },
    future: [],
  };
}

/**
 * Push a new snapshot onto the history stack, capped at MAX_HISTORY_STEPS (60 >= 50).
 */
function commitSnapshot(
  state: CarouselHistoryState,
  nextPresent: CarouselSnapshot
): CarouselHistoryState {
  const nextPast = [...state.past, state.present];
  if (nextPast.length > MAX_HISTORY_STEPS) {
    nextPast.splice(0, nextPast.length - MAX_HISTORY_STEPS);
  }
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

/**
 * Pure helper: reorder an array item safely.
 */
export function reorderArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0 ||
    fromIndex >= list.length ||
    toIndex < 0 ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

/**
 * Pure helper: compute target insertion index from placement and currently selected page.
 */
export function resolveInsertIndex(
  pages: CarouselPage[],
  selectedPageId: string | null,
  placement: InsertPlacement
): number {
  if (placement === 'start') return 0;
  if (placement === 'end' || pages.length === 0) return pages.length;
  const selectedIndex = pages.findIndex((p) => p.id === selectedPageId);
  if (selectedIndex === -1) return pages.length;
  return placement === 'before' ? selectedIndex : selectedIndex + 1;
}

/**
 * Pure helper: match currently selected page dimensions, fallback 1080x1350.
 */
export function getBlankPageDimensions(
  pages: CarouselPage[],
  selectedPageId: string | null
): { width: number; height: number } {
  const selected = pages.find((p) => p.id === selectedPageId);
  if (selected && selected.naturalWidth > 0 && selected.naturalHeight > 0) {
    return {
      width: Math.round(selected.naturalWidth),
      height: Math.round(selected.naturalHeight),
    };
  }
  return {
    width: DEFAULT_BLANK_WIDTH,
    height: DEFAULT_BLANK_HEIGHT,
  };
}

/**
 * Pure helper: create a blank page matching selected page dimensions (fallback 1080x1350).
 */
export function createBlankPage(
  id: string,
  pages: CarouselPage[],
  selectedPageId: string | null
): CarouselPage {
  const { width, height } = getBlankPageDimensions(pages, selectedPageId);
  return {
    id,
    sourceType: 'blank',
    name: 'Blank Page',
    naturalWidth: width,
    naturalHeight: height,
    backgroundColor: '#ffffff',
    rotation: 0,
    orientationOverride: 'original',
    overlays: [],
  };
}

/**
 * Pure helper: compute Fit-to-Screen zoom factor (0.1 to 3.0) for a page inside a container.
 */
export function computeFitZoom(
  viewportWidth: number,
  viewportHeight: number,
  pageWidth: number,
  pageHeight: number,
  paddingPx: number = 48
): number {
  if (viewportWidth <= 0 || viewportHeight <= 0 || pageWidth <= 0 || pageHeight <= 0) {
    return 1;
  }
  const availW = Math.max(80, viewportWidth - paddingPx);
  const availH = Math.max(80, viewportHeight - paddingPx);
  const scale = Math.min(availW / pageWidth, availH / pageHeight);
  return Math.max(0.1, Math.min(3, Number(scale.toFixed(3))));
}

/**
 * Pure reducer handling all Phase 1 page state mutations and 60-step undo/redo.
 */
export function carouselHistoryReducer(
  state: CarouselHistoryState,
  action: CarouselAction
): CarouselHistoryState {
  const { pages, selectedPageId } = state.present;

  switch (action.type) {
    case 'SELECT_PAGE': {
      if (action.pageId === selectedPageId) return state;
      return {
        ...state,
        present: {
          ...state.present,
          selectedPageId: action.pageId,
        },
      };
    }

    case 'INSERT_PAGES': {
      if (action.pages.length === 0) return state;
      const clampedIndex = Math.max(0, Math.min(action.index, pages.length));
      const nextPages = [
        ...pages.slice(0, clampedIndex),
        ...action.pages,
        ...pages.slice(clampedIndex),
      ];
      const nextSelected =
        action.selectFirstInserted !== false
          ? action.pages[0].id
          : selectedPageId ?? action.pages[0].id;
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId: nextSelected,
      });
    }

    case 'UPDATE_PAGE': {
      const idx = pages.findIndex((p) => p.id === action.pageId);
      if (idx === -1) return state;
      const nextPages = pages.map((p) =>
        p.id === action.pageId ? action.updatedPage : p
      );
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId,
      });
    }

    case 'CACHE_EDGE_COLOR': {
      const idx = pages.findIndex((p) => p.id === action.pageId);
      if (idx === -1) return state;
      if (pages[idx].detectedEdgeColor === action.edgeColor) return state;
      const nextPages = pages.map((p) =>
        p.id === action.pageId ? { ...p, detectedEdgeColor: action.edgeColor } : p
      );
      return {
        ...state,
        present: {
          ...state.present,
          pages: nextPages,
        },
      };
    }

    case 'REORDER_PAGES': {
      if (
        action.fromIndex === action.toIndex ||
        action.fromIndex < 0 ||
        action.fromIndex >= pages.length ||
        action.toIndex < 0 ||
        action.toIndex >= pages.length
      ) {
        return state;
      }
      const nextPages = reorderArray(pages, action.fromIndex, action.toIndex);
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId,
      });
    }

    case 'MOVE_PAGE_TO_POSITION': {
      const fromIndex = pages.findIndex((p) => p.id === action.pageId);
      if (fromIndex === -1) return state;
      const clampedPos = Math.max(
        1,
        Math.min(Math.round(action.position1Indexed), pages.length)
      );
      const toIndex = clampedPos - 1;
      if (fromIndex === toIndex) return state;
      const nextPages = reorderArray(pages, fromIndex, toIndex);
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId: action.pageId,
      });
    }

    case 'DUPLICATE_PAGE': {
      const idx = pages.findIndex((p) => p.id === action.pageId);
      if (idx === -1) return state;
      const source = pages[idx];
      const duplicate: CarouselPage = {
        ...source,
        id: action.newId,
        name: `${source.name} (Copy)`,
        overlays: source.overlays.map((o) => ({ ...o })),
      };
      const nextPages = [
        ...pages.slice(0, idx + 1),
        duplicate,
        ...pages.slice(idx + 1),
      ];
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId: duplicate.id,
      });
    }

    case 'DELETE_PAGE': {
      const idx = pages.findIndex((p) => p.id === action.pageId);
      if (idx === -1) return state;
      const nextPages = pages.filter((p) => p.id !== action.pageId);
      let nextSelected = selectedPageId;
      if (selectedPageId === action.pageId) {
        if (nextPages.length === 0) {
          nextSelected = null;
        } else {
          const fallbackIdx = Math.min(idx, nextPages.length - 1);
          nextSelected = nextPages[fallbackIdx].id;
        }
      }
      return commitSnapshot(state, {
        pages: nextPages,
        selectedPageId: nextSelected,
      });
    }

    case 'UNDO': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      return {
        past: nextPast,
        present: previous,
        future: [state.present, ...state.future].slice(0, MAX_HISTORY_STEPS),
      };
    }

    case 'REDO': {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      const nextFuture = state.future.slice(1);
      return {
        past: [...state.past, state.present].slice(-MAX_HISTORY_STEPS),
        present: next,
        future: nextFuture,
      };
    }

    case 'RESET_ALL': {
      return createInitialHistory([]);
    }

    default:
      return state;
  }
}
