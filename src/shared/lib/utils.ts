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
