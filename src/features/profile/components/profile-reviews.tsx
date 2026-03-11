"use client";

import { motion } from "framer-motion";
import { FileText } from "lucide-react";
import { ReviewCard } from "@/features/review/components/review-card";
import type { ReviewWithAuthor } from "@/shared/types/common";

interface ProfileReviewsProps {
  reviews: ReviewWithAuthor[];
  displayName: string;
  isOwnProfile: boolean;
}

export function ProfileReviews({
  reviews,
  displayName,
  isOwnProfile,
}: ProfileReviewsProps) {
  if (reviews.length === 0) {
    return (
      <section>
        <div className="flex items-center gap-2 mb-3">
          <FileText className="h-4 w-4 text-primary" />
          <h2 className="font-display text-lg font-semibold">Reviews</h2>
        </div>
        <p className="text-sm text-muted-foreground text-center py-8">
          {isOwnProfile
            ? "You haven't written any reviews yet."
            : `${displayName} hasn't written any reviews yet.`}
        </p>
      </section>
    );
  }

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <FileText className="h-4 w-4 text-primary" />
        <h2 className="font-display text-lg font-semibold">
          Reviews ({reviews.length})
        </h2>
      </div>
      <div className="space-y-4">
        {reviews.map((review, i) => (
          <motion.div
            key={review.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <ReviewCard review={review} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
