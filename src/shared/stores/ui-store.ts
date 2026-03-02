/**
 * UI Store (Zustand)
 *
 * OWNER OF: Application chrome state — theme, navigation, notifications.
 *
 * Written by: theme toggle, nav interactions, notification polling.
 * Read by: app shell, nav bar, theme provider.
 *
 * The `theme` value is persisted to localStorage via Zustand middleware.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

type ThemeMode = "light" | "dark" | "system";

interface UiState {
  /** Current theme mode */
  theme: ThemeMode;

  /** Whether the mobile navigation drawer is open */
  mobileNavOpen: boolean;

  /** Unread notification count (displayed as badge) */
  notificationCount: number;

  setTheme: (theme: ThemeMode) => void;
  setMobileNavOpen: (open: boolean) => void;
  setNotificationCount: (count: number) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "dark", // Dark mode is the primary experience
      mobileNavOpen: false,
      notificationCount: 0,

      setTheme: (theme) => set({ theme }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setNotificationCount: (notificationCount) => set({ notificationCount }),
    }),
    {
      name: "vibe-ui",
      partialize: (state) => ({ theme: state.theme }), // Only persist theme
    }
  )
);
