"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  TrendingUp,
  Star,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { UserAvatar } from "@/shared/components/user-avatar";
import { cn, formatNumber } from "@/shared/lib/utils";
import { SEED_CATEGORIES } from "@/shared/lib/constants";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import { useAuthStore } from "@/shared/stores/auth-store";
import type {
  ProfileWithStats,
  ItemWithStats,
} from "@/shared/types/common";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";
import { MatchCard } from "./match-card";

// ─── Hero Carousel ──────────────────────────────────────

interface HeroSlide {
  id: number;
  name: string;
  imageUrl: string | null;
  categorySlug: string;
  averageScore: number;
}

function HeroCarousel({ items }: { items: HeroSlide[] }) {
  const [current, setCurrent] = useState(0);

  // Auto-advance every 5 seconds
  useEffect(() => {
    if (items.length <= 1) return;
    const interval = setInterval(() => {
      setCurrent((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [items.length]);

  if (items.length === 0) return null;

  const item = items[current];

  return (
    <div className="relative w-full aspect-[2/1] max-h-[240px] rounded-xl overflow-hidden bg-muted">
      <AnimatePresence mode="wait">
        <motion.div
          key={item.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="absolute inset-0"
        >
          {item.imageUrl ? (
            <img
              src={item.imageUrl}
              alt={item.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full bg-gradient-to-br from-primary/20 to-accent/20" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/30 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <Badge variant="secondary" className="mb-2 capitalize text-[10px]">
              {item.categorySlug.replace("-", " ")}
            </Badge>
            <p className="text-lg font-display font-bold text-foreground truncate">
              {item.name}
            </p>
            {item.averageScore > 0 && (
              <div className="flex items-center gap-1 mt-1">
                <Star className="h-3.5 w-3.5 text-star fill-star" />
                <span className="text-sm font-semibold text-foreground">
                  {item.averageScore.toFixed(1)}
                </span>
              </div>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Navigation arrows */}
      {items.length > 1 && (
        <>
          <button
            onClick={() =>
              setCurrent((prev) => (prev - 1 + items.length) % items.length)
            }
            className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/60 backdrop-blur-sm flex items-center justify-center hover:bg-background/80 transition-colors"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() =>
              setCurrent((prev) => (prev + 1) % items.length)
            }
            className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-background/60 backdrop-blur-sm flex items-center justify-center hover:bg-background/80 transition-colors"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}

      {/* Page dots */}
      {items.length > 1 && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
          {items.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={cn(
                "h-1.5 rounded-full transition-all duration-200",
                i === current
                  ? "w-4 bg-primary"
                  : "w-1.5 bg-foreground/30"
              )}
              aria-label={`Go to slide ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Category Quick Filter ──────────────────────────────

function CategoryFilter({
  active,
  onChange,
}: {
  active: string | null;
  onChange: (slug: string | null) => void;
}) {
  const categories = SEED_CATEGORIES.slice(0, 4);

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
      <motion.button
        whileTap={{ scale: 0.95 }}
        onClick={() => onChange(null)}
        className={cn(
          "flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors",
          active === null
            ? "bg-primary text-primary-foreground"
            : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
        )}
      >
        All
      </motion.button>
      {categories.map((cat) => (
        <motion.button
          key={cat.slug}
          whileTap={{ scale: 0.95 }}
          onClick={() => onChange(active === cat.slug ? null : cat.slug)}
          className={cn(
            "flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize",
            active === cat.slug
              ? "bg-primary text-primary-foreground"
              : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          )}
        >
          {cat.name}
        </motion.button>
      ))}
    </div>
  );
}

// ─── Trending Item Card ──────────────────────────────────

function TrendingItemCard({
  item,
  rank,
}: {
  item: ItemWithStats;
  rank: number;
}) {
  return (
    <Link href={`/item/${item.id}`} className="block flex-shrink-0 w-[160px]">
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ duration: 0.2 }}
      >
        <Card className="overflow-hidden">
          <div className="relative aspect-square bg-muted">
            {item.imageUrl ? (
              <img
                src={item.imageUrl}
                alt={item.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
                <span className="text-2xl text-muted-foreground/30 font-display font-bold">
                  {item.name.charAt(0)}
                </span>
              </div>
            )}
            {/* Rank badge */}
            <div className="absolute top-2 left-2 h-6 w-6 rounded-full bg-background/80 backdrop-blur-sm flex items-center justify-center">
              <span className="text-xs font-bold text-foreground">
                #{rank}
              </span>
            </div>
          </div>
          <div className="p-2">
            <p className="text-xs font-medium text-foreground truncate">
              {item.name}
            </p>
            <div className="flex items-center gap-1 mt-0.5">
              {item.averageScore > 0 && (
                <>
                  <Star className="h-3 w-3 text-star fill-star" />
                  <span className="text-[10px] text-muted-foreground">
                    {item.averageScore.toFixed(1)}
                  </span>
                </>
              )}
              <span className="text-[10px] text-muted-foreground ml-auto">
                {formatNumber(item.reviewCount)} reviews
              </span>
            </div>
          </div>
        </Card>
      </motion.div>
    </Link>
  );
}

// ─── Horizontal Scroll Section ──────────────────────────

function HorizontalScrollSection({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        {icon}
        <h2 className="font-display text-lg font-semibold text-foreground">
          {title}
        </h2>
      </div>
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-none"
        style={{ scrollbarWidth: "none" }}
      >
        {children}
      </div>
    </div>
  );
}

// ─── Rising Reviewer Bubble ─────────────────────────────

function ReviewerBubble({ profile }: { profile: ProfileWithStats }) {
  return (
    <Link
      href={`/profile/${profile.username}`}
      className="flex flex-col items-center gap-1.5 flex-shrink-0 w-[72px]"
    >
      <UserAvatar
        src={profile.avatarUrl}
        fallbackName={profile.displayName}
        size="lg"
      />
      <p className="text-[10px] text-muted-foreground truncate w-full text-center">
        {profile.displayName}
      </p>
    </Link>
  );
}

// ─── Main Discovery Grid ────────────────────────────────

export function DiscoveryGrid() {
  const user = useAuthStore((s) => s.user);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [trendingItems, setTrendingItems] = useState<ItemWithStats[]>([]);
  const [suggestions, setSuggestions] = useState<
    Array<{
      profile: ProfileWithStats;
      matchPercent: number;
      sharedTag?: string;
    }>
  >([]);
  const [risingReviewers, setRisingReviewers] = useState<ProfileWithStats[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  // Fetch data
  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function fetchData() {
      const supabase = createBrowserClient();

      try {
        // Fetch trending items (most reviewed in last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const { data: recentReviews } = await supabase
          .from("reviews")
          .select(
            `
            item_id,
            items!reviews_item_id_fkey (
              id,
              name,
              description,
              image_url,
              categories!items_category_id_fkey (
                id,
                name,
                slug,
                icon,
                rating_dimensions
              )
            )
          `
          )
          .gte("created_at", sevenDaysAgo.toISOString());

        if (cancelled) return;

        // Aggregate by item_id
        const itemMap = new Map<
          number,
          { item: Record<string, unknown>; count: number }
        >();
        for (const review of recentReviews ?? []) {
          const item = review.items as unknown as Record<string, unknown>;
          if (!item) continue;
          const id = item.id as number;
          if (categoryFilter) {
            const cat = item.categories as { slug: string } | null;
            if (cat?.slug !== categoryFilter) continue;
          }
          const existing = itemMap.get(id);
          if (existing) {
            existing.count += 1;
          } else {
            itemMap.set(id, { item, count: 1 });
          }
        }

        // Get all-time stats for trending items
        const trendingIds = Array.from(itemMap.keys());
        let allReviewsMap = new Map<number, { total: number; count: number }>();
        if (trendingIds.length > 0) {
          const { data: allRevs } = await supabase
            .from("reviews")
            .select("item_id, overall_score")
            .in("item_id", trendingIds);

          if (cancelled) return;

          for (const r of allRevs ?? []) {
            const existing = allReviewsMap.get(r.item_id);
            if (existing) {
              existing.total += r.overall_score;
              existing.count += 1;
            } else {
              allReviewsMap.set(r.item_id, {
                total: r.overall_score,
                count: 1,
              });
            }
          }
        }

        const trending = Array.from(itemMap.entries())
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 12)
          .map(([id, { item }]) => {
            const stats = allReviewsMap.get(id);
            const cat = item.categories as {
              id: number;
              name: string;
              slug: string;
              icon: string;
              rating_dimensions: string[] | null;
            } | null;
            return {
              id: item.id as number,
              name: item.name as string,
              description: (item.description as string | null) ?? "",
              category: {
                id: cat?.id ?? 0,
                name: cat?.name ?? "",
                slug: cat?.slug ?? "unknown",
                icon: cat?.icon ?? "circle",
                ratingDimensions: (cat?.rating_dimensions ?? []) as string[],
              },
              imageUrl: item.image_url as string | null,
              averageScore: stats
                ? Math.round((stats.total / stats.count) * 10) / 10
                : 0,
              reviewCount: stats?.count ?? 0,
            } satisfies ItemWithStats;
          });

        if (cancelled) return;
        setTrendingItems(trending);

        // Fetch taste suggestions (if user is logged in)
        if (user) {
          // Fetch similar users
          const [asUserA, asUserB] = await Promise.all([
            supabase
              .from("user_taste_similarities")
              .select("user_b, correlation, shared_ratings")
              .eq("user_a", user.id)
              .gte("shared_ratings", 3)
              .order("correlation", { ascending: false })
              .limit(15),
            supabase
              .from("user_taste_similarities")
              .select("user_a, correlation, shared_ratings")
              .eq("user_b", user.id)
              .gte("shared_ratings", 3)
              .order("correlation", { ascending: false })
              .limit(15),
          ]);

          if (cancelled) return;

          // Fetch followed users
          const { data: follows } = await supabase
            .from("follows")
            .select("following_id")
            .eq("follower_id", user.id);

          const followedIds = new Set<string>(
            (follows ?? []).map((f: { following_id: string }) => f.following_id)
          );
          followedIds.add(user.id);

          // Merge similarity results
          const matchMap = new Map<string, number>();
          for (const row of asUserA.data ?? []) {
            if (!followedIds.has(row.user_b)) {
              matchMap.set(
                row.user_b,
                Math.round(((row.correlation ?? 0) + 1) / 2 * 100)
              );
            }
          }
          for (const row of asUserB.data ?? []) {
            if (!followedIds.has(row.user_a)) {
              const existing = matchMap.get(row.user_a);
              const percent = Math.round(((row.correlation ?? 0) + 1) / 2 * 100);
              if (existing === undefined || percent > existing) {
                matchMap.set(row.user_a, percent);
              }
            }
          }

          const sortedMatches = Array.from(matchMap.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5);

          const matchUserIds = sortedMatches.map(([id]) => id);

          if (matchUserIds.length > 0) {
            const { data: profiles } = await supabase
              .from("profiles")
              .select(
                "id, username, display_name, bio, avatar_url, header_url, theme_color, created_at"
              )
              .in("id", matchUserIds);

            if (cancelled) return;

            // Get per-category similarity for shared tag
            const { data: catSim } = await supabase
              .from("user_taste_similarities_by_category")
              .select("user_a, user_b, category, correlation")
              .or(
                matchUserIds
                  .map((otherId) => {
                    const [a, b] = [user.id, otherId].sort();
                    return `and(user_a.eq.${a},user_b.eq.${b})`;
                  })
                  .join(",")
              )
              .order("correlation", { ascending: false });

            const sharedTagMap = new Map<string, string>();
            for (const row of catSim?.data ?? catSim ?? []) {
              const r = row as {
                user_a: string;
                user_b: string;
                category: string;
              };
              const otherId =
                r.user_a === user.id ? r.user_b : r.user_a;
              if (!sharedTagMap.has(otherId)) {
                sharedTagMap.set(otherId, r.category);
              }
            }

            const profileMap = new Map<string, ProfileWithStats>();
            for (const p of profiles ?? []) {
              profileMap.set(p.id, {
                id: p.id,
                username: p.username,
                displayName: p.display_name ?? p.username,
                bio: p.bio ?? "",
                avatarUrl: p.avatar_url,
                headerUrl: p.header_url,
                themeColor: p.theme_color ?? DEFAULT_THEME_COLOR,
                reviewCount: 0,
                followerCount: 0,
                followingCount: 0,
                createdAt: new Date(p.created_at),
              });
            }

            const suggestionsList: Array<{
              profile: ProfileWithStats;
              matchPercent: number;
              sharedTag?: string;
            }> = [];

            for (const [otherId, percent] of sortedMatches) {
              const profile = profileMap.get(otherId);
              if (profile) {
                suggestionsList.push({
                  profile,
                  matchPercent: percent,
                  sharedTag: sharedTagMap.get(otherId),
                });
              }
            }

            if (!cancelled) setSuggestions(suggestionsList);
          }
        }

        // Fetch rising reviewers (profiles with most recent reviews)
        const { data: recentReviewers } = await supabase
          .from("reviews")
          .select(
            `
            user_id,
            profiles:user_id (
              id,
              username,
              display_name,
              avatar_url,
              header_url,
              theme_color,
              created_at,
              bio
            )
          `
          )
          .gte(
            "created_at",
            new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
          )
          .order("created_at", { ascending: false })
          .limit(50);

        if (cancelled) return;

        // Aggregate by user_id and pick top reviewers
        const reviewerMap = new Map<
          string,
          { profile: Record<string, unknown>; count: number }
        >();
        for (const row of recentReviewers ?? []) {
          const profile = row.profiles as unknown as Record<
            string,
            unknown
          >;
          if (!profile) continue;
          const uid = profile.id as string;
          if (user && uid === user.id) continue;
          const existing = reviewerMap.get(uid);
          if (existing) {
            existing.count += 1;
          } else {
            reviewerMap.set(uid, { profile, count: 1 });
          }
        }

        const rising = Array.from(reviewerMap.entries())
          .sort((a, b) => b[1].count - a[1].count)
          .slice(0, 10)
          .map(([, { profile }]) => ({
            id: profile.id as string,
            username: profile.username as string,
            displayName:
              (profile.display_name as string | null) ??
              (profile.username as string),
            bio: (profile.bio as string | null) ?? "",
            avatarUrl: profile.avatar_url as string | null,
            headerUrl: profile.header_url as string | null,
            themeColor:
              (profile.theme_color as string | null) ?? DEFAULT_THEME_COLOR,
            reviewCount: 0,
            followerCount: 0,
            followingCount: 0,
            createdAt: new Date(profile.created_at as string),
          }));

        if (!cancelled) setRisingReviewers(rising);
      } catch (err) {
        console.error("Discovery fetch error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => {
      cancelled = true;
    };
  }, [user, categoryFilter]);

  const handleFollow = useCallback(
    async (userId: string) => {
      if (!user) return;
      const supabase = createBrowserClient();
      const { error } = await supabase
        .from("follows")
        .insert({ follower_id: user.id, following_id: userId });
      if (error) {
        console.error("Failed to follow user:", error.message);
        return;
      }
      // Remove from suggestions only after successful follow
      setSuggestions((prev) => prev.filter((s) => s.profile.id !== userId));
    },
    [user]
  );

  // Build hero slides from top trending items
  const heroSlides: HeroSlide[] = trendingItems.slice(0, 4).map((item) => ({
    id: item.id,
    name: item.name,
    imageUrl: item.imageUrl,
    categorySlug: item.category.slug,
    averageScore: item.averageScore,
  }));

  if (loading) {
    return (
      <div className="space-y-6 p-4">
        <Skeleton className="h-[200px] w-full rounded-xl" />
        <div className="flex gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-20 rounded-full" />
          ))}
        </div>
        <Skeleton className="h-5 w-32" />
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[200px] w-[160px] rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-5 w-32" />
        <div className="flex gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-16 rounded-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20">
      {/* Hero carousel */}
      {heroSlides.length > 0 && <HeroCarousel items={heroSlides} />}

      {/* Category quick filters */}
      <CategoryFilter active={categoryFilter} onChange={setCategoryFilter} />

      {/* Trending items */}
      {trendingItems.length > 0 && (
        <HorizontalScrollSection
          title="Trending Now"
          icon={<TrendingUp className="h-5 w-5 text-accent" />}
        >
          {trendingItems.map((item, i) => (
            <TrendingItemCard key={item.id} item={item} rank={i + 1} />
          ))}
        </HorizontalScrollSection>
      )}

      {/* Rising reviewers */}
      {risingReviewers.length > 0 && (
        <HorizontalScrollSection
          title="Rising Reviewers"
          icon={<Star className="h-5 w-5 text-star" />}
        >
          {risingReviewers.map((profile) => (
            <ReviewerBubble key={profile.id} profile={profile} />
          ))}
        </HorizontalScrollSection>
      )}

      {/* Vibes Like You */}
      {suggestions.length > 0 && (
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-5 w-5 text-primary" />
            <h2 className="font-display text-lg font-semibold text-foreground">
              Vibes Like You
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
            {suggestions.map((suggestion) => (
              <MatchCard
                key={suggestion.profile.id}
                profile={suggestion.profile}
                matchPercent={suggestion.matchPercent}
                sharedTag={suggestion.sharedTag}
                onFollow={handleFollow}
              />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {trendingItems.length === 0 &&
        suggestions.length === 0 &&
        risingReviewers.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16">
            <Sparkles className="h-12 w-12 text-muted-foreground/40 mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">
              Nothing to discover yet
            </p>
            <p className="text-xs text-muted-foreground text-center max-w-[280px]">
              Start rating items to discover people with similar taste. The
              more you review, the better your recommendations get.
            </p>
            <Button variant="outline" size="sm" className="mt-4" asChild>
              <Link href="/search">Browse Items</Link>
            </Button>
          </div>
        )}
    </div>
  );
}
