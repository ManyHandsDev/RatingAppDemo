/**
 * Review Feature Types
 */

/** Data shape for the review creation/edit form */
export interface ReviewFormData {
  itemId: number;
  overallScore: number; // 0.5 to 5.0, step 0.5
  title: string;
  body: string;
  photoUrls: string[];
  dimensionRatings: Array<{
    dimension: string;
    score: number;
  }>;
}

/** Star rating size variants */
export type StarSize = "sm" | "md" | "lg";
