"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { TrendingUp, Users } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { ReviewCard } from "@/features/review/components/review-card";
import type { FeedItem } from "@/shared/types/common";

interface FeedCardProps {
  item: FeedItem;
  index: number;
}

interface DiscoveryCardProps {
  type: "user-suggestion" | "trending";
  username?: string;
  matchPercent?: number;
  trendingCategory?: string;
}

function DiscoveryCard({
  type,
  username,
  matchPercent,
  trendingCategory,
}: DiscoveryCardProps) {
  if (type === "user-suggestion" && username && matchPercent !== undefined) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <Link href={`/profile/${username}`}>
          <div className="rounded-lg border-2 border-dashed border-primary/30 bg-primary/5 p-4 transition-colors hover:bg-primary/10">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-primary/10 p-2">
                <Users size={20} className="text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  You might vibe with{" "}
                  <span className="text-primary">@{username}</span>
                </p>
                <Badge variant="secondary" className="mt-1">
                  {matchPercent}% match
                </Badge>
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  if (type === "trending" && trendingCategory) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <Link href={`/discover?category=${trendingCategory}`}>
          <div className="rounded-lg border-2 border-dashed border-accent/30 bg-accent/5 p-4 transition-colors hover:bg-accent/10">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-accent/10 p-2">
                <TrendingUp size={20} className="text-accent" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  Trending in{" "}
                  <span className="capitalize text-accent">
                    {trendingCategory.replace("-", " ")}
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  See what people are rating
                </p>
              </div>
            </div>
          </div>
        </Link>
      </motion.div>
    );
  }

  return null;
}

/**
 * Determines whether to show a discovery card at a given feed position.
 * Discovery cards appear every 8-10 posts, alternating between
 * user suggestions and trending categories.
 */
function getDiscoveryCard(
  index: number,
  feedItems: FeedItem[]
): DiscoveryCardProps | null {
  // Show discovery cards at positions 8, 18, 28, etc.
  const interval = 10;
  const offset = 8;
  if (index < offset) return null;
  if ((index - offset) % interval !== 0) return null;

  const cardNumber = Math.floor((index - offset) / interval);

  if (cardNumber % 2 === 0) {
    // User suggestion card — use info from the nearest feed item's author
    const nearbyItem = feedItems[index] ?? feedItems[index - 1];
    if (nearbyItem) {
      return {
        type: "user-suggestion",
        username: nearbyItem.review.author.username,
        matchPercent: nearbyItem.vibeMatchPercent,
      };
    }
  }

  // Trending card
  const categories = ["music", "movies", "restaurants", "books"];
  const catIndex = Math.floor(cardNumber / 2) % categories.length;
  return {
    type: "trending",
    trendingCategory: categories[catIndex],
  };
}

export function FeedCard({ item, index }: FeedCardProps) {
  return (
    <ReviewCard
      review={item.review}
      vibeMatchPercent={item.vibeMatchPercent}
      viewerRating={
        (item as FeedItem & { viewerRating?: number }).viewerRating ?? null
      }
    />
  );
}

interface FeedCardWithDiscoveryProps {
  items: FeedItem[];
  index: number;
}

export function FeedCardWithDiscovery({
  items,
  index,
}: FeedCardWithDiscoveryProps) {
  const item = items[index];
  const discoveryCard = getDiscoveryCard(index, items);

  return (
    <>
      {discoveryCard && (
        <div className="mb-4">
          <DiscoveryCard {...discoveryCard} />
        </div>
      )}
      <FeedCard item={item} index={index} />
    </>
  );
}
