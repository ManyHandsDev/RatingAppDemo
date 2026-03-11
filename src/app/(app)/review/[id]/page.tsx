import { notFound } from "next/navigation";
import { getReviewById, getOtherReviewsForItem } from "@/features/review/lib/review-queries";
import { getReviewSocialState } from "@/features/review/actions/social-actions";
import { ReviewDetailView } from "@/features/review/components/review-detail-view";

interface ReviewDetailPageProps {
  params: { id: string };
}

export default async function ReviewDetailPage({ params }: ReviewDetailPageProps) {
  const reviewId = parseInt(params.id, 10);
  if (isNaN(reviewId)) notFound();

  const review = await getReviewById(reviewId);
  if (!review) notFound();

  const [socialState, otherReviews] = await Promise.all([
    getReviewSocialState(reviewId),
    getOtherReviewsForItem(review.item.id, reviewId, 5),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <ReviewDetailView
        review={review}
        socialState={socialState}
        otherReviews={otherReviews}
      />
    </div>
  );
}
