/**
 * Editor Store (Zustand)
 *
 * OWNER OF: Profile grid editor state (unsaved draft).
 *
 * Written by: grid builder UI (drag-and-drop operations).
 * Read by: grid builder UI.
 *
 * This store is ephemeral — it holds the unsaved draft state while
 * the user is editing their profile grid. On save, the grid builder
 * calls profile-actions.updateProfileGrid() and then reset().
 */

import { create } from "zustand";
import type { ProfileGridItem, GridItemContent } from "@/shared/types/common";

interface EditorState {
  /** Current grid items in their edited positions */
  items: ProfileGridItem[];

  /** True if any change has been made since the last save/reset */
  isDirty: boolean;

  /** ID of the currently dragged item (for @dnd-kit), null if not dragging */
  activeId: string | null;

  /** Set all grid items (initial load from server) */
  setItems: (items: ProfileGridItem[]) => void;

  /** Move an item from one position to another (called during drag) */
  moveItem: (fromIndex: number, toIndex: number) => void;

  /** Add a new item at the next available position */
  addItem: (item: ProfileGridItem) => void;

  /** Remove an item by position */
  removeItem: (position: number) => void;

  /** Update the content of a specific item (e.g. inline text editing) */
  updateItemContent: (itemId: number, content: GridItemContent) => void;

  /** Set the currently dragged item ID */
  setActiveId: (id: string | null) => void;

  /** Reset to server state (called after save or cancel) */
  reset: (items: ProfileGridItem[]) => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  items: [],
  isDirty: false,
  activeId: null,

  setItems: (items) => set({ items, isDirty: false }),

  moveItem: (fromIndex, toIndex) =>
    set((state) => {
      const newItems = [...state.items];
      const [moved] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, moved);
      // Recalculate positions after move
      const reindexed = newItems.map((item, i) => ({ ...item, position: i }));
      return { items: reindexed, isDirty: true };
    }),

  addItem: (item) =>
    set((state) => ({
      items: [...state.items, item],
      isDirty: true,
    })),

  removeItem: (position) =>
    set((state) => {
      const filtered = state.items.filter((item) => item.position !== position);
      const reindexed = filtered.map((item, i) => ({ ...item, position: i }));
      return { items: reindexed, isDirty: true };
    }),

  updateItemContent: (itemId, content) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === itemId ? { ...item, content } : item
      ),
      isDirty: true,
    })),

  setActiveId: (activeId) => set({ activeId }),

  reset: (items) => set({ items, isDirty: false, activeId: null }),
}));
