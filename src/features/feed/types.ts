/**
 * Feed Feature Types
 */

/** Feed query parameters */
export interface FeedQueryParams {
  cursor?: string; // ISO date string of last item for pagination
  limit?: number; // default 20
  category?: string; // optional category filter
}

/** Feed fetch result */
export interface FeedPage {
  items: import("@/shared/types/common").FeedItem[];
  nextCursor: string | null;
}

/** Options passed to the feed query function */
export interface FeedQueryOptions {
  cursor?: string; // ISO date string of last item for cursor-based pagination
  limit?: number; // number of items per page (default 20)
  category?: string; // optional category slug filter
}
