/**
 * Database Row Types
 *
 * These types mirror the Supabase PostgreSQL schema exactly.
 * They represent the RAW shapes returned by Supabase queries
 * before any transformation.
 *
 * IMPORTANT: Do not use these types in UI components directly.
 * Use the application types from common.ts instead. Transform
 * raw rows at the query boundary (in each feature's lib/*-queries.ts).
 */

// ─── Profiles ────────────────────────────────────────

export interface ProfileRow {
  id: string; // uuid, references auth.users
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  header_url: string | null;
  theme_color: string | null; // hex color, e.g. "#6366F1"
  created_at: string; // ISO 8601
  updated_at: string; // ISO 8601
}

export type ProfileInsert = Omit<ProfileRow, "created_at" | "updated_at">;
export type ProfileUpdate = Partial<
  Omit<ProfileRow, "id" | "created_at" | "updated_at">
>;

// ─── Categories ──────────────────────────────────────

export interface CategoryRow {
  id: number;
  name: string; // "Music", "Movies", "Restaurants", etc.
  slug: string; // "music", "movies", "restaurants"
  icon: string; // Lucide icon name, e.g. "music"
  rating_dimensions: string[]; // ["production", "lyrics", "vibe"] for music
  created_at: string;
}

// ─── Items ───────────────────────────────────────────

export interface ItemRow {
  id: number;
  name: string;
  description: string | null;
  category_id: number;
  image_url: string | null;
  external_id: string | null; // Spotify ID, TMDB ID, Google Places ID
  metadata: Record<string, unknown> | null;
  created_at: string;
  created_by: string | null; // uuid
}

export type ItemInsert = Omit<ItemRow, "id" | "created_at">;

// ─── Reviews ─────────────────────────────────────────

export interface ReviewRow {
  id: number;
  user_id: string; // uuid
  item_id: number;
  overall_score: number; // 0.5 to 5.0, step 0.5
  title: string;
  body: string | null;
  photo_urls: string[]; // Supabase Storage public URLs
  created_at: string;
  updated_at: string;
}

export type ReviewInsert = Omit<ReviewRow, "id" | "created_at" | "updated_at">;
export type ReviewUpdate = Partial<
  Omit<ReviewRow, "id" | "user_id" | "item_id" | "created_at" | "updated_at">
>;

// ─── Review Ratings ──────────────────────────────────

export interface ReviewRatingRow {
  id: number;
  review_id: number;
  dimension: string; // "flavor", "ambiance", "production", etc.
  score: number; // 0.5 to 5.0, step 0.5
}

export type ReviewRatingInsert = Omit<ReviewRatingRow, "id">;

// ─── Follows ─────────────────────────────────────────

export interface FollowRow {
  follower_id: string; // uuid
  following_id: string; // uuid
  created_at: string;
}

// ─── Profile Grid ────────────────────────────────────

export type GridItemType =
  | "review"
  | "photo"
  | "text_block"
  | "embed"
  | "now_playing"
  | "stat_avg_rating"
  | "stat_review_count"
  | "stat_top_categories"
  | "stat_rating_distribution"
  | "stat_taste_radar"
  | "stat_category_breakdown";

export interface ProfileGridItemRow {
  id: number;
  profile_id: string; // uuid
  position: number; // 0-indexed grid position
  type: GridItemType;
  content: JsonValue; // Type-specific content (see GridItemContent in common.ts)
  created_at: string;
}

export type ProfileGridItemInsert = Omit<
  ProfileGridItemRow,
  "id" | "created_at"
>;

// ─── Taste Similarity (Materialized View) ────────────

export interface TasteSimilarityRow {
  user_a: string; // uuid
  user_b: string; // uuid
  correlation: number; // -1.0 to 1.0
  shared_ratings: number;
  computed_at: string;
}

export interface TasteSimilarityCategoryRow {
  user_a: string;
  user_b: string;
  category: string;
  correlation: number;
  shared_ratings: number;
  computed_at: string;
}

// ─── Likes ──────────────────────────────────────────

export interface LikeRow {
  user_id: string;
  review_id: number;
  created_at: string;
}

// ─── Bookmarks ──────────────────────────────────────

export interface BookmarkRow {
  user_id: string;
  review_id: number;
  created_at: string;
}

// ─── Comments ───────────────────────────────────────

export interface CommentRow {
  id: number;
  review_id: number;
  user_id: string;
  body: string;
  parent_id: number | null;
  created_at: string;
}

// ─── Notifications ──────────────────────────────────

export interface NotificationRow {
  id: number;
  user_id: string;
  actor_id: string;
  type: 'like' | 'comment' | 'follow' | 'reply';
  review_id: number | null;
  read: boolean;
  created_at: string;
}

// ─── Spotify Connections ───────────────────────────────

export interface SpotifyConnectionRow {
  user_id: string;
  spotify_user_id: string | null;
  access_token: string;
  refresh_token: string;
  token_expires_at: string;
  scopes: string;
  created_at: string;
  updated_at: string;
}

// ─── Utility ─────────────────────────────────────────

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };
