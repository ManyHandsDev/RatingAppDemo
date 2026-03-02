/**
 * Discovery Feature Types
 */

/** A user match card for the discovery page */
export interface DiscoveryMatch {
  profile: import("@/shared/types/common").ProfileSummary;
  matchPercent: number; // 0-100
  sharedRatings: number;
  topSharedCategories: string[]; // top 3 category slugs
}

/** Filters for the discovery page */
export interface DiscoveryFilters {
  category?: string; // filter to users who share ratings in this category
  minMatch?: number; // minimum match percentage (0-100)
  limit?: number; // max results to return
}
