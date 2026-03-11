"use server";

import { createServerClient } from "@/shared/lib/supabase/server";
import type { ActionResult } from "@/shared/types/common";

// ─── Likes ───────────────────────────────────────────

export async function toggleLike(
  reviewId: number
): Promise<ActionResult<{ liked: boolean; likeCount: number }>> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  // Check if already liked
  const { data: existing } = await supabase
    .from("likes")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("review_id", reviewId)
    .maybeSingle();

  if (existing) {
    // Unlike
    await supabase.from("likes").delete()
      .eq("user_id", user.id).eq("review_id", reviewId);
  } else {
    // Like
    await supabase.from("likes").insert({ user_id: user.id, review_id: reviewId });

    // Create notification for review author (don't notify yourself)
    const { data: review } = await supabase
      .from("reviews").select("user_id").eq("id", reviewId).single();
    if (review && review.user_id !== user.id) {
      await supabase.from("notifications").insert({
        user_id: review.user_id,
        actor_id: user.id,
        type: "like",
        review_id: reviewId,
      });
    }
  }

  // Get updated count
  const { data: updated } = await supabase
    .from("reviews").select("like_count").eq("id", reviewId).single();

  return {
    success: true,
    data: { liked: !existing, likeCount: updated?.like_count ?? 0 },
  };
}

// ─── Bookmarks ───────────────────────────────────────

export async function toggleBookmark(
  reviewId: number
): Promise<ActionResult<{ bookmarked: boolean }>> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { data: existing } = await supabase
    .from("bookmarks")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("review_id", reviewId)
    .maybeSingle();

  if (existing) {
    await supabase.from("bookmarks").delete()
      .eq("user_id", user.id).eq("review_id", reviewId);
  } else {
    await supabase.from("bookmarks").insert({ user_id: user.id, review_id: reviewId });
  }

  return { success: true, data: { bookmarked: !existing } };
}

// ─── Comments ────────────────────────────────────────

export async function addComment(
  reviewId: number,
  body: string,
  parentId?: number
): Promise<ActionResult<{ commentId: number }>> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const trimmed = body.trim();
  if (trimmed.length < 1 || trimmed.length > 280) {
    return { success: false, error: "Comment must be 1-280 characters" };
  }

  // Flatten nesting: if parent has a parent, use the grandparent (max 1 level)
  let effectiveParentId = parentId ?? null;
  if (effectiveParentId) {
    const { data: parentComment } = await supabase
      .from("comments")
      .select("parent_id")
      .eq("id", effectiveParentId)
      .single();
    if (parentComment?.parent_id) {
      effectiveParentId = parentComment.parent_id;
    }
  }

  const insertPayload: Record<string, unknown> = {
    review_id: reviewId,
    user_id: user.id,
    body: trimmed,
  };
  if (effectiveParentId) {
    insertPayload.parent_id = effectiveParentId;
  }

  const { data: comment, error } = await supabase
    .from("comments")
    .insert(insertPayload)
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };

  if (effectiveParentId) {
    // Reply → notify parent comment author
    const { data: parentComment } = await supabase
      .from("comments").select("user_id").eq("id", effectiveParentId).single();
    if (parentComment && parentComment.user_id !== user.id) {
      await supabase.from("notifications").insert({
        user_id: parentComment.user_id,
        actor_id: user.id,
        type: "reply",
        review_id: reviewId,
      });
    }
  } else {
    // Top-level comment → notify review author
    const { data: review } = await supabase
      .from("reviews").select("user_id").eq("id", reviewId).single();
    if (review && review.user_id !== user.id) {
      await supabase.from("notifications").insert({
        user_id: review.user_id,
        actor_id: user.id,
        type: "comment",
        review_id: reviewId,
      });
    }
  }

  return { success: true, data: { commentId: comment.id } };
}

export async function deleteComment(commentId: number): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  const { error } = await supabase.from("comments").delete()
    .eq("id", commentId).eq("user_id", user.id);

  if (error) return { success: false, error: error.message };
  return { success: true, data: undefined };
}

