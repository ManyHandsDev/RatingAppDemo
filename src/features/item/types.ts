/**
 * Item Feature Types
 */

/** Rating distribution data point for horizontal bar chart */
export interface RatingDimensionData {
  dimension: string;
  average: number; // 0.5-5.0
  count: number; // number of ratings for this dimension
}

/** Data shape for item submission (admin/create item flow) */
export interface ItemFormData {
  name: string;
  description: string;
  categoryId: number;
  imageUrl: string | null;
  externalId: string | null;
  metadata: Record<string, unknown>;
}

/** Props for the ItemDetail component */
export interface ItemDetailProps {
  item: import("@/shared/types/common").ItemWithStats;
  userReview: import("@/shared/types/common").ReviewWithAuthor | null;
  ratingDistribution: RatingDimensionData[];
}
