"use client";

import { useState, useCallback, useRef, useTransition } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Star,
  Send,
} from "lucide-react";
import { cn, formatDate } from "@/shared/lib/utils";
import { CATEGORY_COLORS, CATEGORY_COLOR_CLASSES } from "@/shared/lib/constants";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { StarDisplay } from "@/features/review/components/star-display";
import { ReviewPhotoGrid } from "@/features/review/components/review-photo-grid";
import { toggleLike, toggleBookmark, addComment, getComments } from "@/features/review/actions/social-actions";
import type { CommentThread } from "@/features/review/actions/social-actions";
import type { ReviewWithAuthor } from "@/shared/types/common";

interface ReviewCardProps {
  review: ReviewWithAuthor;
  vibeMatchPercent?: number;
  viewerRating?: number | null;
  initialLiked?: boolean;
  initialBookmarked?: boolean;
  initialLikeCount?: number;
  initialCommentCount?: number;
}

export function ReviewCard({
  review,
  vibeMatchPercent,
  viewerRating,
  initialLiked = false,
  initialBookmarked = false,
  initialLikeCount = 0,
  initialCommentCount = 0,
}: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLiked, setIsLiked] = useState(initialLiked);
  const [isBookmarked, setIsBookmarked] = useState(initialBookmarked);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [commentCount, setCommentCount] = useState(initialCommentCount);
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<CommentThread[]>([]);
  const [commentText, setCommentText] = useState("");
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [replyingTo, setReplyingTo] = useState<{ id: number; username: string } | null>(null);
  const [isPending, startTransition] = useTransition();
  const lastTapRef = useRef(0);
  const [showHeartAnim, setShowHeartAnim] = useState(false);

  const categoryColor = CATEGORY_COLORS[review.item.categorySlug] ?? "violet";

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

  const handleDoubleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!isLiked) {
        setShowHeartAnim(true);
        setTimeout(() => setShowHeartAnim(false), 800);
        handleLike();
      }
    }
    lastTapRef.current = now;
  }, [isLiked, handleLike]);

  const handleToggleComments = useCallback(async () => {
    const willShow = !showComments;
    setShowComments(willShow);
    if (willShow && !commentsLoaded) {
      const data = await getComments(review.id);
      setComments(data);
      setCommentsLoaded(true);
    }
  }, [showComments, commentsLoaded, review.id]);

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

  const shouldTruncate = review.body.length > 200;
  const displayBody = shouldTruncate && !isExpanded
    ? review.body.slice(0, 200) + "..."
    : review.body;

  return (
    <motion.div
      className="rounded-lg border border-border bg-card text-card-foreground transition-all duration-200 hover:translate-y-[-2px] hover:shadow-lg"
      layout
    >
      {/* Header: avatar, name, vibe badge, timestamp */}
      <div className="flex items-center gap-3 p-4 pb-2">
        <Link href={`/profile/${review.author.username}`}>
          <UserAvatar
            src={review.author.avatarUrl}
            fallbackName={review.author.displayName}
            size="md"
            vibeMatchPercent={vibeMatchPercent}
          />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/profile/${review.author.username}`}
              className="truncate font-semibold text-foreground hover:underline"
            >
              {review.author.displayName}
            </Link>
            {vibeMatchPercent !== undefined && (
              <Badge variant="secondary" className="shrink-0 text-xs">
                {vibeMatchPercent}% vibe
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Link
              href={`/profile/${review.author.username}`}
              className="hover:underline"
            >
              @{review.author.username}
            </Link>
            <span>·</span>
            <span>{formatDate(review.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Category pill and item info */}
      <div className="px-4 pb-2">
        <div className="flex items-center gap-2">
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
        <div className="mt-1 flex items-center gap-2">
          <Link
            href={`/item/${review.item.id}`}
            className="font-semibold text-foreground hover:underline"
          >
            {review.item.name}
          </Link>
          <StarDisplay value={review.overallScore} size="sm" />
        </div>
        {viewerRating !== undefined && viewerRating !== null && (
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <span>You rated</span>
            <Star size={12} className="fill-star text-star" />
            <span>{viewerRating}</span>
          </div>
        )}
      </div>

      {/* Review title and body */}
      <div className="px-4 pb-2">
        <Link href={`/review/${review.id}`} className="font-semibold text-sm hover:underline">
          {review.title}
        </Link>
        {review.body && (
          <AnimatePresence initial={false}>
            <motion.div layout className="mt-1">
              <p className="text-sm text-muted-foreground whitespace-pre-line">
                {displayBody}
              </p>
              {shouldTruncate && (
                <Link
                  href={`/review/${review.id}`}
                  className="mt-0.5 inline-block text-xs font-medium text-primary hover:underline"
                >
                  Read more
                </Link>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Photos */}
      {review.photoUrls.length > 0 && (
        <div className="px-4 pb-2 relative" onClick={handleDoubleTap}>
          <ReviewPhotoGrid photoUrls={review.photoUrls} />
          <AnimatePresence>
            {showHeartAnim && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 1.5, opacity: 0 }}
                transition={{ duration: 0.4 }}
                className="absolute inset-0 flex items-center justify-center pointer-events-none"
              >
                <Heart size={64} className="text-accent fill-accent drop-shadow-lg" />
              </motion.div>
            )}
          </AnimatePresence>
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
          <button
            type="button"
            onClick={handleToggleComments}
            className={cn(
              "flex items-center gap-1 text-sm transition-colors",
              showComments ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            <MessageCircle size={18} />
            {commentCount > 0 && <span>{commentCount}</span>}
          </button>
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

      {/* Comments section */}
      <AnimatePresence>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-border"
          >
            <div className="px-4 py-3 space-y-3">
              {comments.length === 0 && !isPending && (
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
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
