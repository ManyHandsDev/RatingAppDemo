"use server";

/**
 * Feed Queries
 *
 * Implements the feed algorithm: queries recent reviews, joins with profiles
 * (author), items, and user_taste_similarities matview. Computes weighted
 * ranking score for each post and returns paginated results.
 *
 * Weights:
 * - Followed users: 3x boost
 * - Taste similarity: correlation-based multiplier
 * - Recency: 48h half-life exponential decay
 * - Photos: +0.1 boost for posts with images
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import { correlationToPercent, cosineSimilarityToPercent } from "@/shared/lib/utils";
import { PAGE_SIZES } from "@/shared/lib/constants";
import type { FeedItem, ReviewWithAuthor } from "@/shared/types/common";

/** Half-life for recency decay in milliseconds (48 hours) */
const RECENCY_HALF_LIFE_MS = 48 * 60 * 60 * 1000;

/** Boost multiplier for followed users */
const FOLLOW_BOOST = 3.0;

/** Bonus score for reviews with photos */
const PHOTO_BONUS = 0.1;

/** Max boost from tag similarity (Jaccard coefficient * this) */
const TAG_BOOST_WEIGHT = 0.5;

/** Weight for GloVe embedding cosine similarity boost */
const EMBEDDING_BOOST_WEIGHT = 0.6;

