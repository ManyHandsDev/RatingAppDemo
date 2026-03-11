/**
 * Application Types
 *
 * These are the "clean" types used throughout the application after
 * boundary transformations. UI components should use these types,
 * not the raw database row types from database.ts.
 *
 * All nullable DB fields have been resolved to non-null values with
 * appropriate defaults. ISO date strings have been converted to Date objects.
 */

import type { GridItemType } from "./database";

// ─── Transformed / Enriched Types ────────────────────

/** Profile with computed stats, used for profile page display */
export interface ProfileWithStats {
  id: string;
  username: string;
  displayName: string; // Fallback to username if null in DB
  bio: string; // Fallback to "" if null
  avatarUrl: string | null;
  headerUrl: string | null;
  themeColor: string; // Fallback to DEFAULT_THEME_COLOR
  reviewCount: number;
  followerCount: number;
  followingCount: number;
  createdAt: Date;
}

/** Minimal profile info for embedding in other types */
export interface ProfileSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Review with author profile and item info, used in feeds and lists */
export interface ReviewWithAuthor {
  id: number;
  author: ProfileSummary;
  item: {
    id: number;
    name: string;
    categorySlug: string;
    imageUrl: string | null;
  };
  overallScore: number;
  title: string;
  body: string; // Fallback to ""
  photoUrls: string[];
  dimensionRatings: Array<{ dimension: string; score: number }>;
  tags?: string[];
  createdAt: Date;
}

/** Feed item: a review annotated with vibe match percentage */
export interface FeedItem {
  review: ReviewWithAuthor;
  vibeMatchPercent: number; // 0-100, derived from correlation
}

/** Item with aggregated stats */
export interface ItemWithStats {
  id: number;
  name: string;
  description: string; // Fallback to ""
  category: {
    id: number;
    name: string;
    slug: string;
    icon: string;
    ratingDimensions: string[];
  };
  imageUrl: string | null;
  averageScore: number; // Computed from reviews
  reviewCount: number;
}

/** Taste profile for a user — drives the radar chart */
export interface TasteProfile {
  userId: string;
  categories: Array<{
    slug: string;
    name: string;
    averageScore: number; // 0-100 (normalized from 0.5-5.0 scale)
    reviewCount: number;
  }>;
  totalReviews: number;
  topCategory: string | null; // slug of most-reviewed category
}

/** Vibe match between two users */
export interface VibeMatch {
  userAId: string;
  userBId: string;
  overallPercent: number; // 0-100 (correlation mapped to 0-100)
  sharedRatings: number;
  categoryBreakdown: Array<{
    category: string;
    percent: number;
    sharedCount: number;
  }>;
}

/** Search result from hybrid search */
export interface SearchResult {
  id: number;
  name: string;
  description: string;
  categorySlug: string;
  imageUrl: string | null;
  score: number; // relevance score
  matchType: "prefix" | "fulltext";
}

/** Normalized result from any external search API */
export interface ExternalSearchResult {
  externalId: string;
  name: string;
  description: string;
  imageUrl: string | null;
  metadata: Record<string, unknown>;
  suggestedTags?: string[];
}

/** Profile grid item for display */
export interface ProfileGridItem {
  id: number;
  position: number;
  type: GridItemType;
  content: GridItemContent;
  colSpan?: 1 | 2;
  rowSpan?: 1 | 2;
}

/** Discriminated union for grid item content */
export type GridItemContent =
  | { type: "review"; reviewId: number; review?: ReviewWithAuthor }
  | { type: "photo"; url: string; caption?: string }
  | { type: "text_block"; text: string; style?: "quote" | "heading" | "body" }
  | { type: "embed"; provider: "spotify" | "youtube"; embedUrl: string }
  | { type: "now_playing" }
  | { type: "stat_avg_rating" }
  | { type: "stat_review_count" }
  | { type: "stat_top_categories"; limit?: number }
  | { type: "stat_rating_distribution" }
  | { type: "stat_taste_radar" }
  | { type: "stat_category_breakdown" };

/** Pre-computed stats data passed as props to grid stat widgets */
export interface GridStatsData {
  averageRating: number;
  reviewCount: number;
  topCategories: Array<{
    slug: string;
    name: string;
    icon: string;
    count: number;
    averageScore: number;
  }>;
  ratingDistribution: Array<{
    bucket: string;
    count: number;
  }>;
  categoryBreakdown: Array<{
    slug: string;
    name: string;
    reviewCount: number;
    percentage: number;
  }>;
  tasteRadar: Array<{
    category: string;
    score: number;
  }>;
}

// ─── Action Result Type ──────────────────────────────

/** Standard return type for all Server Actions */
export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

// ─── Constants ───────────────────────────────────────

export const RATING_MIN = 0.5;
export const RATING_MAX = 5.0;
export const RATING_STEP = 0.5;
export const DEFAULT_THEME_COLOR = "#6366F1";
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_REVIEW_PHOTOS = 4;
export const MAX_BIO_LENGTH = 300;
export const MAX_REVIEW_TITLE_LENGTH = 120;
export const MAX_REVIEW_BODY_LENGTH = 2000;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

// Grid configuration
export const GRID_COLUMNS_MOBILE = 2;
export const GRID_COLUMNS_TABLET = 3;
export const GRID_COLUMNS_DESKTOP = 4;
export const MAX_GRID_ITEMS = 12; // effective cell count (colSpan * rowSpan per item)

// Image compression presets
export const IMAGE_PRESETS = {
  avatar: { maxSizeMB: 0.3, maxWidthOrHeight: 512, fileType: "image/webp" },
  header: { maxSizeMB: 0.8, maxWidthOrHeight: 1920, fileType: "image/webp" },
  reviewPhoto: {
    maxSizeMB: 1.0,
    maxWidthOrHeight: 2048,
    fileType: "image/webp",
  },
} as const;

// Vibe match thresholds
export const VIBE_THRESHOLDS = {
  low: 30, // 0-30%
  medium: 60, // 30-60%
  high: 85, // 60-85%
  // 85-100% = perfect
} as const;
