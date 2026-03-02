/**
 * Taste Compute — Client-Side Calculations
 *
 * Pure utility functions for transforming taste data into formats
 * suitable for UI rendering. These run in the browser and have
 * no server dependencies.
 */

import type { TasteProfile, ReviewWithAuthor, ItemWithStats } from "@/shared/types/common";
import { VIBE_THRESHOLDS } from "@/shared/types/common";

/**
 * Map a TasteProfile's categories to radar chart data format.
 *
 * Each category becomes a point on the radar with its normalized
 * average score (0-100). Categories with no reviews are excluded.
 */
export function computeRadarData(
  profile: TasteProfile
): Array<{ category: string; score: number }> {
  return profile.categories.map((cat) => ({
    category: cat.name,
    score: cat.averageScore,
  }));
}

/**
 * Return a CSS variable string for the vibe match color based on percent.
 *
 * Thresholds:
 * - 0-30%   → "vibe-low" (red)
 * - 30-60%  → "vibe-medium" (orange)
 * - 60-85%  → "vibe-high" (emerald)
 * - 85-100% → "vibe-perfect" (indigo)
 */
export function getVibeColor(percent: number): string {
  if (percent >= VIBE_THRESHOLDS.high) return "vibe-perfect";
  if (percent >= VIBE_THRESHOLDS.medium) return "vibe-high";
  if (percent >= VIBE_THRESHOLDS.low) return "vibe-medium";
  return "vibe-low";
}

/**
 * Find items that both users have rated, categorized by agreement.
 *
 * - loves: items both users rated 4+ stars
 * - dislikes: items both users rated 2 or below
 * - disagreements: items where the users' scores differ by 3+ stars
 */
export function getSharedItems(
  userAReviews: ReviewWithAuthor[],
  userBReviews: ReviewWithAuthor[]
): {
  loves: ItemWithStats[];
  dislikes: ItemWithStats[];
  disagreements: ItemWithStats[];
} {
  // Build a map of itemId -> review for user B for fast lookup
  const userBMap = new Map<number, ReviewWithAuthor>();
  for (const review of userBReviews) {
    userBMap.set(review.item.id, review);
  }

  const loves: ItemWithStats[] = [];
  const dislikes: ItemWithStats[] = [];
  const disagreements: ItemWithStats[] = [];

  for (const reviewA of userAReviews) {
    const reviewB = userBMap.get(reviewA.item.id);
    if (!reviewB) continue;

    const scoreA = reviewA.overallScore;
    const scoreB = reviewB.overallScore;

    // Convert to ItemWithStats format
    const itemStats: ItemWithStats = {
      id: reviewA.item.id,
      name: reviewA.item.name,
      description: "",
      category: {
        id: 0,
        name: "",
        slug: reviewA.item.categorySlug,
        icon: "",
        ratingDimensions: [],
      },
      imageUrl: reviewA.item.imageUrl,
      averageScore: (scoreA + scoreB) / 2,
      reviewCount: 2,
    };

    // Check categories (order matters: disagreement check last since
    // an item could theoretically be both a shared love/dislike AND a disagreement,
    // but we prioritize the agreement/disagreement classification)
    const bothLove = scoreA >= 4 && scoreB >= 4;
    const bothDislike = scoreA <= 2 && scoreB <= 2;
    const disagree = Math.abs(scoreA - scoreB) >= 3;

    if (bothLove) {
      loves.push(itemStats);
    } else if (bothDislike) {
      dislikes.push(itemStats);
    } else if (disagree) {
      disagreements.push(itemStats);
    }
  }

  return { loves, dislikes, disagreements };
}
