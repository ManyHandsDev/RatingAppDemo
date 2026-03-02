"use client";

import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, Clock, ArrowUp, ArrowDown } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Skeleton } from "@/shared/ui/skeleton";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { InfiniteScroll } from "@/shared/components/infinite-scroll";
import { cn, formatDate } from "@/shared/lib/utils";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import type { ReviewWithAuthor } from "@/shared/types/common";
import Link from "next/link";

type SortMode = "recent" | "highest" | "lowest";

interface ItemReviewListProps {
  itemId: number;
}

function ReviewCard({ review }: { review: ReviewWithAuthor }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-lg border border-border bg-card p-4"
    >
      {/* Author row */}
      <Link
        href={`/profile/${review.author.username}`}
        className="flex items-center gap-3 mb-3"
      >
        <UserAvatar
          src={review.author.avatarUrl}
          fallbackName={review.author.displayName}
          size="sm"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-foreground truncate">
            {review.author.displayName}
          </p>
          <p className="text-xs text-muted-foreground">
            @{review.author.username}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Star className="h-4 w-4 text-star fill-star" />
          <span className="text-sm font-semibold text-foreground">
            {review.overallScore.toFixed(1)}
          </span>
        </div>
      </Link>

      {/* Title */}
      <h3 className="text-sm font-semibold text-foreground mb-1">
        {review.title}
      </h3>

      {/* Body */}
      {review.body && (
        <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
          {review.body}
        </p>
      )}

      {/* Photos */}
      {review.photoUrls.length > 0 && (
        <div className="flex gap-2 mt-3 overflow-x-auto">
          {review.photoUrls.map((url, i) => (
            <div
              key={i}
              className="h-20 w-20 flex-shrink-0 rounded-md overflow-hidden bg-muted"
            >
              <img
                src={url}
                alt={`Photo ${i + 1}`}
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      {/* Dimension ratings */}
      {review.dimensionRatings.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-3">
          {review.dimensionRatings.map((rating) => (
            <Badge key={rating.dimension} variant="secondary" className="text-xs">
              {rating.dimension}: {rating.score.toFixed(1)}
            </Badge>
          ))}
        </div>
      )}

      {/* Footer */}
      <p className="text-xs text-muted-foreground mt-3">
        {formatDate(review.createdAt)}
      </p>
    </motion.div>
  );
}

function ReviewListSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="rounded-lg border border-border bg-card p-4 space-y-3">
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="space-y-1 flex-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-4 w-10" />
          </div>
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-20" />
        </div>
      ))}
    </div>
  );
}

export function ItemReviewList({ itemId }: ItemReviewListProps) {
  const [reviews, setReviews] = useState<ReviewWithAuthor[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("recent");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [initialLoaded, setInitialLoaded] = useState(false);

  // Fetch reviews
  const fetchReviews = useCallback(
    async (cursor?: string) => {
      const supabase = createBrowserClient();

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
        .limit(11);

      if (cursor) {
        query = query.lt("created_at", cursor);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Failed to fetch reviews:", error.message);
        return { reviews: [], cursor: null };
      }

      if (!data || data.length === 0) {
        return { reviews: [], cursor: null };
      }

      const hasMore = data.length > 10;
      const rows = hasMore ? data.slice(0, 10) : data;
      const newCursor = hasMore ? rows[rows.length - 1].created_at : null;

      const mapped: ReviewWithAuthor[] = rows.map((row: Record<string, unknown>) => {
        const profile = row.profiles as {
          id: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
        };
        const item = row.items as {
          id: number;
          name: string;
          image_url: string | null;
          categories: { slug: string };
        };
        const ratings = (row.review_ratings ?? []) as Array<{
          dimension: string;
          score: number;
        }>;

        return {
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
            categorySlug: item.categories.slug,
            imageUrl: item.image_url,
          },
          overallScore: row.overall_score as number,
          title: row.title as string,
          body: (row.body as string | null) ?? "",
          photoUrls: (row.photo_urls as string[] | null) ?? [],
          dimensionRatings: ratings.map((r) => ({
            dimension: r.dimension,
            score: r.score,
          })),
          createdAt: new Date(row.created_at as string),
        };
      });

      return { reviews: mapped, cursor: newCursor };
    },
    [itemId]
  );

  // Initial load
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    fetchReviews().then(({ reviews: newReviews, cursor }) => {
      if (!cancelled) {
        setReviews(newReviews);
        setNextCursor(cursor);
        setLoading(false);
        setInitialLoaded(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [fetchReviews]);

  // Load more handler for infinite scroll
  const handleLoadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);

    const { reviews: newReviews, cursor } = await fetchReviews(nextCursor);
    setReviews((prev) => [...prev, ...newReviews]);
    setNextCursor(cursor);
    setLoadingMore(false);
  }, [nextCursor, loadingMore, fetchReviews]);

  // Sort reviews client-side
  const sortedReviews = [...reviews].sort((a, b) => {
    switch (sortMode) {
      case "highest":
        return b.overallScore - a.overallScore;
      case "lowest":
        return a.overallScore - b.overallScore;
      case "recent":
      default:
        return b.createdAt.getTime() - a.createdAt.getTime();
    }
  });

  if (loading && !initialLoaded) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64" />
        <ReviewListSkeleton />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sort tabs */}
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold text-foreground">
          Reviews ({reviews.length})
        </h2>
        <Tabs
          value={sortMode}
          onValueChange={(v) => setSortMode(v as SortMode)}
        >
          <TabsList>
            <TabsTrigger value="recent" className="gap-1">
              <Clock className="h-3 w-3" />
              Recent
            </TabsTrigger>
            <TabsTrigger value="highest" className="gap-1">
              <ArrowUp className="h-3 w-3" />
              Highest
            </TabsTrigger>
            <TabsTrigger value="lowest" className="gap-1">
              <ArrowDown className="h-3 w-3" />
              Lowest
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Review list */}
      {sortedReviews.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm text-muted-foreground">
            No reviews yet. Be the first to rate this item!
          </p>
        </div>
      ) : (
        <InfiniteScroll
          onLoadMore={handleLoadMore}
          hasMore={nextCursor !== null}
          loading={loadingMore}
        >
          <AnimatePresence mode="popLayout">
            <div className="space-y-3">
              {sortedReviews.map((review) => (
                <ReviewCard key={review.id} review={review} />
              ))}
            </div>
          </AnimatePresence>
        </InfiniteScroll>
      )}
    </div>
  );
}
