"use client";

import { useEffect } from "react";
import { useUiStore } from "@/shared/stores/ui-store";

/**
 * Reads the persisted theme from the Zustand store on mount
 * and applies the correct class to <html>. Also listens for
 * system preference changes when theme is set to "system".
 */
export function ThemeInitializer() {
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;

    function apply(mode: typeof theme) {
      if (mode === "dark") {
        root.classList.add("dark");
      } else if (mode === "light") {
        root.classList.remove("dark");
      } else {
        // system
        const prefersDark = window.matchMedia(
          "(prefers-color-scheme: dark)"
        ).matches;
        root.classList.toggle("dark", prefersDark);
      }
    }

    apply(theme);

    // Listen for OS-level changes when in "system" mode
    if (theme === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      const handler = (e: MediaQueryListEvent) =>
        root.classList.toggle("dark", e.matches);
      mq.addEventListener("change", handler);
      return () => mq.removeEventListener("change", handler);
    }
  }, [theme]);

  return null;
}
