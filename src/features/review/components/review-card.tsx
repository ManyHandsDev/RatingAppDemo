"use client";

import { useState, useCallback, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Star,
} from "lucide-react";
import { cn, formatDate } from "@/shared/lib/utils";
import { CATEGORY_COLORS, CATEGORY_COLOR_CLASSES } from "@/shared/lib/constants";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { StarDisplay } from "@/features/review/components/star-display";
import { ReviewPhotoGrid } from "@/features/review/components/review-photo-grid";
import type { ReviewWithAuthor } from "@/shared/types/common";

interface ReviewCardProps {
  review: ReviewWithAuthor;
  vibeMatchPercent?: number;
  viewerRating?: number | null;
  onLike?: () => void;
  onBookmark?: () => void;
}

export function ReviewCard({
  review,
  vibeMatchPercent,
  viewerRating,
  onLike,
  onBookmark,
}: ReviewCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const lastTapRef = useRef(0);

  const categoryColor = CATEGORY_COLORS[review.item.categorySlug] ?? "violet";

  const handleLike = useCallback(() => {
    setIsLiked((prev) => !prev);
    setLikeCount((prev) => (isLiked ? prev - 1 : prev + 1));
    onLike?.();
  }, [isLiked, onLike]);

  const handleBookmark = useCallback(() => {
    setIsBookmarked((prev) => !prev);
    onBookmark?.();
  }, [onBookmark]);

  const handleDoubleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTapRef.current < 300) {
      if (!isLiked) {
        setIsLiked(true);
        setLikeCount((prev) => prev + 1);
        onLike?.();
      }
    }
    lastTapRef.current = now;
  }, [isLiked, onLike]);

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
        <h3 className="font-semibold text-sm">{review.title}</h3>
        {review.body && (
          <AnimatePresence initial={false}>
            <motion.div layout className="mt-1">
              <p className="text-sm text-muted-foreground whitespace-pre-line">
                {displayBody}
              </p>
              {shouldTruncate && (
                <button
                  type="button"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="mt-0.5 text-xs font-medium text-primary hover:underline"
                >
                  {isExpanded ? "show less" : "more"}
                </button>
              )}
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      {/* Photos */}
      {review.photoUrls.length > 0 && (
        <div className="px-4 pb-2" onClick={handleDoubleTap}>
          <ReviewPhotoGrid photoUrls={review.photoUrls} />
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
            <Heart
              size={18}
              className={cn(isLiked && "fill-current")}
            />
            {likeCount > 0 && <span>{likeCount}</span>}
          </button>
          <button
            type="button"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <MessageCircle size={18} />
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
            <Bookmark
              size={18}
              className={cn(isBookmarked && "fill-current")}
            />
          </button>
          <button
            type="button"
            className="text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <Share2 size={18} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
