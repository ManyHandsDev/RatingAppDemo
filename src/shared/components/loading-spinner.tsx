"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { cn } from "@/shared/lib/utils";

interface LoadingSkeletonProps {
  variant?: "card" | "feed" | "profile";
  className?: string;
}

function CardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-lg border border-border bg-card p-4 space-y-3",
        className
      )}
    >
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2 flex-1">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-48 w-full rounded-md" />
      <div className="flex items-center gap-2 pt-1">
        <Skeleton className="h-4 w-4 rounded-full" />
        <Skeleton className="h-3 w-16" />
      </div>
    </div>
  );
}

function FeedSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-4", className)}>
      <CardSkeleton />
      <CardSkeleton />
      <CardSkeleton />
    </div>
  );
}

function ProfileSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-6", className)}>
      {/* Header section */}
      <div className="space-y-4">
        <Skeleton className="h-32 w-full rounded-lg" />
        <div className="flex items-end gap-4 -mt-8 px-4">
          <Skeleton className="h-20 w-20 rounded-full border-4 border-background" />
          <div className="space-y-2 flex-1 pb-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="px-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
        {/* Stats */}
        <div className="flex gap-6 px-4">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-20" />
        </div>
      </div>
      {/* Grid section */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 px-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-square rounded-lg" />
        ))}
      </div>
    </div>
  );
}

export function LoadingSkeleton({
  variant = "card",
  className,
}: LoadingSkeletonProps) {
  switch (variant) {
    case "feed":
      return <FeedSkeleton className={className} />;
    case "profile":
      return <ProfileSkeleton className={className} />;
    case "card":
    default:
      return <CardSkeleton className={className} />;
  }
}
