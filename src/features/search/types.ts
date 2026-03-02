/**
 * Search Feature Types
 */

/** Search query parameters */
export interface SearchQueryParams {
  query: string;
  searchType?: "auto" | "prefix" | "fulltext";
  category?: string;
  limit?: number; // default 20
}

/** Filters applied to search results */
export interface SearchFilters {
  category?: string;
  searchType?: "auto" | "prefix" | "fulltext";
  limit?: number;
}

/** Profile returned from the search_profiles RPC */
export interface ProfileSearchResult {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string;
  score: number;
}