export interface CommentThread {
  id: number;
  body: string;
  createdAt: string;
  parentId: number | null;
  author: { id: string; username: string; displayName: string; avatarUrl: string | null };
  replies: CommentThread[];
}

export async function getComments(reviewId: number): Promise<CommentThread[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase
    .from("comments")
    .select("id, body, created_at, parent_id, profiles:user_id(id, username, display_name, avatar_url)")
    .eq("review_id", reviewId)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error || !data) return [];

  const allComments = data.map((c: Record<string, unknown>) => {
    const profile = c.profiles as Record<string, unknown> | null;
    return {
      id: c.id as number,
      body: c.body as string,
      createdAt: c.created_at as string,
      parentId: (c.parent_id as number) ?? null,
      author: {
        id: (profile?.id as string) ?? "",
        username: (profile?.username as string) ?? "",
        displayName: (profile?.display_name as string) ?? "",
        avatarUrl: (profile?.avatar_url as string) ?? null,
      },
      replies: [] as CommentThread[],
    };
  });

  // Build threaded structure
  const commentMap = new Map<number, CommentThread>();
  for (const comment of allComments) {
    commentMap.set(comment.id, comment);
  }

  const topLevel: CommentThread[] = [];
  for (const comment of allComments) {
    if (comment.parentId && commentMap.has(comment.parentId)) {
      commentMap.get(comment.parentId)!.replies.push(comment);
    } else {
      topLevel.push(comment);
    }
  }

  return topLevel;
}

// ─── Get social state for a review ───────────────────

export async function getReviewSocialState(
  reviewId: number
): Promise<{ liked: boolean; bookmarked: boolean; likeCount: number; commentCount: number }> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: review } = await supabase
    .from("reviews")
    .select("like_count, comment_count")
    .eq("id", reviewId)
    .single();

  let liked = false;
  let bookmarked = false;

  if (user) {
    const [likeRes, bookmarkRes] = await Promise.all([
      supabase.from("likes").select("user_id").eq("user_id", user.id).eq("review_id", reviewId).maybeSingle(),
      supabase.from("bookmarks").select("user_id").eq("user_id", user.id).eq("review_id", reviewId).maybeSingle(),
    ]);
    liked = !!likeRes.data;
    bookmarked = !!bookmarkRes.data;
  }

  return {
    liked,
    bookmarked,
    likeCount: review?.like_count ?? 0,
    commentCount: review?.comment_count ?? 0,
  };
}

// ─── Notifications ───────────────────────────────────

export async function getNotifications(): Promise<
  Array<{
    id: number;
    type: string;
    reviewId: number | null;
    read: boolean;
    createdAt: string;
    actor: { id: string; username: string; displayName: string; avatarUrl: string | null };
    reviewTitle?: string;
  }>
> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, review_id, read, created_at, profiles:actor_id(id, username, display_name, avatar_url), reviews:review_id(title)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error || !data) return [];

  return data.map((n: Record<string, unknown>) => {
    const actor = n.profiles as Record<string, unknown> | null;
    const review = n.reviews as Record<string, unknown> | null;
    return {
      id: n.id as number,
      type: n.type as string,
      reviewId: n.review_id as number | null,
      read: n.read as boolean,
      createdAt: n.created_at as string,
      actor: {
        id: (actor?.id as string) ?? "",
        username: (actor?.username as string) ?? "",
        displayName: (actor?.display_name as string) ?? "",
        avatarUrl: (actor?.avatar_url as string) ?? null,
      },
      reviewTitle: (review?.title as string) ?? undefined,
    };
  });
}

export async function markNotificationsRead(): Promise<ActionResult> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Not authenticated" };

  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", user.id)
    .eq("read", false);

  return { success: true, data: undefined };
}

export async function getUnreadNotificationCount(): Promise<number> {
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 0;

  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("read", false);

  return count ?? 0;
}
