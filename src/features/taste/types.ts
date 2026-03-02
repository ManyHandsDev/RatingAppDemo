/**
 * Taste Feature Types
 *
 * Types specific to the taste fingerprint, radar charts,
 * DNA orb visualization, and vibe matching features.
 */

/** Radar chart data point (one axis of the radar) */
export interface RadarDataPoint {
  category: string;
  score: number; // 0-100 (normalized)
}

/** Taste DNA orb color band configuration */
export interface OrbColorBand {
  categorySlug: string;
  color: string; // HSL color derived from category
  intensity: number; // 0-1, based on review count in category
}

/** Vibe match tier for UI color coding */
export type VibeMatchTier = "low" | "medium" | "high" | "perfect";

/** Map a percentage to a tier */
export function getVibeMatchTier(percent: number): VibeMatchTier {
  if (percent < 30) return "low";
  if (percent < 60) return "medium";
  if (percent < 85) return "high";
  return "perfect";
}

/** Result of client-side taste computations */
export interface TasteComputeResult {
  radarData: RadarDataPoint[];
  vibeColor: string;
}