/** Compute Jaccard coefficient between two tag arrays */
function jaccardCoefficient(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setB = new Set(b);
  let intersection = 0;
  for (let i = 0; i < a.length; i++) {
    if (setB.has(a[i])) intersection++;
  }
  // Union = |A| + |B| - |intersection| (using deduplicated counts)
  const setA = new Set(a);
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

/**
 * Fetch the personalized feed for a user.
 *
 * Algorithm:
 * 1. Query recent reviews with author profiles and item details
 * 2. Look up taste similarity between current user and each author
 * 3. Look up which authors the current user follows
 * 4. Compute a weighted score per review:
 *    score = similarityFactor * followBoost * recencyDecay + photoBonus
 * 5. Sort by score DESC, paginate by cursor (created_at)
 */
export async function getFeedForUser(
  userId: string,
  cursor?: string,
  limit?: number
): Promise<{ items: FeedItem[]; nextCursor: string | null }> {
  const pageSize = Math.min(limit ?? PAGE_SIZES.feed, PAGE_SIZES.max);
  const supabase = await createServerClient();

  // Build the reviews query with joins to profiles, items, and categories
  let query = supabase
    .from("reviews")
    .select(
      `
      id,
      user_id,
      item_id,
      overall_score,
      title,
      body,
      photo_urls,
      created_at,
      profiles!reviews_user_id_fkey (
        id,
        username,
        display_name,
        avatar_url
      ),
      items!reviews_item_id_fkey (
        id,
        name,
        image_url,
        categories!items_category_id_fkey (
          slug
        )
      )
    `
    )
    .neq("user_id", userId)
    .order("created_at", { ascending: false })
    // Fetch more than needed to allow for scoring/reordering
    .limit(pageSize * 3);

  // Cursor-based pagination: only get reviews older than cursor
  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data: reviews, error: reviewsError } = await query;

  if (reviewsError) {
    throw new Error(`Failed to fetch feed reviews: ${reviewsError.message}`);
  }

  if (!reviews || reviews.length === 0) {
    return { items: [], nextCursor: null };
  }

  // Collect unique author IDs from the results
  const authorIds = Array.from(new Set(reviews.map((r: Record<string, unknown>) => r.user_id as string)));

  // Fetch taste similarities between current user and all authors in parallel
  // The matview stores user_a < user_b, so we need to check both orderings
  const [similaritiesResult, followsResult, viewerReviewsResult, viewerTagsResult, authorTagsResult, embeddingSimAsA, embeddingSimAsB] = await Promise.all([
    supabase
      .from("user_taste_similarities")
      .select("user_a, user_b, correlation, shared_ratings")
      .or(
        authorIds
          .map((authorId) => {
            const [a, b] = [userId, authorId].sort();
            return `and(user_a.eq.${a},user_b.eq.${b})`;
          })
          .join(",")
      ),
    supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", userId)
      .in("following_id", authorIds),
    // Fetch viewer's reviews to annotate items the viewer has also rated
    supabase
      .from("reviews")
      .select("item_id, overall_score")
      .eq("user_id", userId),
    // Fetch viewer's tag vector
    supabase
      .from("user_tag_vectors")
      .select("tags")
      .eq("user_id", userId)
      .maybeSingle(),
    // Fetch author tag vectors
    supabase
      .from("user_tag_vectors")
      .select("user_id, tags")
      .in("user_id", authorIds),
    // Fetch GloVe embedding similarities (user_a < user_b ordering)
    supabase
      .from("user_embedding_similarities")
      .select("user_a, user_b, cosine_similarity")
      .eq("user_a", userId)
      .in("user_b", authorIds),
    supabase
      .from("user_embedding_similarities")
      .select("user_a, user_b, cosine_similarity")
      .eq("user_b", userId)
      .in("user_a", authorIds),
  ]);

  // Build lookup maps
  const similarityMap = new Map<string, number>();
  if (similaritiesResult.data) {
    for (const row of similaritiesResult.data) {
      const otherUserId = row.user_a === userId ? row.user_b : row.user_a;
      similarityMap.set(otherUserId, row.correlation ?? 0);
    }
  }

  const followedSet = new Set<string>();
  if (followsResult.data) {
    for (const row of followsResult.data) {
      followedSet.add(row.following_id);
    }
  }

  const viewerRatings = new Map<number, number>();
  if (viewerReviewsResult.data) {
    for (const row of viewerReviewsResult.data) {
      viewerRatings.set(row.item_id, row.overall_score);
    }
  }

  // Build tag similarity map
  const viewerTags: string[] = (viewerTagsResult.data?.tags as string[]) ?? [];
  const tagSimilarityMap = new Map<string, number>();
  if (viewerTags.length > 0 && authorTagsResult.data) {
    for (const row of authorTagsResult.data) {
      const authorTags = (row.tags as string[]) ?? [];
      if (authorTags.length > 0) {
        tagSimilarityMap.set(row.user_id as string, jaccardCoefficient(viewerTags, authorTags));
      }
    }
  }

  // Build GloVe embedding similarity map
  const embeddingSimMap = new Map<string, number>();
  if (embeddingSimAsA.data) {
    for (const row of embeddingSimAsA.data) {
      embeddingSimMap.set(row.user_b, row.cosine_similarity ?? 0);
    }
  }
  if (embeddingSimAsB.data) {
    for (const row of embeddingSimAsB.data) {
      const existing = embeddingSimMap.get(row.user_a);
      if (existing === undefined || (row.cosine_similarity ?? 0) > existing) {
        embeddingSimMap.set(row.user_a, row.cosine_similarity ?? 0);
      }
    }
  }

  const now = Date.now();

  // Transform raw rows into scored FeedItems
  type RawReview = (typeof reviews)[number];
  const scoredItems: Array<{ feedItem: FeedItem; score: number; createdAt: string }> = [];

  for (const raw of reviews as RawReview[]) {
    // Extract joined data safely
    const profile = raw.profiles as unknown as {
      id: string;
      username: string;
      display_name: string | null;
      avatar_url: string | null;
    } | null;
    const item = raw.items as unknown as {
      id: number;
      name: string;
      image_url: string | null;
      categories: { slug: string } | null;
    } | null;

    if (!profile || !item) continue;

    const authorId = raw.user_id as string;
    const createdAt = raw.created_at as string;
    const photoUrls = (raw.photo_urls as string[] | null) ?? [];

    // Compute taste similarity factor (0.5 to 1.5 range)
    const correlation = similarityMap.get(authorId) ?? 0;
    const similarityFactor = 0.5 + ((correlation + 1) / 2); // maps -1..1 to 0.5..1.5

    // Followed user boost
    const followBoost = followedSet.has(authorId) ? FOLLOW_BOOST : 1.0;

    // Recency decay: exponential decay with 48h half-life
    const ageMs = now - new Date(createdAt).getTime();
    const recencyDecay = Math.pow(0.5, ageMs / RECENCY_HALF_LIFE_MS);

    // Photo bonus
    const photoBonus = photoUrls.length > 0 ? PHOTO_BONUS : 0;

    // Tag similarity boost (Jaccard coefficient * weight)
    const tagJaccard = tagSimilarityMap.get(authorId) ?? 0;
    const tagBoost = tagJaccard * TAG_BOOST_WEIGHT;

    // GloVe embedding similarity boost
    const embeddingSim = embeddingSimMap.get(authorId) ?? 0;
    const embeddingBoost = embeddingSim * EMBEDDING_BOOST_WEIGHT;

    // Compute final score
    const score = (similarityFactor + tagBoost + embeddingBoost) * followBoost * recencyDecay + photoBonus;

    // Use best available similarity signal for vibe match display:
    // GloVe embedding (0-1 range) if available, else Pearson correlation (-1 to 1)
    const vibeMatchPercent = embeddingSim > 0
      ? cosineSimilarityToPercent(embeddingSim)
      : correlationToPercent(correlation);

    const review: ReviewWithAuthor = {
      id: raw.id as number,
      author: {
        id: profile.id,
        username: profile.username,
        displayName: profile.display_name ?? profile.username,
        avatarUrl: profile.avatar_url,
      },
      item: {
        id: item.id,
        name: item.name,
        categorySlug: item.categories?.slug ?? "unknown",
        imageUrl: item.image_url,
      },
      overallScore: raw.overall_score as number,
      title: raw.title as string,
      body: (raw.body as string | null) ?? "",
      photoUrls,
      dimensionRatings: [], // Dimension ratings loaded on detail view, not in feed
      createdAt: new Date(createdAt),
    };

    const feedItem: FeedItem = {
      review,
      vibeMatchPercent,
    };

    // Annotate with viewer's rating if they've also rated this item
    const viewerRating = viewerRatings.get(item.id);
    if (viewerRating !== undefined) {
      (feedItem as FeedItem & { viewerRating?: number }).viewerRating = viewerRating;
    }

    scoredItems.push({ feedItem, score, createdAt });
  }

  // Sort by computed score descending
  scoredItems.sort((a, b) => b.score - a.score);

  // Take only the requested page size
  const pageItems = scoredItems.slice(0, pageSize);

  // Determine next cursor from the oldest item in the ENTIRE fetch batch
  // (not just the returned page). This ensures items from the over-fetch
  // window that scored too low are skipped past — they were considered and
  // ranked, just not selected. Using the oldest returned item would cause
  // items with newer created_at that scored poorly to be permanently lost,
  // since the next query uses lt("created_at", cursor).
  let nextCursor: string | null = null;
  if (pageItems.length === pageSize && scoredItems.length > 0) {
    const oldestFetched = scoredItems.reduce((oldest, item) =>
      item.createdAt < oldest.createdAt ? item : oldest
    );
    nextCursor = oldestFetched.createdAt;
  }

  return {
    items: pageItems.map((si) => si.feedItem),
    nextCursor,
  };
}
