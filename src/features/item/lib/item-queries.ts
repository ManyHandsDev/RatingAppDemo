import { createServerClient } from "@/shared/lib/supabase/server";
import type { ReviewWithAuthor, ItemWithStats } from "@/shared/types/common";
import { DEFAULT_PAGE_SIZE } from "@/shared/types/common";

interface ItemDbRow {
  id: number;
  name: string;
  description: string | null;
  image_url: string | null;
  categories: {
    id: number;
    name: string;
    slug: string;
    icon: string;
    rating_dimensions: string[] | null;
  };
}

interface ReviewWithAuthorRow {
  id: number;
  overall_score: number;
  title: string;
  body: string | null;
  photo_urls: string[] | null;
  created_at: string;
  profiles: {
    id: string;
    username: string;
    display_name: string | null;
    avatar_url: string | null;
  };
  items: {
    id: number;
    name: string;
    image_url: string | null;
    categories: {
      slug: string;
    };
  };
  review_ratings: Array<{
    dimension: string;
    score: number;
  }>;
}

function toReviewWithAuthor(row: ReviewWithAuthorRow): ReviewWithAuthor {
  return {
    id: row.id,
    author: {
      id: row.profiles.id,
      username: row.profiles.username,
      displayName: row.profiles.display_name ?? row.profiles.username,
      avatarUrl: row.profiles.avatar_url,
    },
    item: {
      id: row.items.id,
      name: row.items.name,
      categorySlug: row.items.categories.slug,
      imageUrl: row.items.image_url,
    },
    overallScore: row.overall_score,
    title: row.title,
    body: row.body ?? "",
    photoUrls: row.photo_urls ?? [],
    dimensionRatings: row.review_ratings.map((r) => ({
      dimension: r.dimension,
      score: r.score,
    })),
    createdAt: new Date(row.created_at),
  };
}

export async function getItemById(id: number): Promise<ItemWithStats | null> {
  const supabase = await createServerClient();

  // Fetch item with category
  const { data: item, error: itemError } = await supabase
    .from("items")
    .select(
      `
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
    `
    )
    .eq("id", id)
    .single();

  if (itemError) {
    if (itemError.code === "PGRST116") {
      return null;
    }
    throw new Error(`Failed to fetch item: ${itemError.message}`);
  }

  if (!item) {
    return null;
  }

  const typedItem = item as unknown as ItemDbRow;

  // Compute aggregate stats from reviews
  const { data: reviewStats, error: statsError } = await supabase
    .from("reviews")
    .select("overall_score")
    .eq("item_id", id);

  if (statsError) {
    throw new Error(`Failed to fetch review stats: ${statsError.message}`);
  }

  const scores = reviewStats ?? [];
  const reviewCount = scores.length;
  const averageScore =
    reviewCount > 0
      ? Math.round(
          (scores.reduce((sum, r) => sum + r.overall_score, 0) / reviewCount) *
            10
        ) / 10
      : 0;

  return {
    id: typedItem.id,
    name: typedItem.name,
    description: typedItem.description ?? "",
    category: {
      id: typedItem.categories.id,
      name: typedItem.categories.name,
      slug: typedItem.categories.slug,
      icon: typedItem.categories.icon,
      ratingDimensions: typedItem.categories.rating_dimensions ?? [],
    },
    imageUrl: typedItem.image_url,
    averageScore,
    reviewCount,
  };
}

export async function getItemReviews(
  itemId: number,
  cursor?: string,
  limit: number = DEFAULT_PAGE_SIZE
): Promise<{ reviews: ReviewWithAuthor[]; nextCursor: string | null }> {
  const supabase = await createServerClient();

  const selectQuery = `
    id,
    overall_score,
    title,
    body,
    photo_urls,
    created_at,
    profiles:user_id (
      id,
      username,
      display_name,
      avatar_url
    ),
    items:item_id (
      id,
      name,
      image_url,
      categories:category_id (
        slug
      )
    ),
    review_ratings (
      dimension,
      score
    )
  `;

  let query = supabase
    .from("reviews")
    .select(selectQuery)
    .eq("item_id", itemId)
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch item reviews: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return { reviews: [], nextCursor: null };
  }

  const hasMore = data.length > limit;
  const rows = hasMore ? data.slice(0, limit) : data;

  const reviews = (rows as unknown as ReviewWithAuthorRow[]).map(
    toReviewWithAuthor
  );

  const nextCursor = hasMore ? rows[rows.length - 1].created_at : null;

  return { reviews, nextCursor };
}

export async function getRatingDistribution(
  itemId: number
): Promise<Array<{ dimension: string; average: number; count: number }>> {
  const supabase = await createServerClient();

  // Get all review IDs for this item
  const { data: reviews, error: reviewsError } = await supabase
    .from("reviews")
    .select("id")
    .eq("item_id", itemId);

  if (reviewsError) {
    throw new Error(
      `Failed to fetch reviews for distribution: ${reviewsError.message}`
    );
  }

  if (!reviews || reviews.length === 0) {
    return [];
  }

  const reviewIds = reviews.map((r) => r.id);

  // Fetch all ratings for these reviews
  const { data: ratings, error: ratingsError } = await supabase
    .from("review_ratings")
    .select("dimension, score")
    .in("review_id", reviewIds);

  if (ratingsError) {
    throw new Error(
      `Failed to fetch rating distribution: ${ratingsError.message}`
    );
  }

  if (!ratings || ratings.length === 0) {
    return [];
  }

  // Aggregate by dimension
  const dimensionMap = new Map<
    string,
    { totalScore: number; count: number }
  >();

  for (const rating of ratings) {
    const existing = dimensionMap.get(rating.dimension);
    if (existing) {
      existing.totalScore += rating.score;
      existing.count += 1;
    } else {
      dimensionMap.set(rating.dimension, {
        totalScore: rating.score,
        count: 1,
      });
    }
  }

  return Array.from(dimensionMap.entries()).map(([dimension, stats]) => ({
    dimension,
    average: Math.round((stats.totalScore / stats.count) * 10) / 10,
    count: stats.count,
  }));
}
