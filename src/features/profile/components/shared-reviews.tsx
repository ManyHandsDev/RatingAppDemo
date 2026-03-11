"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { GitCompareArrows, Star } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { StarDisplay } from "@/features/review/components/star-display";
import { cn } from "@/shared/lib/utils";
import { CATEGORY_COLORS, CATEGORY_COLOR_CLASSES } from "@/shared/lib/constants";

interface SharedReview {
  itemId: number;
  itemName: string;
  categorySlug: string;
  imageUrl: string | null;
  viewerScore: number;
  viewerTitle: string;
  profileScore: number;
  profileTitle: string;
}

interface SharedReviewsProps {
  reviews: SharedReview[];
  viewerName: string;
  profileName: string;
}

export function SharedReviews({
  reviews,
  viewerName,
  profileName,
}: SharedReviewsProps) {
  if (reviews.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <GitCompareArrows className="h-4 w-4 text-primary" />
        <h2 className="font-display text-lg font-semibold">
          Both Reviewed ({reviews.length})
        </h2>
      </div>
      <div className="space-y-3">
        {reviews.map((review, i) => {
          const diff = review.viewerScore - review.profileScore;
          const categoryColor =
            CATEGORY_COLORS[review.categorySlug] ?? "violet";

          return (
            <motion.div
              key={review.itemId}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link href={`/item/${review.itemId}`}>
                <Card className="overflow-hidden hover:border-primary/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      {/* Item image */}
                      {review.imageUrl ? (
                        <img
                          src={review.imageUrl}
                          alt={review.itemName}
                          className="h-14 w-14 rounded-md object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-md bg-muted flex items-center justify-center shrink-0">
                          <Star className="h-5 w-5 text-muted-foreground/40" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-sm truncate">
                            {review.itemName}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] capitalize shrink-0",
                              CATEGORY_COLOR_CLASSES[categoryColor]?.badge
                            )}
                          >
                            {review.categorySlug.replace("-", " ")}
                          </Badge>
                        </div>

                        {/* Side by side ratings */}
                        <div className="grid grid-cols-2 gap-3 mt-2">
                          <div>
                            <p className="text-[11px] text-muted-foreground mb-0.5">
                              You
                            </p>
                            <div className="flex items-center gap-1.5">
                              <StarDisplay
                                value={review.viewerScore}
                                size="sm"
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {review.viewerTitle}
                            </p>
                          </div>
                          <div>
                            <p className="text-[11px] text-muted-foreground mb-0.5">
                              {profileName}
                            </p>
                            <div className="flex items-center gap-1.5">
                              <StarDisplay
                                value={review.profileScore}
                                size="sm"
                              />
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              {review.profileTitle}
                            </p>
                          </div>
                        </div>

                        {/* Score difference indicator */}
                        {diff !== 0 && (
                          <p
                            className={cn(
                              "text-[11px] mt-1.5",
                              Math.abs(diff) <= 0.5
                                ? "text-green-500"
                                : Math.abs(diff) <= 1.5
                                  ? "text-yellow-500"
                                  : "text-red-400"
                            )}
                          >
                            {Math.abs(diff) <= 0.5
                              ? "Almost identical taste!"
                              : Math.abs(diff) <= 1.5
                                ? `${Math.abs(diff).toFixed(1)} apart`
                                : `${Math.abs(diff).toFixed(1)} apart - different vibes`}
                          </p>
                        )}
                        {diff === 0 && (
                          <p className="text-[11px] mt-1.5 text-green-500">
                            Exact same score!
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
