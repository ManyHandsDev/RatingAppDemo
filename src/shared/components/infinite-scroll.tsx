"use client";

import { useEffect, useCallback, useRef } from "react";
import { useIntersection } from "@/shared/hooks/use-intersection";
import { LoadingSkeleton } from "@/shared/components/loading-spinner";

interface InfiniteScrollProps {
  onLoadMore: () => Promise<void>;
  hasMore: boolean;
  loading: boolean;
  children: React.ReactNode;
  className?: string;
}

export function InfiniteScroll({
  onLoadMore,
  hasMore,
  loading,
  children,
  className,
}: InfiniteScrollProps) {
  const { ref, isIntersecting } = useIntersection({
    rootMargin: "200px",
    threshold: 0,
  });
  const loadingRef = useRef(false);

  const handleLoadMore = useCallback(async () => {
    if (loadingRef.current || !hasMore || loading) return;
    loadingRef.current = true;
    try {
      await onLoadMore();
    } finally {
      loadingRef.current = false;
    }
  }, [onLoadMore, hasMore, loading]);

  useEffect(() => {
    if (isIntersecting && hasMore && !loading) {
      handleLoadMore();
    }
  }, [isIntersecting, hasMore, loading, handleLoadMore]);

  return (
    <div className={className}>
      {children}
      {loading && (
        <div className="pt-4">
          <LoadingSkeleton variant="card" />
        </div>
      )}
      {hasMore && (
        <div
          ref={ref as React.RefObject<HTMLDivElement>}
          className="h-px"
        />
      )}
    </div>
  );
}
