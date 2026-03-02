"use server";

/**
 * Profile Server Actions
 *
 * Mutation endpoints for profile management: updating profile fields,
 * managing the profile grid, and follow/unfollow operations.
 *
 * All actions authenticate via Supabase session cookies, validate input,
 * and return ActionResult with clear error messages.
 */

import { createServerClient } from "@/shared/lib/supabase/server";
import type { ProfileRow, GridItemType, JsonValue } from "@/shared/types/database";
import type { ActionResult } from "@/shared/types/common";
import { MAX_BIO_LENGTH, MAX_GRID_ITEMS } from "@/shared/types/common";

const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

/**
 * Update the current user's profile fields.
 *
 * Validates:
 * - bio length <= 300 characters
 * - themeColor is a valid hex color (#RRGGBB)
 *
 * Only provided fields are updated; omitted fields remain unchanged.
 */
export async function updateProfile(data: {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  headerUrl?: string;
  themeColor?: string;
}): Promise<ActionResult<ProfileRow>> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Not authenticated" };
  }

  // Validate bio length
  if (data.bio !== undefined && data.bio.length > MAX_BIO_LENGTH) {
    return {
      success: false,
      error: `Bio must be ${MAX_BIO_LENGTH} characters or less`,
    };
  }

  // Validate theme color format
  if (data.themeColor !== undefined && !HEX_COLOR_PATTERN.test(data.themeColor)) {
    return {
      success: false,
      error: "Theme color must be a valid hex color (e.g. #6366F1)",
    };
  }

  // Build update object with snake_case column names
  const update: Record<string, unknown> = {};
  if (data.displayName !== undefined) update.display_name = data.displayName;
  if (data.bio !== undefined) update.bio = data.bio;
  if (data.avatarUrl !== undefined) update.avatar_url = data.avatarUrl;
  if (data.headerUrl !== undefined) update.header_url = data.headerUrl;
  if (data.themeColor !== undefined) update.theme_color = data.themeColor;

  if (Object.keys(update).length === 0) {
    return { success: false, error: "No fields to update" };
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update(update)
    .eq("id", user.id)
    .select()
    .single();

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: updated as ProfileRow };
}

/**
 * Replace the current user's profile grid items.
 *
 * Deletes all existing grid items for the user, then inserts the new set.
 * Validates that all positions are in range [0, MAX_GRID_ITEMS - 1].
 */
export async function updateProfileGrid(
  items: Array<{ position: number; type: GridItemType; content: JsonValue }>
): Promise<ActionResult> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Not authenticated" };
  }

  // Validate positions
  for (const item of items) {
    if (
      !Number.isInteger(item.position) ||
      item.position < 0 ||
      item.position >= MAX_GRID_ITEMS
    ) {
      return {
        success: false,
        error: `Position must be an integer between 0 and ${MAX_GRID_ITEMS - 1}`,
      };
    }
  }

  // Check for duplicate positions
  const positions = new Set(items.map((i) => i.position));
  if (positions.size !== items.length) {
    return { success: false, error: "Duplicate positions are not allowed" };
  }

  // Atomically replace all grid items via RPC
  const { error } = await supabase.rpc('upsert_profile_grid', {
    p_profile_id: user.id,
    p_items: items.map(item => ({ position: item.position, type: item.type, content: item.content }))
  });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: undefined };
}

/**
 * Follow a user. Inserts a row into the follows table.
 * Prevents self-follows and handles duplicate follow attempts.
 */
export async function followUser(
  targetUserId: string
): Promise<ActionResult> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Not authenticated" };
  }

  if (user.id === targetUserId) {
    return { success: false, error: "Cannot follow yourself" };
  }

  const { error } = await supabase
    .from("follows")
    .insert({ follower_id: user.id, following_id: targetUserId });

  if (error) {
    // PostgreSQL unique violation = already following
    if (error.code === "23505") {
      return { success: false, error: "Already following this user" };
    }
    return { success: false, error: error.message };
  }

  return { success: true, data: undefined };
}

/**
 * Unfollow a user. Deletes the follow row from the follows table.
 */
export async function unfollowUser(
  targetUserId: string
): Promise<ActionResult> {
  const supabase = await createServerClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Not authenticated" };
  }

  const { error } = await supabase
    .from("follows")
    .delete()
    .eq("follower_id", user.id)
    .eq("following_id", targetUserId);

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: undefined };
}
