/**
 * Taste Queries
 *
 * Server-side queries for taste profiles and similarity data.
 * Reads from reviews (joined with items/categories) for taste profiles,
 * and from materialized views for similarity computations.
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import { correlationToPercent, cosineSimilarityToPercent } from "@/shared/lib/utils";
import { PAGE_SIZES, TASTE } from "@/shared/lib/constants";
import type { TasteProfile, VibeMatch, ProfileWithStats } from "@/shared/types/common";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";

/**
 * Normalize a review score (0.5-5.0) to a 0-100 scale for radar chart display.
 */
function normalizeScore(score: number): number {
  // 0.5 → 0, 5.0 → 100
  return Math.round(((score - 0.5) / 4.5) * 100);
}

/**
 * Get the taste profile for a user.
 *
 * Queries reviews joined with items and categories, grouped by category slug.
 * Computes per-category averageScore (normalized 0-100 from 0.5-5.0 scale)
 * and reviewCount.
 */
export async function getTasteProfile(userId: string): Promise<TasteProfile> {
  const supabase = await createServerClient();

  // Query reviews with item + category info for this user
  const { data: reviews, error } = await supabase
    .from("reviews")
    .select(
      `
      overall_score,
      items!reviews_item_id_fkey (
        categories!items_category_id_fkey (
          name,
          slug
        )
      )
    `
    )
    .eq("user_id", userId);

  if (error) {
    throw new Error(`Failed to fetch taste profile: ${error.message}`);
  }

  if (!reviews || reviews.length === 0) {
    return {
      userId,
      categories: [],
      totalReviews: 0,
      topCategory: null,
    };
  }

  // Aggregate scores by category
  const categoryMap = new Map<
    string,
    { slug: string; name: string; totalScore: number; count: number }
  >();

  for (const review of reviews) {
    const item = review.items as unknown as {
      categories: { name: string; slug: string } | null;
    } | null;

    if (!item?.categories) continue;

    const { slug, name } = item.categories;
    const existing = categoryMap.get(slug);

    if (existing) {
      existing.totalScore += review.overall_score;
      existing.count += 1;
    } else {
      categoryMap.set(slug, {
        slug,
        name,
        totalScore: review.overall_score,
        count: 1,
      });
    }
  }

  // Transform to TasteProfile categories
  const categories = Array.from(categoryMap.values())
    .map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      averageScore: normalizeScore(cat.totalScore / cat.count),
      reviewCount: cat.count,
    }))
    .sort((a, b) => b.reviewCount - a.reviewCount);

  // Top category is the one with the most reviews
  const topCategory = categories.length > 0 ? categories[0].slug : null;

  return {
    userId,
    categories,
    totalReviews: reviews.length,
    topCategory,
  };
}

/**
 * Get the vibe match between two users.
 *
 * Uses GloVe embedding cosine similarity as primary signal, falls back
 * to Pearson correlation from user_taste_similarities matview.
 * Also fetches per-category breakdown when available.
 */
export async function getVibeMatch(
  userAId: string,
  userBId: string
): Promise<VibeMatch> {
  const supabase = await createServerClient();

  // Embedding table stores user_a < user_b, so sort the pair
  const [sortedA, sortedB] = [userAId, userBId].sort();

  // Fetch embedding similarity, Pearson correlation, and category breakdown in parallel
  const [embeddingResult, overallResult, categoryResult] = await Promise.all([
    supabase
      .from("user_embedding_similarities")
      .select("cosine_similarity")
      .eq("user_a", sortedA)
      .eq("user_b", sortedB)
      .maybeSingle(),
    supabase
      .from("user_taste_similarities")
      .select("correlation, shared_ratings")
      .eq("user_a", sortedA)
      .eq("user_b", sortedB)
      .maybeSingle(),
    supabase
      .from("user_taste_similarities_by_category")
      .select("category, correlation, shared_ratings")
      .eq("user_a", sortedA)
      .eq("user_b", sortedB),
  ]);

  const embeddingSim = embeddingResult.data?.cosine_similarity ?? 0;
  const overallCorrelation = overallResult.data?.correlation ?? 0;
  const sharedRatings = overallResult.data?.shared_ratings ?? 0;

  // Use embedding similarity when available, otherwise fall back to Pearson
  const overallPercent = embeddingSim > 0
    ? cosineSimilarityToPercent(embeddingSim)
    : correlationToPercent(overallCorrelation);

  // Build category breakdown
  const categoryBreakdown: VibeMatch["categoryBreakdown"] = [];
  if (categoryResult.data) {
    for (const row of categoryResult.data) {
      categoryBreakdown.push({
        category: row.category,
        percent: correlationToPercent(row.correlation ?? 0),
        sharedCount: row.shared_ratings ?? 0,
      });
    }
  }

  // Sort breakdown by shared count desc
  categoryBreakdown.sort((a, b) => b.sharedCount - a.sharedCount);

  return {
    userAId,
    userBId,
    overallPercent,
    sharedRatings,
    categoryBreakdown,
  };
}

/**
 * Get users with the most similar taste to the given user.
 *
 * Uses GloVe embedding cosine similarity as primary signal, falls back
 * to Pearson correlation. Joins with profiles and transforms to ProfileWithStats.
 */
