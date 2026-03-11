"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { InfiniteScroll } from "@/shared/components/infinite-scroll";
import { useAuthStore } from "@/shared/stores/auth-store";
import { useFeedStore } from "@/shared/stores/feed-store";
import { FeedCardWithDiscovery } from "@/features/feed/components/feed-card";
import { FeedEmpty } from "@/features/feed/components/feed-empty";
import { NowPlayingCard } from "@/features/feed/components/now-playing-card";
import { LoadingSkeleton } from "@/shared/components/loading-spinner";
import { getFeedForUser } from "@/features/feed/lib/feed-queries";
import type { FeedItem } from "@/shared/types/common";

const STAGGER_DELAY = 0.05; // 50ms stagger per card

export function FeedList() {
  const user = useAuthStore((s) => s.user);
  const { items, nextCursor, appendItems, setItems, scrollY, setScrollY } =
    useFeedStore();

  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [initialLoaded, setInitialLoaded] = useState(items.length > 0);

  // Pull-to-refresh state
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const touchStartY = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load initial feed if not already cached in store
  useEffect(() => {
    if (!user || initialLoaded) return;

    let cancelled = false;

    async function loadInitialFeed() {
      setLoading(true);
      try {
        const result = await getFeedForUser(user!.id);
        if (!cancelled) {
          setItems(result.items, result.nextCursor);
          setHasMore(result.nextCursor !== null);
          setInitialLoaded(true);
        }
      } catch (err) {
        console.error("Failed to load feed:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadInitialFeed();
    return () => {
      cancelled = true;
    };
  }, [user, initialLoaded, setItems]);

  // Restore scroll position on mount
  useEffect(() => {
    if (scrollY > 0 && items.length > 0) {
      window.scrollTo(0, scrollY);
    }
  }, []);

  // Save scroll position on unmount
  useEffect(() => {
    return () => {
      setScrollY(window.scrollY);
    };
  }, [setScrollY]);

  const handleLoadMore = useCallback(async () => {
    if (!user || !nextCursor) return;

    setLoading(true);
    try {
      const result = await getFeedForUser(user.id, nextCursor);
      appendItems(result.items, result.nextCursor);
      setHasMore(result.nextCursor !== null);
    } catch (err) {
      console.error("Failed to load more feed items:", err);
    } finally {
      setLoading(false);
    }
  }, [user, nextCursor, appendItems]);

  const handleRefresh = useCallback(async () => {
    if (!user || isRefreshing) return;

    setIsRefreshing(true);
    try {
      const result = await getFeedForUser(user.id);
      setItems(result.items, result.nextCursor);
      setHasMore(result.nextCursor !== null);
    } catch (err) {
      console.error("Failed to refresh feed:", err);
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  }, [user, isRefreshing, setItems]);

  // Pull-to-refresh touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  }, []);

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (window.scrollY > 0 || isRefreshing) return;
      const delta = e.touches[0].clientY - touchStartY.current;
      if (delta > 0) {
        setPullDistance(Math.min(delta * 0.4, 80));
      }
    },
    [isRefreshing]
  );

  const handleTouchEnd = useCallback(() => {
    if (pullDistance > 60) {
      handleRefresh();
    } else {
      setPullDistance(0);
    }
  }, [pullDistance, handleRefresh]);

  // Show loading skeleton during initial fetch
  if (!initialLoaded) {
    return <LoadingSkeleton variant="feed" />;
  }

  // Show empty state
  if (items.length === 0 && !loading) {
    return <FeedEmpty />;
  }

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh indicator */}
      {pullDistance > 0 && (
        <div
          className="flex items-center justify-center overflow-hidden transition-all"
          style={{ height: pullDistance }}
        >
          <motion.div
            animate={{ rotate: pullDistance > 60 ? 180 : 0 }}
            className="text-muted-foreground text-xs"
          >
            {pullDistance > 60 ? "Release to refresh" : "Pull to refresh"}
          </motion.div>
        </div>
      )}

      {isRefreshing && (
        <div className="flex items-center justify-center py-3">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      )}

      <NowPlayingCard />

      <InfiniteScroll
        onLoadMore={handleLoadMore}
        hasMore={hasMore}
        loading={loading}
        className="space-y-4"
      >
        {items.map((item, index) => (
          <motion.div
            key={item.review.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.4,
              delay: index < 10 ? index * STAGGER_DELAY : 0,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <FeedCardWithDiscovery items={items} index={index} />
          </motion.div>
        ))}
      </InfiniteScroll>
    </div>
  );
}
