/**
 * Profile Queries
 *
 * Supabase query functions for profile data. These run on the server
 * (in Server Components, Server Actions, or Route Handlers).
 *
 * This module is the Supabase → Application boundary for profile data.
 * All nullable fields are resolved to non-null values with appropriate defaults.
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import type { ProfileRow, ProfileGridItemRow } from "@/shared/types/database";
import type {
  ProfileWithStats,
  ProfileGridItem,
  GridItemContent,
  TasteProfile,
  GridStatsData,
  ReviewWithAuthor,
} from "@/shared/types/common";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";

/**
 * Transform a raw database profile row into the clean application type.
 * Applies all boundary transforms: nullable fields get defaults,
 * ISO date strings become Date objects.
 */
function toProfileWithStats(
  row: ProfileRow,
  stats: { reviews: number; followers: number; following: number }
): ProfileWithStats {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name ?? row.username,
    bio: row.bio ?? "",
    avatarUrl: row.avatar_url,
    headerUrl: row.header_url,
    themeColor: row.theme_color ?? DEFAULT_THEME_COLOR,
    reviewCount: stats.reviews,
    followerCount: stats.followers,
    followingCount: stats.following,
    createdAt: new Date(row.created_at),
  };
}

/**
 * Fetch a profile by username with computed stats (review count,
 * follower count, following count).
 *
 * Returns null if the username doesn't exist.
 */
export async function getProfileByUsername(
  username: string
): Promise<ProfileWithStats | null> {
  const supabase = await createServerClient();

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username.toLowerCase())
    .single();

  if (error || !profile) return null;

  const typedProfile = profile as ProfileRow;

  // Fetch counts in parallel for performance
  const [reviewsResult, followersResult, followingResult] = await Promise.all([
    supabase
      .from("reviews")
      .select("*", { count: "exact", head: true })
      .eq("user_id", typedProfile.id),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("following_id", typedProfile.id),
    supabase
      .from("follows")
      .select("*", { count: "exact", head: true })
      .eq("follower_id", typedProfile.id),
  ]);

  return toProfileWithStats(typedProfile, {
    reviews: reviewsResult.count ?? 0,
    followers: followersResult.count ?? 0,
    following: followingResult.count ?? 0,
  });
}

/**
 * Fetch the profile grid items for a given profile, ordered by position.
 * Transforms raw DB rows into clean ProfileGridItem objects.
 */
export async function getProfileGrid(
  profileId: string
): Promise<ProfileGridItem[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("profile_grid_items")
    .select("*")
    .eq("profile_id", profileId)
    .order("position", { ascending: true });

  if (error || !data) return [];

  return (data as ProfileGridItemRow[]).map((row) => {
    const raw = row.content as Record<string, unknown>;
    const { colSpan, rowSpan, ...contentFields } = raw;

    // Default embed/now_playing items to colSpan 2 for better layout
    const isWide = row.type === "embed" || row.type === "now_playing";
    const defaultColSpan = isWide ? 2 : 1;

    return {
      id: row.id,
      position: row.position,
      type: row.type,
      content: contentFields as unknown as GridItemContent,
      colSpan: (colSpan as 1 | 2) || defaultColSpan,
      rowSpan: (rowSpan as 1 | 2) || 1,
    };
  });
}

/**
 * Check whether currentUserId is following targetUserId.
 */
export async function getIsFollowing(
  currentUserId: string,
  targetUserId: string
): Promise<boolean> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("follows")
    .select("follower_id")
    .eq("follower_id", currentUserId)
    .eq("following_id", targetUserId)
    .maybeSingle();

  return !error && data !== null;
}

/**
 * Compute stats data used by grid stat widgets.
 * Derives taste radar from the provided tasteProfile to avoid duplicate queries.
 */