export async function getSimilarUsers(
  userId: string,
  limit?: number
): Promise<Array<{ profile: ProfileWithStats; matchPercent: number }>> {
  const pageSize = limit ?? PAGE_SIZES.discovery;
  const supabase = await createServerClient();

  // Try embedding similarities first, fall back to Pearson correlation
  const [embAsA, embAsB] = await Promise.all([
    supabase
      .from("user_embedding_similarities")
      .select("user_b, cosine_similarity")
      .eq("user_a", userId)
      .order("cosine_similarity", { ascending: false })
      .limit(pageSize),
    supabase
      .from("user_embedding_similarities")
      .select("user_a, cosine_similarity")
      .eq("user_b", userId)
      .order("cosine_similarity", { ascending: false })
      .limit(pageSize),
  ]);

  const matchMap = new Map<string, number>();
  let usingEmbeddings = false;

  if (embAsA.data) {
    for (const row of embAsA.data) {
      matchMap.set(row.user_b, row.cosine_similarity ?? 0);
      usingEmbeddings = true;
    }
  }
  if (embAsB.data) {
    for (const row of embAsB.data) {
      const existing = matchMap.get(row.user_a);
      if (existing === undefined || (row.cosine_similarity ?? 0) > existing) {
        matchMap.set(row.user_a, row.cosine_similarity ?? 0);
        usingEmbeddings = true;
      }
    }
  }

  // Fallback to Pearson correlation
  if (matchMap.size === 0) {
    const [corrAsA, corrAsB] = await Promise.all([
      supabase
        .from("user_taste_similarities")
        .select("user_b, correlation, shared_ratings")
        .eq("user_a", userId)
        .gte("shared_ratings", TASTE.minSharedRatings)
        .order("correlation", { ascending: false })
        .limit(pageSize),
      supabase
        .from("user_taste_similarities")
        .select("user_a, correlation, shared_ratings")
        .eq("user_b", userId)
        .gte("shared_ratings", TASTE.minSharedRatings)
        .order("correlation", { ascending: false })
        .limit(pageSize),
    ]);

    if (corrAsA.data) {
      for (const row of corrAsA.data) {
        matchMap.set(row.user_b, row.correlation ?? 0);
      }
    }
    if (corrAsB.data) {
      for (const row of corrAsB.data) {
        const existing = matchMap.get(row.user_a);
        if (existing === undefined || (row.correlation ?? 0) > existing) {
          matchMap.set(row.user_a, row.correlation ?? 0);
        }
      }
    }
  }

  if (matchMap.size === 0) {
    return [];
  }

  // Sort by similarity desc and take top N
  const sortedMatches = Array.from(matchMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, pageSize);

  const otherUserIds = sortedMatches.map(([id]) => id);

  // Fetch profiles for matched users
  const { data: profiles, error: profilesError } = await supabase
    .from("profiles")
    .select("id, username, display_name, bio, avatar_url, header_url, theme_color, created_at")
    .in("id", otherUserIds);

  if (profilesError) {
    throw new Error(`Failed to fetch similar user profiles: ${profilesError.message}`);
  }

  const profileMap = new Map<string, ProfileWithStats>();

  if (profiles) {
    const [reviewRows, followerRows, followingRows] = await Promise.all([
      supabase.from("reviews").select("user_id").in("user_id", otherUserIds),
      supabase.from("follows").select("following_id").in("following_id", otherUserIds),
      supabase.from("follows").select("follower_id").in("follower_id", otherUserIds),
    ]);

    const reviewCountMap = new Map<string, number>();
    const followerCountMap = new Map<string, number>();
    const followingCountMap = new Map<string, number>();
    if (reviewRows.data) {
      for (const r of reviewRows.data) {
        reviewCountMap.set(r.user_id, (reviewCountMap.get(r.user_id) ?? 0) + 1);
      }
    }
    if (followerRows.data) {
      for (const r of followerRows.data) {
        followerCountMap.set(r.following_id, (followerCountMap.get(r.following_id) ?? 0) + 1);
      }
    }
    if (followingRows.data) {
      for (const r of followingRows.data) {
        followingCountMap.set(r.follower_id, (followingCountMap.get(r.follower_id) ?? 0) + 1);
      }
    }

    for (const profile of profiles) {
      profileMap.set(profile.id, {
        id: profile.id,
        username: profile.username,
        displayName: profile.display_name ?? profile.username,
        bio: profile.bio ?? "",
        avatarUrl: profile.avatar_url,
        headerUrl: profile.header_url,
        themeColor: profile.theme_color ?? DEFAULT_THEME_COLOR,
        reviewCount: reviewCountMap.get(profile.id) ?? 0,
        followerCount: followerCountMap.get(profile.id) ?? 0,
        followingCount: followingCountMap.get(profile.id) ?? 0,
        createdAt: new Date(profile.created_at),
      });
    }
  }

  const results: Array<{ profile: ProfileWithStats; matchPercent: number }> = [];

  for (const [otherId, similarity] of sortedMatches) {
    const profile = profileMap.get(otherId);
    if (profile) {
      results.push({
        profile,
        matchPercent: usingEmbeddings
          ? cosineSimilarityToPercent(similarity)
          : correlationToPercent(similarity),
      });
    }
  }

  return results;
}
