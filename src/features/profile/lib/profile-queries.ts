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

  return (data as ProfileGridItemRow[]).map((row) => ({
    id: row.id,
    position: row.position,
    type: row.type,
    content: row.content as unknown as GridItemContent,
  }));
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
