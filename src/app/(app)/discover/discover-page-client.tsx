"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Compass, TrendingUp, Users, Sparkles, Star, ChevronRight } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";
import { Separator } from "@/shared/ui/separator";
import { UserAvatar } from "@/shared/components/user-avatar";
import { MatchCard } from "@/features/discovery/components/match-card";
import { cn, formatNumber } from "@/shared/lib/utils";
import { SEED_CATEGORIES } from "@/shared/lib/constants";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import { followUser } from "@/features/profile/actions/profile-actions";
import type { ProfileWithStats, ItemWithStats } from "@/shared/types/common";

interface DiscoverPageClientProps {
  initialTrending: ItemWithStats[];
  initialSuggestions: Array<{
    profile: ProfileWithStats;
    matchPercent: number;
    sharedTag?: string;
  }>;
  initialRecommended?: ItemWithStats[];
  currentUserId: string | null;
}

export function DiscoverPageClient({
  initialTrending,
  initialSuggestions,
  initialRecommended = [],
  currentUserId,
}: DiscoverPageClientProps) {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get("category");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(categoryParam);
  const [trendingItems, setTrendingItems] = useState<ItemWithStats[]>(initialTrending);
  const [isLoadingTrending, setIsLoadingTrending] = useState(false);

  // Sync from URL param changes (e.g. back/forward navigation)
  useEffect(() => {
    const cat = searchParams.get("category");
    setSelectedCategory(cat);
  }, [searchParams]);

  // Re-fetch trending items when category changes
  useEffect(() => {
    if (selectedCategory === null) {
      setTrendingItems(initialTrending);
      return;
    }

    async function fetchFiltered() {
      setIsLoadingTrending(true);
      try {
        const supabase = createBrowserClient();

        // Fetch category ID from slug
        const { data: catData } = await supabase
          .from("categories")
          .select("id")
          .eq("slug", selectedCategory)
          .single();

        if (!catData) {
          setTrendingItems([]);
          return;
        }

        // Fetch items in this category ordered by review count (trending)
        const { data: itemsData } = await supabase
          .from("items")
          .select(`
            id,
            name,
            description,
            image_url,
            category_id,
            categories!inner (
              id,
              name,
              slug,
              icon,
              rating_dimensions
            )
          `)
          .eq("category_id", catData.id)
          .limit(12);

        if (!itemsData) {
          setTrendingItems([]);
          return;
        }

        // Fetch review stats for these items
        const itemIds = itemsData.map((item: Record<string, unknown>) => item.id as number);
        const { data: reviewsData } = await supabase
          .from("reviews")
          .select("item_id, overall_score")
          .in("item_id", itemIds);

        // Compute per-item average score and review count
        const statsMap = new Map<number, { totalScore: number; count: number }>();
        if (reviewsData) {
          for (const r of reviewsData) {
            const existing = statsMap.get(r.item_id);
            if (existing) {
              existing.totalScore += r.overall_score;
              existing.count += 1;
            } else {
              statsMap.set(r.item_id, { totalScore: r.overall_score, count: 1 });
            }
          }
        }

        const mapped: ItemWithStats[] = itemsData.map((item: Record<string, unknown>) => {
          const cat = item.categories as unknown as {
            id: number;
            name: string;
            slug: string;
            icon: string;
            rating_dimensions: string[];
          };
          const stats = statsMap.get(item.id as number);
          const avgScore = stats ? stats.totalScore / stats.count : 0;
          return {
            id: item.id,
            name: item.name,
            description: item.description ?? "",
            category: {
              id: cat.id,
              name: cat.name,
              slug: cat.slug,
              icon: cat.icon,
              ratingDimensions: cat.rating_dimensions ?? [],
            },
            imageUrl: item.image_url,
            averageScore: Math.round(avgScore * 10) / 10,
            reviewCount: stats?.count ?? 0,
          };
        });

        setTrendingItems(mapped);
      } catch (err) {
        console.error("Failed to fetch filtered items:", err);
      } finally {
        setIsLoadingTrending(false);
      }
    }

    fetchFiltered();
  }, [selectedCategory, initialTrending]);

  const handleFollow = useCallback(async (userId: string) => {
    await followUser(userId);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center gap-3">
        <Compass className="h-6 w-6 text-primary" />
        <div>
          <h1 className="font-display text-2xl font-bold">Discover</h1>
          <p className="text-sm text-muted-foreground">
            Find new items and people who share your taste
          </p>
        </div>
      </div>

      {/* Hero Carousel - Top trending items */}
      {trendingItems.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg font-semibold">Trending Now</h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
            {trendingItems.slice(0, 6).map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="shrink-0"
              >
                <Link href={`/item/${item.id}`}>
                  <Card className="w-[200px] overflow-hidden hover:border-primary/50 transition-colors">
                    <div className="relative h-[120px] bg-muted">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Star className="h-8 w-8 text-muted-foreground/40" />
                        </div>
                      )}
                      <Badge
                        variant="secondary"
                        className="absolute top-2 left-2 text-[10px]"
                      >
                        {item.category.name}
                      </Badge>
                    </div>
                    <CardContent className="p-3">
                      <p className="font-medium text-sm truncate">
                        {item.name}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <Star className="h-3 w-3 text-star fill-star" />
                        <span className="text-xs text-muted-foreground">
                          {item.averageScore > 0
                            ? item.averageScore.toFixed(1)
                            : "—"}{" "}
                          · {formatNumber(item.reviewCount)} review
                          {item.reviewCount !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Recommended For You */}
      {initialRecommended.length > 0 && (
        <>
          <Separator />
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="font-display text-lg font-semibold">Recommended For You</h2>
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
              {initialRecommended.map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="shrink-0"
                >
                  <Link href={`/item/${item.id}`}>
                    <Card className="w-[200px] overflow-hidden hover:border-primary/50 transition-colors">
                      <div className="relative h-[120px] bg-muted">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center">
                            <Star className="h-8 w-8 text-muted-foreground/40" />
                          </div>
                        )}
                        <Badge
                          variant="secondary"
                          className="absolute top-2 left-2 text-[10px]"
                        >
                          {item.category.name}
                        </Badge>
                      </div>
                      <CardContent className="p-3">
                        <p className="font-medium text-sm truncate">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-1 mt-1">
                          <Star className="h-3 w-3 text-star fill-star" />
                          <span className="text-xs text-muted-foreground">
                            {item.averageScore > 0
                              ? item.averageScore.toFixed(1)
                              : "—"}{" "}
                            · {formatNumber(item.reviewCount)} review
                            {item.reviewCount !== 1 ? "s" : ""}
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          </section>
        </>
      )}

      <Separator />

      {/* Category Filters */}
      <section>
        <h2 className="font-display text-lg font-semibold mb-3">
          Browse by Category
        </h2>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={selectedCategory === null ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(null)}
          >
            All
          </Button>
          {SEED_CATEGORIES.map((cat) => {
            return (
              <Button
                key={cat.slug}
                variant={selectedCategory === cat.slug ? "default" : "outline"}
                size="sm"
                onClick={() =>
                  setSelectedCategory(
                    selectedCategory === cat.slug ? null : cat.slug
                  )
                }
              >
                {cat.name}
              </Button>
            );
          })}
        </div>
      </section>

      {/* Filtered Trending Items Grid */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-semibold">
            {selectedCategory
              ? `${SEED_CATEGORIES.find((c) => c.slug === selectedCategory)?.name ?? "Category"} Items`
              : "All Trending"}
          </h2>
          {trendingItems.length > 6 && (
            <Link
              href={`/search${selectedCategory ? `?category=${selectedCategory}` : ""}`}
              className="text-sm text-primary hover:underline flex items-center gap-0.5"
            >
              See all
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {isLoadingTrending ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="overflow-hidden">
                <Skeleton className="h-[100px]" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </Card>
            ))}
          </div>
        ) : trendingItems.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {trendingItems.map((item, i) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
              >
                <Link href={`/item/${item.id}`}>
                  <Card className="overflow-hidden hover:border-primary/50 transition-colors">
                    <div className="relative h-[100px] bg-muted">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Star className="h-6 w-6 text-muted-foreground/40" />
                        </div>
                      )}
                    </div>
                    <CardContent className="p-2.5">
                      <p className="font-medium text-sm truncate">
                        {item.name}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {item.category.name}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Compass className="h-12 w-12 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">
              No items found
            </p>
            <p className="text-xs text-muted-foreground">
              Items will appear here as people add reviews.
            </p>
          </div>
        )}
      </section>

      <Separator />

      {/* Vibes Like You - Similar users */}
      {initialSuggestions.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg font-semibold">
              Vibes Like You
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {initialSuggestions.map((suggestion, i) => (
              <motion.div
                key={suggestion.profile.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <MatchCard
                  profile={suggestion.profile}
                  matchPercent={suggestion.matchPercent}
                  sharedTag={suggestion.sharedTag}
                  onFollow={handleFollow}
                />
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {/* Rising Reviewers */}
      {initialSuggestions.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-primary" />
            <h2 className="font-display text-lg font-semibold">
              Rising Reviewers
            </h2>
          </div>
          <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
            {initialSuggestions.slice(0, 6).map((suggestion) => (
              <Link
                key={suggestion.profile.id}
                href={`/profile/${suggestion.profile.username}`}
                className="flex flex-col items-center gap-1.5 shrink-0"
              >
                <UserAvatar
                  src={suggestion.profile.avatarUrl}
                  fallbackName={suggestion.profile.displayName}
                  size="lg"
                  vibeMatchPercent={suggestion.matchPercent}
                />
                <span className="text-xs font-medium text-foreground max-w-[64px] truncate">
                  {suggestion.profile.displayName}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {suggestion.matchPercent}% match
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
