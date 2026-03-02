/**
 * Feed Store (Zustand)
 *
 * OWNER OF: Feed view state for preserving position on back-navigation.
 *
 * Written by: feed page infinite scroll.
 * Read by: feed page (to restore position when navigating back).
 *
 * This store is ephemeral — it is NOT persisted to localStorage.
 * It exists solely to avoid re-fetching the feed when the user
 * navigates to an item/profile and then presses back.
 */

import { create } from "zustand";
import type { FeedItem } from "@/shared/types/common";

interface FeedState {
  /** Cached feed items */
  items: FeedItem[];

  /** Scroll position to restore */
  scrollY: number;

  /** Cursor for next page fetch, null if no more pages */
  nextCursor: string | null;

  /** Replace all feed items (initial load or refresh) */
  setItems: (items: FeedItem[], nextCursor?: string | null) => void;

  /** Append items from next page */
  appendItems: (items: FeedItem[], cursor: string | null) => void;

  /** Save current scroll position */
  setScrollY: (y: number) => void;

  /** Clear feed cache (e.g., on user change) */
  clear: () => void;
}

export const useFeedStore = create<FeedState>((set) => ({
  items: [],
  scrollY: 0,
  nextCursor: null,

  setItems: (items, nextCursor = null) => set({ items, scrollY: 0, nextCursor }),
  appendItems: (newItems, nextCursor) =>
    set((state) => ({ items: [...state.items, ...newItems], nextCursor })),
  setScrollY: (scrollY) => set({ scrollY }),
  clear: () => set({ items: [], scrollY: 0, nextCursor: null }),
}));
