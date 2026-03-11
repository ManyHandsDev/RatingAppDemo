/**
 * Discovery Queries
 *
 * Server-side queries for the discovery page: finding similar users
 * the current user hasn't followed yet, and trending items.
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import { correlationToPercent, cosineSimilarityToPercent } from "@/shared/lib/utils";
import { PAGE_SIZES, TASTE } from "@/shared/lib/constants";
import type { ProfileWithStats, ItemWithStats } from "@/shared/types/common";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";

/**
 * Get discovery suggestions: similar users the current user hasn't followed yet.
 *
 * Queries user_embedding_similarities (GloVe cosine) as primary source,
 * falls back to user_taste_similarities (Pearson correlation) if no
 * embedding data exists. Filters out already-followed users, joins with
 * profiles, and annotates with shared tags.
 */
export async function getDiscoverySuggestions(
  userId: string,
  limit?: number
): Promise<
  Array<{
    profile: ProfileWithStats;
    matchPercent: number;
    sharedTag?: string;
  }>
> {
  const pageSize = limit ?? PAGE_SIZES.discovery;
  const supabase = await createServerClient();

  // Get users the current user already follows
  const { data: follows } = await supabase
    .from("follows")
    .select("following_id")
    .eq("follower_id", userId);

  const followedIds = new Set<string>(
    (follows ?? []).map((f) => f.following_id)
  );
  // Also exclude self
  followedIds.add(userId);

  // Query embedding similarities (GloVe cosine) as primary source
  const fetchLimit = pageSize * 3;

  const [embAsA, embAsB] = await Promise.all([
    supabase
      .from("user_embedding_similarities")
      .select("user_b, cosine_similarity")
      .eq("user_a", userId)
      .order("cosine_similarity", { ascending: false })
      .limit(fetchLimit),
    supabase
      .from("user_embedding_similarities")
      .select("user_a, cosine_similarity")
      .eq("user_b", userId)
      .order("cosine_similarity", { ascending: false })
      .limit(fetchLimit),
  ]);

  // Merge results, filtering out followed users
  // matchMap stores similarity scores (0-1 for cosine, -1 to 1 for correlation)
  const matchMap = new Map<string, number>();
  let usingEmbeddings = false;

  if (embAsA.data) {
    for (const row of embAsA.data) {
      if (!followedIds.has(row.user_b)) {
        matchMap.set(row.user_b, row.cosine_similarity ?? 0);
        usingEmbeddings = true;
      }
    }
  }
  if (embAsB.data) {
    for (const row of embAsB.data) {
      if (!followedIds.has(row.user_a)) {
        const existing = matchMap.get(row.user_a);
        if (existing === undefined || (row.cosine_similarity ?? 0) > existing) {
          matchMap.set(row.user_a, row.cosine_similarity ?? 0);
          usingEmbeddings = true;
        }
      }
    }
  }

  // Fallback to Pearson correlation if no embedding data
  if (matchMap.size === 0) {
    const [corrAsA, corrAsB] = await Promise.all([
      supabase
        .from("user_taste_similarities")
        .select("user_b, correlation, shared_ratings")
        .eq("user_a", userId)
        .gte("shared_ratings", TASTE.minSharedRatings)
        .order("correlation", { ascending: false })
        .limit(fetchLimit),
      supabase
        .from("user_taste_similarities")
        .select("user_a, correlation, shared_ratings")
        .eq("user_b", userId)
        .gte("shared_ratings", TASTE.minSharedRatings)
        .order("correlation", { ascending: false })
        .limit(fetchLimit),
    ]);

    if (corrAsA.data) {
      for (const row of corrAsA.data) {
        if (!followedIds.has(row.user_b)) {
          matchMap.set(row.user_b, row.correlation ?? 0);
        }
      }
    }
    if (corrAsB.data) {
      for (const row of corrAsB.data) {
        if (!followedIds.has(row.user_a)) {
          const existing = matchMap.get(row.user_a);
          if (existing === undefined || (row.correlation ?? 0) > existing) {
            matchMap.set(row.user_a, row.correlation ?? 0);
          }
        }
      }
    }
  }

  if (matchMap.size === 0) {
    return [];
  }

  // Sort by correlation desc and take top N
  const sortedMatches = Array.from(matchMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, pageSize);

  const otherUserIds = sortedMatches.map(([id]) => id);

  // Fetch profiles, batched counts (3 queries instead of 3*N), and per-category similarity in parallel
  const [profilesResult, categorySimResult, reviewRows, followerRows, followingRows] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url, header_url, theme_color, created_at")
        .in("id", otherUserIds),
      // Get per-category similarities to find shared top tags
      supabase
        .from("user_taste_similarities_by_category")
        .select("user_a, user_b, category, correlation")
        .or(
          otherUserIds
            .map((otherId) => {
              const [a, b] = [userId, otherId].sort();
              return `and(user_a.eq.${a},user_b.eq.${b})`;
            })
            .join(",")
        )
        .order("correlation", { ascending: false }),
      supabase.from("reviews").select("user_id").in("user_id", otherUserIds),
      supabase.from("follows").select("following_id").in("following_id", otherUserIds),
      supabase.from("follows").select("follower_id").in("follower_id", otherUserIds),
    ]);

  // Build count maps from batched results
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

  // Build shared tag map: for each other user, find their best shared category
  const sharedTagMap = new Map<string, string>();
  if (categorySimResult.data) {
    for (const row of categorySimResult.data) {
      const otherId = row.user_a === userId ? row.user_b : row.user_a;
      // Only set the first (highest correlation) category per user
      if (!sharedTagMap.has(otherId)) {
        sharedTagMap.set(otherId, row.category);
      }
    }
  }

  // Build profile map
  const profileMap = new Map<string, ProfileWithStats>();
  if (profilesResult.data) {
    for (const profile of profilesResult.data) {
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

  // Build result array preserving sort order
  const results: Array<{
    profile: ProfileWithStats;
    matchPercent: number;
    sharedTag?: string;
  }> = [];

  for (const [otherId, similarity] of sortedMatches) {
    const profile = profileMap.get(otherId);
    if (profile) {
      results.push({
        profile,
        matchPercent: usingEmbeddings
          ? cosineSimilarityToPercent(similarity)
          : correlationToPercent(similarity),
        sharedTag: sharedTagMap.get(otherId),
      });
    }
  }

  return results;
}

/**
 * Get trending items based on number of reviews in the last 7 days.
 *
 * Optionally filter by category slug. Returns ItemWithStats sorted
 * by recent review count descending.
 */
export async function getTrendingItems(
  category?: string,
  limit?: number
): Promise<ItemWithStats[]> {
  const pageSize = limit ?? PAGE_SIZES.default;
  const supabase = await createServerClient();

  // Calculate the date 7 days ago
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const sinceDate = sevenDaysAgo.toISOString();

  // Query recent reviews with category filter applied at SQL level.
  // We use a limit to cap the number of rows fetched — enough to get
  // a good sample of trending items without pulling the entire table.
  // 500 recent reviews is sufficient to identify the top trending items.
  const fetchLimit = Math.max(pageSize * 25, 500);

  let query = supabase
    .from("reviews")
    .select(
      `
      item_id,
      items!reviews_item_id_fkey (
        id,
        name,
        description,
        image_url,
        categories!items_category_id_fkey (
          id,
          name,
          slug,
          icon,
          rating_dimensions
        )
      )
    `
    )
    .gte("created_at", sinceDate)
    .order("created_at", { ascending: false })
    .limit(fetchLimit);

  // Apply category filter at SQL level via inner join filter
  if (category) {
    query = query.eq("items.categories.slug", category);
  }

  const { data: recentReviews, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch trending items: ${error.message}`);
  }

  if (!recentReviews || recentReviews.length === 0) {
    return [];
  }

  // Aggregate by item_id
  const itemMap = new Map<
    number,
    {
      item: {
        id: number;
        name: string;
        description: string | null;
        image_url: string | null;
        categories: {
          id: number;
          name: string;
          slug: string;
          icon: string;
          rating_dimensions: string[];
        } | null;
      };
      recentCount: number;
    }
  >();

  for (const review of recentReviews) {
    const item = review.items as unknown as {
      id: number;
      name: string;
      description: string | null;
      image_url: string | null;
      categories: {
        id: number;
        name: string;
        slug: string;
        icon: string;
        rating_dimensions: string[];
      } | null;
    } | null;

    if (!item) continue;

    // Skip items that don't match the category filter (safety check —
    // the SQL filter handles this, but inner join filtering on nested
    // relations may still return rows with null nested objects)
    if (category && item.categories?.slug !== category) continue;

    const existing = itemMap.get(item.id);
    if (existing) {
      existing.recentCount += 1;
    } else {
      itemMap.set(item.id, { item, recentCount: 1 });
    }
  }

  // Sort by recent review count desc first, then take only the top items
  const sorted = Array.from(itemMap.entries())
    .sort((a, b) => b[1].recentCount - a[1].recentCount)
    .slice(0, pageSize);

  const trendingItemIds = sorted.map(([id]) => id);

  if (trendingItemIds.length === 0) {
    return [];
  }

  // Get all-time stats only for the top trending items (bounded to pageSize)
  const { data: allReviews } = await supabase
    .from("reviews")
    .select("item_id, overall_score")
    .in("item_id", trendingItemIds);

  // Compute average scores and total counts
  const statsMap = new Map<number, { totalScore: number; count: number }>();
  if (allReviews) {
    for (const r of allReviews) {
      const existing = statsMap.get(r.item_id);
      if (existing) {
        existing.totalScore += r.overall_score;
        existing.count += 1;
      } else {
        statsMap.set(r.item_id, {
          totalScore: r.overall_score,
          count: 1,
        });
      }
    }
  }

  // Transform to ItemWithStats
  return sorted.map(([itemId, { item }]) => {
    const stats = statsMap.get(itemId);
    const avgScore = stats ? stats.totalScore / stats.count : 0;
    const reviewCount = stats?.count ?? 0;
    const cat = item.categories;

    return {
      id: item.id,
      name: item.name,
      description: item.description ?? "",
      category: {
        id: cat?.id ?? 0,
        name: cat?.name ?? "",
        slug: cat?.slug ?? "unknown",
        icon: cat?.icon ?? "circle",
        ratingDimensions: (cat?.rating_dimensions as string[] | undefined) ?? [],
      },
      imageUrl: item.image_url,
      averageScore: Math.round(avgScore * 10) / 10,
      reviewCount,
    };
  });
}

/**
 * Get recommended items for a user based on embedding similarities.
 *
 * Strategy:
 * 1. Find items similar to items the user has already reviewed
 *    (using item_embedding_similarities table)
 * 2. Fallback: find similar users → get their top-rated items
 * 3. Exclude items the user has already reviewed
 */
export async function getRecommendedItems(
  userId: string,
  limit: number = 12
): Promise<ItemWithStats[]> {
  const supabase = await createServerClient();

  // Get user's reviewed item IDs
  const { data: userReviews } = await supabase
    .from("reviews")
    .select("item_id")
    .eq("user_id", userId);

  const reviewedItemIds = new Set<number>(
    (userReviews ?? []).map((r) => r.item_id)
  );

  const candidateScores = new Map<number, number>();

  // Strategy 1: Item-based collaborative filtering via embeddings
  if (reviewedItemIds.size > 0) {
    const reviewedIds = Array.from(reviewedItemIds);

    // Fetch similarities where user's items appear on either side
    const [asItemA, asItemB] = await Promise.all([
      supabase
        .from("item_embedding_similarities")
        .select("item_a, item_b, cosine_similarity")
        .in("item_a", reviewedIds)
        .order("cosine_similarity", { ascending: false })
        .limit(limit * 5),
      supabase
        .from("item_embedding_similarities")
        .select("item_a, item_b, cosine_similarity")
        .in("item_b", reviewedIds)
        .order("cosine_similarity", { ascending: false })
        .limit(limit * 5),
    ]);

    if (asItemA.data) {
      for (const row of asItemA.data) {
        if (!reviewedItemIds.has(row.item_b)) {
          const existing = candidateScores.get(row.item_b) ?? 0;
          candidateScores.set(row.item_b, Math.max(existing, row.cosine_similarity));
        }
      }
    }
    if (asItemB.data) {
      for (const row of asItemB.data) {
        if (!reviewedItemIds.has(row.item_a)) {
          const existing = candidateScores.get(row.item_a) ?? 0;
          candidateScores.set(row.item_a, Math.max(existing, row.cosine_similarity));
        }
      }
    }
  }

  // Strategy 2: User-based fallback — find similar users' top-rated items
  if (candidateScores.size < limit) {
    const [asUserA, asUserB] = await Promise.all([
      supabase
        .from("user_embedding_similarities")
        .select("user_b, cosine_similarity")
        .eq("user_a", userId)
        .order("cosine_similarity", { ascending: false })
        .limit(10),
      supabase
        .from("user_embedding_similarities")
        .select("user_a, cosine_similarity")
        .eq("user_b", userId)
        .order("cosine_similarity", { ascending: false })
        .limit(10),
    ]);

    const similarUserIds: string[] = [];
    if (asUserA.data) {
      for (const row of asUserA.data) similarUserIds.push(row.user_b);
    }
    if (asUserB.data) {
      for (const row of asUserB.data) similarUserIds.push(row.user_a);
    }

    if (similarUserIds.length > 0) {
      const { data: theirReviews } = await supabase
        .from("reviews")
        .select("item_id, overall_score")
        .in("user_id", similarUserIds)
        .gte("overall_score", 4.0)
        .order("overall_score", { ascending: false })
        .limit(limit * 3);

      if (theirReviews) {
        for (const r of theirReviews) {
          if (!reviewedItemIds.has(r.item_id) && !candidateScores.has(r.item_id)) {
            // Use normalized score (4-5 → 0.5-1.0) as a fallback similarity
            candidateScores.set(r.item_id, (r.overall_score - 3) / 2 * 0.5);
          }
        }
      }
    }
  }

  if (candidateScores.size === 0) {
    return [];
  }

  // Sort by score and take top N
  const topItems = Array.from(candidateScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  const itemIds = topItems.map(([id]) => id);

  // Fetch item details
  const { data: itemsData } = await supabase
    .from("items")
    .select(`
      id,
      name,
      description,
      image_url,
      categories:category_id (
        id,
        name,
        slug,
        icon,
        rating_dimensions
      )
    `)
    .in("id", itemIds);

  if (!itemsData || itemsData.length === 0) {
    return [];
  }

  // Fetch review stats
  const { data: allReviews } = await supabase
    .from("reviews")
    .select("item_id, overall_score")
    .in("item_id", itemIds);

  const statsMap = new Map<number, { totalScore: number; count: number }>();
  if (allReviews) {
    for (const r of allReviews) {
      const existing = statsMap.get(r.item_id);
      if (existing) {
        existing.totalScore += r.overall_score;
        existing.count += 1;
      } else {
        statsMap.set(r.item_id, { totalScore: r.overall_score, count: 1 });
      }
    }
  }

  // Build result, preserving score order
  const itemMap = new Map<number, (typeof itemsData)[number]>();
  for (const item of itemsData) {
    itemMap.set(item.id as number, item);
  }

  return topItems
    .map(([itemId]) => {
      const item = itemMap.get(itemId);
      if (!item) return null;

      const cat = item.categories as unknown as {
        id: number;
        name: string;
        slug: string;
        icon: string;
        rating_dimensions: string[] | null;
      } | null;

      const stats = statsMap.get(itemId);
      const avgScore = stats ? stats.totalScore / stats.count : 0;

      return {
        id: item.id as number,
        name: item.name as string,
        description: (item.description as string | null) ?? "",
        category: {
          id: cat?.id ?? 0,
          name: cat?.name ?? "",
          slug: cat?.slug ?? "unknown",
          icon: cat?.icon ?? "circle",
          ratingDimensions: (cat?.rating_dimensions as string[] | undefined) ?? [],
        },
        imageUrl: item.image_url as string | null,
        averageScore: Math.round(avgScore * 10) / 10,
        reviewCount: stats?.count ?? 0,
      };
    })
    .filter((x): x is ItemWithStats => x !== null);
}
