"use server";

import { createServerClient } from "@/shared/lib/supabase/server";
import type { ActionResult, SearchResult } from "@/shared/types/common";
import {
  RATING_MIN,
  RATING_MAX,
  RATING_STEP,
  MAX_REVIEW_TITLE_LENGTH,
  MAX_REVIEW_BODY_LENGTH,
  MAX_REVIEW_PHOTOS,
} from "@/shared/types/common";
import { searchItems } from "@/features/search/lib/search-queries";

function isValidScore(score: number): boolean {
  return (
    score >= RATING_MIN &&
    score <= RATING_MAX &&
    ((score * 10) % (RATING_STEP * 10)) === 0
  );
}

export async function createReview(data: {
  itemId: number | null;
  overallScore: number;
  title: string;
  body?: string;
  photoUrls?: string[];
  dimensionRatings: Array<{ dimension: string; score: number }>;
  tags?: string[];
  newItemName?: string;
  newItemCategorySlug?: string;
  newItemExternalId?: string;
  newItemMetadata?: Record<string, unknown>;
  newItemImageUrl?: string;
}): Promise<ActionResult<{ reviewId: number; itemId: number }>> {
  try {
    const supabase = await createServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be logged in to create a review." };
    }

    // Validate overallScore
    if (!isValidScore(data.overallScore)) {
      return {
        success: false,
        error: `Overall score must be between ${RATING_MIN} and ${RATING_MAX} in increments of ${RATING_STEP}.`,
      };
    }

    // Validate title
    const title = data.title.trim();
    if (title.length < 1 || title.length > MAX_REVIEW_TITLE_LENGTH) {
      return {
        success: false,
        error: `Title must be between 1 and ${MAX_REVIEW_TITLE_LENGTH} characters.`,
      };
    }

    // Validate body
    const body = data.body?.trim() ?? null;
    if (body && body.length > MAX_REVIEW_BODY_LENGTH) {
      return {
        success: false,
        error: `Body must be at most ${MAX_REVIEW_BODY_LENGTH} characters.`,
      };
    }

    // Validate photoUrls
    const photoUrls = data.photoUrls ?? [];
    if (photoUrls.length > MAX_REVIEW_PHOTOS) {
      return {
        success: false,
        error: `You can attach at most ${MAX_REVIEW_PHOTOS} photos.`,
      };
    }

    // Validate dimension ratings
    for (const rating of data.dimensionRatings) {
      if (!rating.dimension.trim()) {
        return { success: false, error: "Dimension name cannot be empty." };
      }
      if (!isValidScore(rating.score)) {
        return {
          success: false,
          error: `Dimension score for "${rating.dimension}" must be between ${RATING_MIN} and ${RATING_MAX} in increments of ${RATING_STEP}.`,
        };
      }
    }

    // If itemId is null, the user is creating a new item
    let itemId = data.itemId;
    if (itemId === null || itemId === undefined) {
      if (!data.newItemName?.trim() || !data.newItemCategorySlug?.trim()) {
        return { success: false, error: "Item name and category are required to create a new item." };
      }

      // Look up category by slug
      const { data: category, error: catError } = await supabase
        .from("categories")
        .select("id")
        .eq("slug", data.newItemCategorySlug)
        .single();

      if (catError || !category) {
        return { success: false, error: "Invalid category selected." };
      }

      // Create the new item
      const insertPayload: Record<string, unknown> = {
        name: data.newItemName.trim(),
        category_id: category.id,
      };
      if (data.newItemExternalId) {
        insertPayload.external_id = data.newItemExternalId;
      }
      if (data.newItemMetadata) {
        insertPayload.metadata = data.newItemMetadata;
      }
      if (data.newItemImageUrl) {
        insertPayload.image_url = data.newItemImageUrl;
      }

      const { data: newItem, error: itemError } = await supabase
        .from("items")
        .insert(insertPayload)
        .select("id")
        .single();

      if (itemError) {
        return { success: false, error: `Failed to create item: ${itemError.message}` };
      }

      itemId = newItem.id;
    }

    // Insert review
    const { data: review, error: reviewError } = await supabase
      .from("reviews")
      .insert({
        user_id: user.id,
        item_id: itemId,
        overall_score: data.overallScore,
        title,
        body,
        photo_urls: photoUrls,
      })
      .select("id")
      .single();

    if (reviewError) {
      if (reviewError.code === "23505") {
        return {
          success: false,
          error: "You have already reviewed this item.",
        };
      }
      return { success: false, error: reviewError.message };
    }

    // Insert dimension ratings
    if (data.dimensionRatings.length > 0) {
      const ratingsToInsert = data.dimensionRatings.map((r) => ({
        review_id: review.id,
        dimension: r.dimension.trim(),
        score: r.score,
      }));

      const { error: ratingsError } = await supabase
        .from("review_ratings")
        .insert(ratingsToInsert);

      if (ratingsError) {
        // Clean up the review if ratings insertion fails
        await supabase.from("reviews").delete().eq("id", review.id);
        return { success: false, error: ratingsError.message };
      }
    }

    // Insert tags (non-fatal — review still succeeds if tags fail)
    if (data.tags && data.tags.length > 0) {
      const tagsToInsert = data.tags
        .map((t) => t.trim().toLowerCase())
        .filter((t) => t.length >= 1 && t.length <= 50)
        .slice(0, 8)
        .map((tag) => ({ review_id: review.id, tag }));

      if (tagsToInsert.length > 0) {
        try {
          await supabase.from("review_tags").insert(tagsToInsert);
        } catch {
          // Non-fatal: review still succeeds
        }
      }
    }

    return { success: true, data: { reviewId: review.id, itemId: itemId! } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

export async function updateReview(
  reviewId: number,
  data: {
    overallScore?: number;
    title?: string;
    body?: string;
    photoUrls?: string[];
    dimensionRatings?: Array<{ dimension: string; score: number }>;
    tags?: string[];
  }
): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be logged in to update a review." };
    }

    // Verify ownership
    const { data: existing, error: fetchError } = await supabase
      .from("reviews")
      .select("user_id")
      .eq("id", reviewId)
      .single();

    if (fetchError || !existing) {
      return { success: false, error: "Review not found." };
    }

    if (existing.user_id !== user.id) {
      return { success: false, error: "You can only edit your own reviews." };
    }

    // Build update object
    const updates: Record<string, unknown> = {};

    if (data.overallScore !== undefined) {
      if (!isValidScore(data.overallScore)) {
        return {
          success: false,
          error: `Overall score must be between ${RATING_MIN} and ${RATING_MAX} in increments of ${RATING_STEP}.`,
        };
      }
      updates.overall_score = data.overallScore;
    }

    if (data.title !== undefined) {
      const title = data.title.trim();
      if (title.length < 1 || title.length > MAX_REVIEW_TITLE_LENGTH) {
        return {
          success: false,
          error: `Title must be between 1 and ${MAX_REVIEW_TITLE_LENGTH} characters.`,
        };
      }
      updates.title = title;
    }

    if (data.body !== undefined) {
      const body = data.body.trim();
      if (body.length > MAX_REVIEW_BODY_LENGTH) {
        return {
          success: false,
          error: `Body must be at most ${MAX_REVIEW_BODY_LENGTH} characters.`,
        };
      }
      updates.body = body || null;
    }

    if (data.photoUrls !== undefined) {
      if (data.photoUrls.length > MAX_REVIEW_PHOTOS) {
        return {
          success: false,
          error: `You can attach at most ${MAX_REVIEW_PHOTOS} photos.`,
        };
      }
      updates.photo_urls = data.photoUrls;
    }

    // Update review fields if any changed
    if (Object.keys(updates).length > 0) {
      const { error: updateError } = await supabase
        .from("reviews")
        .update(updates)
        .eq("id", reviewId);

      if (updateError) {
        return { success: false, error: updateError.message };
      }
    }

    // Replace dimension ratings if provided
    if (data.dimensionRatings !== undefined) {
      // Validate all ratings first
      for (const rating of data.dimensionRatings) {
        if (!rating.dimension.trim()) {
          return { success: false, error: "Dimension name cannot be empty." };
        }
        if (!isValidScore(rating.score)) {
          return {
            success: false,
            error: `Dimension score for "${rating.dimension}" must be between ${RATING_MIN} and ${RATING_MAX} in increments of ${RATING_STEP}.`,
          };
        }
      }

      // Atomically upsert all dimension ratings via RPC
      const { error: ratingsError } = await supabase.rpc('upsert_review_ratings', {
        p_review_id: reviewId,
        p_ratings: data.dimensionRatings.map(r => ({ dimension: r.dimension.trim(), score: r.score }))
      });

      if (ratingsError) {
        return { success: false, error: ratingsError.message };
      }
    }

    // Replace tags if provided (delete + re-insert)
    if (data.tags !== undefined) {
      await supabase.from("review_tags").delete().eq("review_id", reviewId);
      if (data.tags.length > 0) {
        const tagsToInsert = data.tags
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length >= 1 && t.length <= 50)
          .slice(0, 8)
          .map((tag) => ({ review_id: reviewId, tag }));

        if (tagsToInsert.length > 0) {
          try {
            await supabase.from("review_tags").insert(tagsToInsert);
          } catch {
            // Non-fatal
          }
        }
      }
    }

    return { success: true, data: undefined };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

export async function deleteReview(
  reviewId: number
): Promise<ActionResult> {
  try {
    const supabase = await createServerClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { success: false, error: "You must be logged in to delete a review." };
    }

    // Verify ownership
    const { data: existing, error: fetchError } = await supabase
      .from("reviews")
      .select("user_id")
      .eq("id", reviewId)
      .single();

    if (fetchError || !existing) {
      return { success: false, error: "Review not found." };
    }

    if (existing.user_id !== user.id) {
      return { success: false, error: "You can only delete your own reviews." };
    }

    // Delete review (review_ratings cascade-deleted via FK)
    const { error: deleteError } = await supabase
      .from("reviews")
      .delete()
      .eq("id", reviewId);

    if (deleteError) {
      return { success: false, error: deleteError.message };
    }

    return { success: true, data: undefined };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}

export async function searchItemsAction(
  query: string,
  category?: string
): Promise<SearchResult[]> {
  if (!query.trim() || query.trim().length < 2) return [];
  try {
    return await searchItems(query, { category, limit: 10 });
  } catch {
    return [];
  }
}