export async function getGridStatsData(
  userId: string,
  tasteProfile: TasteProfile
): Promise<GridStatsData> {
  const supabase = await createServerClient();

  const [reviewStats, categoryData, ratingBuckets] = await Promise.all([
    // 1. Average rating + review count
    supabase
      .from("reviews")
      .select("overall_score")
      .eq("user_id", userId),
    // 2. Reviews by category (via items → categories join)
    supabase
      .from("reviews")
      .select(`
        overall_score,
        items!reviews_item_id_fkey (
          categories!items_category_id_fkey (
            name,
            slug,
            icon
          )
        )
      `)
      .eq("user_id", userId),
    // 3. Rating distribution
    supabase
      .from("reviews")
      .select("overall_score")
      .eq("user_id", userId),
  ]);

  // Compute average rating
  const scores = reviewStats.data?.map((r) => r.overall_score) ?? [];
  const averageRating =
    scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
      : 0;

  // Compute rating distribution (buckets from 0.5 to 5.0)
  const bucketMap = new Map<string, number>();
  for (let s = 0.5; s <= 5.0; s += 0.5) {
    bucketMap.set(s.toFixed(1), 0);
  }
  for (const score of scores) {
    const key = score.toFixed(1);
    bucketMap.set(key, (bucketMap.get(key) ?? 0) + 1);
  }
  const ratingDistribution = Array.from(bucketMap.entries()).map(
    ([bucket, count]) => ({ bucket, count })
  );

  // Compute category stats
  const catMap = new Map<
    string,
    { slug: string; name: string; icon: string; totalScore: number; count: number }
  >();
  if (categoryData.data) {
    for (const review of categoryData.data) {
      const item = review.items as unknown as {
        categories: { name: string; slug: string; icon: string } | null;
      } | null;
      if (!item?.categories) continue;
      const { slug, name, icon } = item.categories;
      const existing = catMap.get(slug);
      if (existing) {
        existing.totalScore += review.overall_score;
        existing.count += 1;
      } else {
        catMap.set(slug, { slug, name, icon, totalScore: review.overall_score, count: 1 });
      }
    }
  }

  const totalReviews = scores.length;
  const topCategories = Array.from(catMap.values())
    .map((c) => ({
      slug: c.slug,
      name: c.name,
      icon: c.icon,
      count: c.count,
      averageScore: Math.round((c.totalScore / c.count) * 10) / 10,
    }))
    .sort((a, b) => b.count - a.count);

  const categoryBreakdown = topCategories.map((c) => ({
    slug: c.slug,
    name: c.name,
    reviewCount: c.count,
    percentage: totalReviews > 0 ? Math.round((c.count / totalReviews) * 100) : 0,
  }));

  // Derive taste radar from existing tasteProfile
  const tasteRadar = tasteProfile.categories.map((c) => ({
    category: c.name,
    score: c.averageScore,
  }));

  return {
    averageRating,
    reviewCount: totalReviews,
    topCategories,
    ratingDistribution,
    categoryBreakdown,
    tasteRadar,
  };
}

/**
 * Fetch all reviews by a user, most recent first.
 */
export async function getUserReviews(
  userId: string
): Promise<ReviewWithAuthor[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("reviews")
    .select(`
      id,
      user_id,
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
      )
    `)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error || !data) return [];

  const results: ReviewWithAuthor[] = [];
  for (const row of data) {
    const profile = row.profiles as unknown as {
      id: string;
      username: string;
      display_name: string | null;
      avatar_url: string | null;
    } | null;
    const item = row.items as unknown as {
      id: number;
      name: string;
      image_url: string | null;
      categories: { slug: string } | null;
    } | null;

    if (!profile || !item) continue;

    results.push({
      id: row.id as number,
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
      overallScore: row.overall_score as number,
      title: row.title as string,
      body: (row.body as string | null) ?? "",
      photoUrls: (row.photo_urls as string[] | null) ?? [],
      dimensionRatings: [],
      createdAt: new Date(row.created_at as string),
    });
  }
  return results;
}

/**
 * Find items that both users have reviewed, returning both reviews
 * side-by-side for comparison.
 */
export async function getSharedReviews(
  viewerUserId: string,
  profileUserId: string
): Promise<
  Array<{
    itemId: number;
    itemName: string;
    categorySlug: string;
    imageUrl: string | null;
    viewerScore: number;
    viewerTitle: string;
    profileScore: number;
    profileTitle: string;
  }>
> {
  const supabase = await createServerClient();

  // Fetch both users' reviews in parallel
  const [viewerResult, profileResult] = await Promise.all([
    supabase
      .from("reviews")
      .select(`
        item_id,
        overall_score,
        title,
        items:item_id (
          id,
          name,
          image_url,
          categories:category_id ( slug )
        )
      `)
      .eq("user_id", viewerUserId),
    supabase
      .from("reviews")
      .select("item_id, overall_score, title")
      .eq("user_id", profileUserId),
  ]);

  if (!viewerResult.data || !profileResult.data) return [];

  // Build a map of profile user's reviews by item_id
  const profileMap = new Map<number, { score: number; title: string }>();
  for (const r of profileResult.data) {
    profileMap.set(r.item_id, { score: r.overall_score, title: r.title });
  }

  // Find intersections
  const shared: Array<{
    itemId: number;
    itemName: string;
    categorySlug: string;
    imageUrl: string | null;
    viewerScore: number;
    viewerTitle: string;
    profileScore: number;
    profileTitle: string;
  }> = [];

  for (const r of viewerResult.data) {
    const profileReview = profileMap.get(r.item_id);
    if (!profileReview) continue;

    const item = r.items as unknown as {
      id: number;
      name: string;
      image_url: string | null;
      categories: { slug: string } | null;
    } | null;
    if (!item) continue;

    shared.push({
      itemId: item.id,
      itemName: item.name,
      categorySlug: item.categories?.slug ?? "unknown",
      imageUrl: item.image_url,
      viewerScore: r.overall_score,
      viewerTitle: r.title,
      profileScore: profileReview.score,
      profileTitle: profileReview.title,
    });
  }

  return shared;
}
