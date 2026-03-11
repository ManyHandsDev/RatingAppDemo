import { createServerClient } from "@/shared/lib/supabase/server";
import type { ReviewWithAuthor } from "@/shared/types/common";
import { DEFAULT_PAGE_SIZE } from "@/shared/types/common";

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
  review_tags?: Array<{ tag: string }>;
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
    tags: row.review_tags?.map((t) => t.tag),
    createdAt: new Date(row.created_at),
  };
}

const REVIEW_SELECT = `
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
  ),
  review_tags (
    tag
  )
` as const;

export async function getReviewsByUser(
  userId: string,
  cursor?: string,
  limit: number = DEFAULT_PAGE_SIZE
): Promise<{ reviews: ReviewWithAuthor[]; nextCursor: string | null }> {
  const supabase = await createServerClient();

  // Fetch one extra to determine if there's a next page
  let query = supabase
    .from("reviews")
    .select(REVIEW_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit + 1);

  if (cursor) {
    query = query.lt("created_at", cursor);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch reviews for user: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return { reviews: [], nextCursor: null };
  }

  const hasMore = data.length > limit;
  const rows = hasMore ? data.slice(0, limit) : data;

  const reviews = (rows as unknown as ReviewWithAuthorRow[]).map(toReviewWithAuthor);

  const nextCursor = hasMore
    ? rows[rows.length - 1].created_at
    : null;

  return { reviews, nextCursor };
}

export async function getReviewById(
  reviewId: number
): Promise<ReviewWithAuthor | null> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_SELECT)
    .eq("id", reviewId)
    .single();

  if (error) {
    if (error.code === "PGRST116") {
      return null; // Not found
    }
    throw new Error(`Failed to fetch review: ${error.message}`);
  }

  if (!data) {
    return null;
  }

  return toReviewWithAuthor(data as unknown as ReviewWithAuthorRow);
}

export async function getOtherReviewsForItem(
  itemId: number,
  excludeReviewId: number,
  limit = 5
): Promise<ReviewWithAuthor[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("reviews")
    .select(REVIEW_SELECT)
    .eq("item_id", itemId)
    .neq("id", excludeReviewId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return (data as unknown as ReviewWithAuthorRow[]).map(toReviewWithAuthor);
}
