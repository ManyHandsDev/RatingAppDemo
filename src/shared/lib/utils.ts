/**
 * Shared Utilities
 *
 * General-purpose utility functions used across all features.
 */

import { type ClassValue, clsx } from "clsx";
import { formatDistanceToNow } from "date-fns";
import { twMerge } from "tailwind-merge";

/** Merge Tailwind CSS classes with conflict resolution */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a Date to a human-readable relative string (e.g., "2 hours ago") */
export function formatDate(date: Date): string {
  return formatDistanceToNow(date, { addSuffix: true });
}

/** Format a number with compact notation (e.g., 1.2K, 3.4M) */
export function formatNumber(n: number): string {
  if (n < 1000) return n.toString();
  if (n < 1_000_000) return `${(n / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}

/** Convert Pearson correlation (-1 to 1) to a 0-100 percentage */
export function correlationToPercent(correlation: number): number {
  return Math.round(((correlation + 1) / 2) * 100);
}

/**
 * Convert cosine similarity (0-1) to a display percentage (0-100).
 *
 * Averaged GloVe vectors cluster in the 0.75-0.98 range due to shared
 * high-dimensional structure. We use a floor of 0.75 and a power curve
 * to ensure only genuinely close matches score high:
 *
 *   0.75 → 0%,  0.80 → 10%,  0.85 → 24%,  0.90 → 42%,
 *   0.95 → 65%, 0.98 → 82%,  1.00 → 100%
 */
export function cosineSimilarityToPercent(similarity: number): number {
  const floor = 0.75;
  const linear = (similarity - floor) / (1 - floor);
  const clamped = Math.max(0, Math.min(1, linear));
  // Power curve (1.5) compresses low similarity, expands high similarity
  const curved = Math.pow(clamped, 1.5);
  return Math.round(curved * 100);
}
