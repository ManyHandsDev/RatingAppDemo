"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Star, PenLine } from "lucide-react";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/lib/utils";
import { CATEGORY_COLORS } from "@/shared/lib/constants";
import { RatingDistribution } from "./rating-distribution";
import type { ItemWithStats, ReviewWithAuthor } from "@/shared/types/common";
import type { RatingDimensionData } from "../types";

interface ItemDetailProps {
  item: ItemWithStats;
  userReview: ReviewWithAuthor | null;
  ratingDistribution: RatingDimensionData[];
}

export function ItemDetail({
  item,
  userReview,
  ratingDistribution,
}: ItemDetailProps) {
  const categoryColor = CATEGORY_COLORS[item.category.slug] ?? "blue";

  return (
    <div className="relative">
      {/* Hero image section */}
      <div className="relative w-full aspect-[16/9] max-h-[320px] overflow-hidden rounded-b-2xl bg-muted">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-primary/10 to-accent/10">
            <span className="text-6xl text-muted-foreground/20 font-display font-bold">
              {item.name.charAt(0)}
            </span>
          </div>
        )}
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent" />
      </div>

      {/* Item info */}
      <div className="px-4 -mt-16 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Category badge */}
          <Badge
            variant="secondary"
            className={cn(
              "mb-2 capitalize",
              categoryColor === "violet" && "bg-violet-500/10 text-violet-400 border-violet-500/20",
              categoryColor === "blue" && "bg-blue-500/10 text-blue-400 border-blue-500/20",
              categoryColor === "rose" && "bg-rose-500/10 text-rose-400 border-rose-500/20",
              categoryColor === "emerald" && "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
            )}
          >
            {item.category.name}
          </Badge>

          {/* Item name */}
          <h1 className="font-display text-2xl font-bold text-foreground leading-tight mb-2">
            {item.name}
          </h1>

          {/* Rating and review count */}
          <div className="flex items-center gap-4 mb-4">
            {item.reviewCount > 0 ? (
              <>
                <div className="flex items-center gap-1.5">
                  <Star className="h-5 w-5 text-star fill-star" />
                  <span className="text-2xl font-display font-bold bg-gradient-to-r from-star to-accent bg-clip-text text-transparent">
                    {item.averageScore.toFixed(1)}
                  </span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {formatNumber(item.reviewCount)}{" "}
                  {item.reviewCount === 1 ? "review" : "reviews"}
                </span>
              </>
            ) : (
              <span className="text-sm text-muted-foreground">
                No reviews yet
              </span>
            )}
          </div>

          {/* Description */}
          {item.description && (
            <p className="text-sm text-muted-foreground leading-relaxed mb-6">
              {item.description}
            </p>
          )}
        </motion.div>

        {/* Rating distribution */}
        {ratingDistribution.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6"
          >
            <h2 className="font-display text-lg font-semibold text-foreground mb-3">
              Rating Breakdown
            </h2>
            <RatingDistribution data={ratingDistribution} />
          </motion.div>
        )}

        {/* Rate CTA */}
        {!userReview && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 left-4 right-4 z-50 md:relative md:bottom-auto md:left-auto md:right-auto md:mb-6"
          >
            <Button
              asChild
              size="lg"
              className="w-full shadow-lg md:shadow-none"
            >
              <Link href={`/review/new?item=${item.id}&category=${item.category.slug}`}>
                <PenLine className="h-4 w-4 mr-2" />
                Rate {item.name}
              </Link>
            </Button>
          </motion.div>
        )}

        {/* User's existing review indicator */}
        {userReview && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 rounded-lg border border-border bg-card p-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-foreground">
                  Your Rating
                </p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Star className="h-4 w-4 text-star fill-star" />
                  <span className="text-lg font-display font-bold text-foreground">
                    {userReview.overallScore.toFixed(1)}
                  </span>
                </div>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/review/new?item=${item.id}`}>Edit</Link>
              </Button>
            </div>
            {userReview.title && (
              <p className="text-sm text-muted-foreground mt-2 truncate">
                &ldquo;{userReview.title}&rdquo;
              </p>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
