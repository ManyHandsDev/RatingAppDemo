"use client";

import { useState, useCallback, useTransition } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Star,
  Send,
  ArrowLeft,
} from "lucide-react";
import { cn, formatDate } from "@/shared/lib/utils";
import { CATEGORY_COLORS, CATEGORY_COLOR_CLASSES } from "@/shared/lib/constants";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { StarDisplay } from "@/features/review/components/star-display";
import { ReviewPhotoGrid } from "@/features/review/components/review-photo-grid";
import { ReviewCard } from "@/features/review/components/review-card";
import { toggleLike, toggleBookmark, addComment, getComments } from "@/features/review/actions/social-actions";
import type { CommentThread } from "@/features/review/actions/social-actions";
import type { ReviewWithAuthor } from "@/shared/types/common";

interface ReviewDetailViewProps {
  review: ReviewWithAuthor;
  socialState: {
    liked: boolean;
    bookmarked: boolean;
    likeCount: number;
    commentCount: number;
  };
  otherReviews: ReviewWithAuthor[];
}

export function ReviewDetailView({ review, socialState, otherReviews }: ReviewDetailViewProps) {
  const [isLiked, setIsLiked] = useState(socialState.liked);
  const [isBookmarked, setIsBookmarked] = useState(socialState.bookmarked);
  const [likeCount, setLikeCount] = useState(socialState.likeCount);
  const [commentCount, setCommentCount] = useState(socialState.commentCount);
  const [comments, setComments] = useState<CommentThread[]>([]);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyingTo, setReplyingTo] = useState<{ id: number; username: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const categoryColor = CATEGORY_COLORS[review.item.categorySlug] ?? "violet";

  // Load comments on mount
  const loadComments = useCallback(async () => {
    if (commentsLoaded) return;
    const data = await getComments(review.id);
    setComments(data);
    setCommentsLoaded(true);
  }, [commentsLoaded, review.id]);

  // Auto-load comments
  useState(() => { loadComments(); });

  const handleLike = useCallback(() => {
    const wasLiked = isLiked;
    setIsLiked(!wasLiked);
    setLikeCount((prev) => wasLiked ? prev - 1 : prev + 1);
    startTransition(async () => {
      const result = await toggleLike(review.id);
      if (result.success) {
        setIsLiked(result.data.liked);
        setLikeCount(result.data.likeCount);
      } else {
        setIsLiked(wasLiked);
        setLikeCount((prev) => wasLiked ? prev + 1 : prev - 1);
      }
    });
  }, [isLiked, review.id]);

  const handleBookmark = useCallback(() => {
    const was = isBookmarked;
    setIsBookmarked(!was);
    startTransition(async () => {
      const result = await toggleBookmark(review.id);
      if (result.success) {
        setIsBookmarked(result.data.bookmarked);
      } else {
        setIsBookmarked(was);
      }
    });
  }, [isBookmarked, review.id]);

  const handleAddComment = useCallback(() => {
    if (!commentText.trim()) return;
    const text = commentText.trim();
    const parentId = replyingTo?.id;
    setCommentText("");
    setReplyingTo(null);
    setCommentCount((prev) => prev + 1);
    startTransition(async () => {
      const result = await addComment(review.id, text, parentId);
      if (result.success) {
        const data = await getComments(review.id);
        setComments(data);
      } else {
        setCommentCount((prev) => prev - 1);
      }
    });
  }, [commentText, review.id, replyingTo]);

  const handleShare = useCallback(async () => {
    const url = `${window.location.origin}/review/${review.id}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: review.title, text: `Check out this review of ${review.item.name}`, url });
      } catch { /* user cancelled */ }
    } else {
      await navigator.clipboard.writeText(url);
    }
  }, [review]);

  return (
    <div className="space-y-6">
      {/* Back button */}
      <button
        type="button"
        onClick={() => window.history.back()}
        className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft size={16} />
        Back
      </button>

      {/* Main review card */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border border-border bg-card"
      >
        {/* Author header */}
        <div className="flex items-center gap-3 p-4 pb-3">
          <Link href={`/profile/${review.author.username}`}>
            <UserAvatar
              src={review.author.avatarUrl}
              fallbackName={review.author.displayName}
              size="lg"
            />
          </Link>
          <div className="min-w-0 flex-1">
            <Link
              href={`/profile/${review.author.username}`}
              className="font-semibold text-foreground hover:underline"
            >
              {review.author.displayName}
            </Link>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Link href={`/profile/${review.author.username}`} className="hover:underline">
                @{review.author.username}
              </Link>
              <span>·</span>
              <span>{formatDate(review.createdAt)}</span>
            </div>
          </div>
        </div>

        {/* Item info */}
        <div className="px-4 pb-3">
          <div className="flex items-center gap-2 mb-1">
            <Badge
              variant="outline"
              className={cn(
                "text-xs capitalize",
                CATEGORY_COLOR_CLASSES[categoryColor]?.badge
              )}
            >
              {review.item.categorySlug.replace("-", " ")}
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            {review.item.imageUrl && (
              <img
                src={review.item.imageUrl}
                alt=""
                className="h-12 w-12 rounded-md object-cover"
              />
            )}
            <div>
              <Link
                href={`/item/${review.item.id}`}
                className="text-lg font-bold text-foreground hover:underline"
              >
                {review.item.name}
              </Link>
              <div className="mt-0.5">
                <StarDisplay value={review.overallScore} size="md" />
              </div>
            </div>
          </div>
        </div>

        {/* Photos */}
        {review.photoUrls.length > 0 && (
          <div className="px-4 pb-3">
            <ReviewPhotoGrid photoUrls={review.photoUrls} />
          </div>
        )}

        {/* Title and full body */}
        <div className="px-4 pb-3">
          <h1 className="text-lg font-bold">{review.title}</h1>
          {review.body && (
            <p className="mt-2 text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
              {review.body}
            </p>
          )}
        </div>

        {/* Tags */}
        {review.tags && review.tags.length > 0 && (
          <div className="px-4 pb-3 flex flex-wrap gap-1.5">
            {review.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
        )}

        {/* Dimension ratings */}
        {review.dimensionRatings.length > 0 && (
          <div className="px-4 pb-3">
            <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
              Dimension Ratings
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {review.dimensionRatings.map((r) => (
                <div key={r.dimension} className="flex items-center justify-between rounded-md bg-secondary/50 px-3 py-1.5">
                  <span className="text-xs capitalize text-foreground">{r.dimension}</span>
                  <div className="flex items-center gap-1">
                    <Star size={12} className="fill-star text-star" />
                    <span className="text-xs font-medium">{r.score}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action bar */}
        <div className="flex items-center justify-between px-4 py-3 border-t border-border">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleLike}
              className={cn(
                "flex items-center gap-1 text-sm transition-colors",
                isLiked ? "text-accent" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.div whileTap={{ scale: 1.3 }}>
                <Heart size={18} className={cn(isLiked && "fill-current")} />
              </motion.div>
              {likeCount > 0 && <span>{likeCount}</span>}
            </button>
            <span className={cn(
              "flex items-center gap-1 text-sm text-muted-foreground"
            )}>
              <MessageCircle size={18} />
              {commentCount > 0 && <span>{commentCount}</span>}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleBookmark}
              className={cn(
                "text-sm transition-colors",
                isBookmarked ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.div whileTap={{ scale: 1.2 }}>
                <Bookmark size={18} className={cn(isBookmarked && "fill-current")} />
              </motion.div>
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <Share2 size={18} />
            </button>
          </div>
        </div>

        {/* Comments section (always visible on detail) */}
        <div className="border-t border-border">
          <div className="px-4 py-3 space-y-3">
            <h3 className="text-sm font-medium text-foreground">Comments</h3>
            {comments.length === 0 && commentsLoaded && !isPending && (
              <p className="text-xs text-muted-foreground text-center py-2">
                No comments yet. Be the first!
              </p>
            )}
            {comments.map((comment) => (
              <div key={comment.id}>
                <div className="flex gap-2">
                  <Link href={`/profile/${comment.author.username}`} className="shrink-0">
                    <UserAvatar
                      src={comment.author.avatarUrl}
                      fallbackName={comment.author.displayName}
                      size="sm"
                    />
                  </Link>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/profile/${comment.author.username}`}
                        className="text-xs font-semibold hover:underline"
                      >
                        {comment.author.displayName}
                      </Link>
                      <span className="text-[10px] text-muted-foreground">
                        {formatDate(new Date(comment.createdAt))}
                      </span>
                    </div>
                    <p className="text-xs text-foreground mt-0.5">{comment.body}</p>
                    <button
                      type="button"
                      onClick={() => setReplyingTo({ id: comment.id, username: comment.author.username })}
                      className="text-[10px] text-muted-foreground hover:text-foreground mt-0.5"
                    >
                      Reply
                    </button>
                  </div>
                </div>
                {/* Replies */}
                {comment.replies.length > 0 && (
                  <div className="ml-8 mt-1.5 space-y-2 border-l border-border pl-3">
                    {comment.replies.map((reply) => (
                      <div key={reply.id} className="flex gap-2">
                        <Link href={`/profile/${reply.author.username}`} className="shrink-0">
                          <UserAvatar
                            src={reply.author.avatarUrl}
                            fallbackName={reply.author.displayName}
                            size="sm"
                          />
                        </Link>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <Link
                              href={`/profile/${reply.author.username}`}
                              className="text-[11px] font-semibold hover:underline"
                            >
                              {reply.author.displayName}
                            </Link>
                            <span className="text-[10px] text-muted-foreground">
                              {formatDate(new Date(reply.createdAt))}
                            </span>
                          </div>
                          <p className="text-xs text-foreground mt-0.5">{reply.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {/* Reply indicator */}
            {replyingTo && (
              <div className="flex items-center gap-1 text-xs text-primary">
                <span>Replying to @{replyingTo.username}</span>
                <button
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
              </div>
            )}
            {/* Comment input */}
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                placeholder={replyingTo ? `Reply to @${replyingTo.username}...` : "Add a comment..."}
                maxLength={280}
                className="flex-1 text-sm bg-secondary/50 rounded-full px-3 py-1.5 outline-none focus:ring-1 focus:ring-primary placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={handleAddComment}
                disabled={!commentText.trim() || isPending}
                className="text-primary disabled:text-muted-foreground transition-colors"
              >
                <Send size={16} />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Other reviews for this item */}
      {otherReviews.length > 0 && (
        <div>
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider mb-3">
            Other reviews of {review.item.name}
          </h2>
          <div className="space-y-4">
            {otherReviews.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
