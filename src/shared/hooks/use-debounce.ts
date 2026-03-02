/**
 * useDebounce Hook
 *
 * Returns a debounced version of a value. The debounced value
 * only updates after the specified delay has passed without
 * the source value changing.
 *
 * Primary use case: debouncing search input for autocomplete.
 */

import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
