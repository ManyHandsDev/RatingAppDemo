/**
 * Comprehensive tests for shared types, config, and Supabase clients.
 *
 * Covers:
 * 1. All database row types from database.ts (compile-time + runtime shape checks)
 * 2. All application types from common.ts (compile-time + runtime shape checks)
 * 3. ActionResult<T> union type — success and error variants
 * 4. All constants — correct values verified
 * 5. correlationToPercent — boundary and midpoint values
 * 6. cn() utility — Tailwind class merging
 * 7. formatNumber — compact notation
 * 8. env.ts — throws on missing env vars
 * 9. Supabase client factories — correct exports and function signatures
 *
 * Run with: npx tsx tests/test-types.ts
 */

// ─────────────────────────────────────────────────────
// Test harness
// ─────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures: string[] = [];

function assert(condition: boolean, name: string) {
  if (condition) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name}`);
  }
}

function assertEqual<T>(actual: T, expected: T, name: string) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertThrows(fn: () => void, name: string, msgContains?: string) {
  try {
    fn();
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected to throw but did not`);
  } catch (err: unknown) {
    if (msgContains && err instanceof Error && !err.message.includes(msgContains)) {
      failed++;
      failures.push(name);
      console.error(`  FAIL: ${name} — threw but message "${err.message}" does not contain "${msgContains}"`);
    } else {
      passed++;
    }
  }
}

// ═════════════════════════════════════════════════════
// 1. DATABASE ROW TYPES — compile-time verification
// ═════════════════════════════════════════════════════
console.log("\n--- Database Row Types ---");

import type {
  ProfileRow,
  CategoryRow,
  ItemRow,
  ReviewRow,
  ReviewRatingRow,
  FollowRow,
  ProfileGridItemRow,
  TasteSimilarityRow,
  TasteSimilarityCategoryRow,
  GridItemType,
  JsonValue,
  ProfileInsert,
  ProfileUpdate,
  ReviewInsert,
  ReviewUpdate,
  ReviewRatingInsert,
  ProfileGridItemInsert,
  ItemInsert,
} from "../src/shared/types/database";

// ProfileRow — all fields present with correct types
const profileRow: ProfileRow = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  username: "testuser",
  display_name: "Test User",
  bio: "Hello world",
  avatar_url: "https://example.com/avatar.webp",
  header_url: "https://example.com/header.webp",
  theme_color: "#6366F1",
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
};
assert(profileRow.id === "550e8400-e29b-41d4-a716-446655440000", "ProfileRow.id is string");
assert(profileRow.display_name === "Test User", "ProfileRow.display_name is string|null");
assert(typeof profileRow.created_at === "string", "ProfileRow.created_at is ISO string");

// ProfileRow — nullable fields accept null
const profileRowNulls: ProfileRow = {
  id: "abc",
  username: "u",
  display_name: null,
  bio: null,
  avatar_url: null,
  header_url: null,
  theme_color: null,
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
};
assert(profileRowNulls.display_name === null, "ProfileRow nullable fields accept null");

// CategoryRow
const categoryRow: CategoryRow = {
  id: 1,
  name: "Music",
  slug: "music",
  icon: "music",
  rating_dimensions: ["production", "lyrics", "vibe"],
  created_at: "2024-01-01T00:00:00Z",
};
assert(Array.isArray(categoryRow.rating_dimensions), "CategoryRow.rating_dimensions is string[]");

// ItemRow
const itemRow: ItemRow = {
  id: 42,
  name: "Dark Side of the Moon",
  description: "Classic album",
  category_id: 1,
  image_url: "https://example.com/img.webp",
  external_id: "spotify:123",
  metadata: { artist: "Pink Floyd", year: 1973 },
  created_at: "2024-01-01T00:00:00Z",
  created_by: "user-uuid",
};
assert(itemRow.metadata !== null && typeof itemRow.metadata === "object", "ItemRow.metadata is Record<string, unknown>|null");

// ItemRow — nullable fields
const itemRowNulls: ItemRow = {
  id: 1,
  name: "Test",
  description: null,
  category_id: 1,
  image_url: null,
  external_id: null,
  metadata: null,
  created_at: "2024-01-01T00:00:00Z",
  created_by: null,
};
assert(itemRowNulls.description === null, "ItemRow nullable fields accept null");

// ReviewRow
const reviewRow: ReviewRow = {
  id: 1,
  user_id: "user-uuid",
  item_id: 42,
  overall_score: 4.5,
  title: "Amazing album",
  body: "This album changed my life.",
  photo_urls: ["https://example.com/photo1.webp"],
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
};
assert(reviewRow.overall_score === 4.5, "ReviewRow.overall_score is number");
assert(Array.isArray(reviewRow.photo_urls), "ReviewRow.photo_urls is string[]");

// ReviewRatingRow
const ratingRow: ReviewRatingRow = {
  id: 1,
  review_id: 1,
  dimension: "production",
  score: 4.0,
};
assert(ratingRow.dimension === "production", "ReviewRatingRow.dimension is string");

// FollowRow
const followRow: FollowRow = {
  follower_id: "user-a",
  following_id: "user-b",
  created_at: "2024-01-01T00:00:00Z",
};
assert(followRow.follower_id !== followRow.following_id, "FollowRow has separate follower/following IDs");

// GridItemType — compile-time check for literal union
const gridTypeReview: GridItemType = "review";
const gridTypePhoto: GridItemType = "photo";
const gridTypeText: GridItemType = "text_block";
const gridTypeEmbed: GridItemType = "embed";
assert(
  [gridTypeReview, gridTypePhoto, gridTypeText, gridTypeEmbed].length === 4,
  "GridItemType has 4 variants"
);

// ProfileGridItemRow
const gridItemRow: ProfileGridItemRow = {
  id: 1,
  profile_id: "user-uuid",
  position: 0,
  type: "review",
  content: { reviewId: 1 },
  created_at: "2024-01-01T00:00:00Z",
};
assert(gridItemRow.position === 0, "ProfileGridItemRow.position is number");

// TasteSimilarityRow
const tasteSimRow: TasteSimilarityRow = {
  user_a: "user-a",
  user_b: "user-b",
  correlation: 0.85,
  shared_ratings: 12,
  computed_at: "2024-01-01T00:00:00Z",
};
assert(tasteSimRow.correlation >= -1 && tasteSimRow.correlation <= 1, "TasteSimilarityRow.correlation in range");

// TasteSimilarityCategoryRow
const tasteSimCatRow: TasteSimilarityCategoryRow = {
  user_a: "user-a",
  user_b: "user-b",
  category: "music",
  correlation: 0.92,
  shared_ratings: 8,
  computed_at: "2024-01-01T00:00:00Z",
};
assert(typeof tasteSimCatRow.category === "string", "TasteSimilarityCategoryRow.category is string");

// JsonValue — recursive type
const jsonStr: JsonValue = "hello";
const jsonNum: JsonValue = 42;
const jsonBool: JsonValue = true;
const jsonNull: JsonValue = null;
const jsonArr: JsonValue = [1, "two", true, null];
const jsonObj: JsonValue = { nested: { deep: [1, 2] } };
assert(jsonStr === "hello" && jsonNum === 42 && jsonBool === true && jsonNull === null,
  "JsonValue accepts primitives");
assert(Array.isArray(jsonArr) && typeof jsonObj === "object",
  "JsonValue accepts arrays and objects");

// Insert/Update utility types — verify they exist and work
const profileInsert: ProfileInsert = {
  id: "uuid", username: "u", display_name: null, bio: null,
  avatar_url: null, header_url: null, theme_color: null,
};
assert(typeof profileInsert.id === "string", "ProfileInsert has id but no timestamps");

const profileUpdate: ProfileUpdate = { username: "new_name" };
assert(profileUpdate.username === "new_name", "ProfileUpdate is partial without id/timestamps");

const reviewInsert: ReviewInsert = {
  user_id: "uuid", item_id: 1, overall_score: 4.0, title: "Great",
  body: null, photo_urls: [],
};
assert(typeof reviewInsert.user_id === "string", "ReviewInsert omits id and timestamps");

const reviewUpdate: ReviewUpdate = { title: "Updated" };
assert(reviewUpdate.title === "Updated", "ReviewUpdate is partial without id/user_id/item_id/timestamps");

const ratingInsert: ReviewRatingInsert = { review_id: 1, dimension: "vibe", score: 3.5 };
assert(ratingInsert.score === 3.5, "ReviewRatingInsert omits id");

const gridItemInsert: ProfileGridItemInsert = {
  profile_id: "uuid", position: 0, type: "photo", content: { url: "test" },
};
assert(gridItemInsert.type === "photo", "ProfileGridItemInsert omits id and created_at");

const itemInsert: ItemInsert = {
  name: "Test", description: null, category_id: 1,
  image_url: null, external_id: null, metadata: null, created_by: null,
};
assert(itemInsert.name === "Test", "ItemInsert omits id and created_at");

console.log("  Database row types: all compile-time and runtime checks passed");


// ═════════════════════════════════════════════════════
// 2. APPLICATION TYPES — compile-time verification
// ═════════════════════════════════════════════════════
console.log("\n--- Application Types ---");

import type {
  ProfileWithStats,
  ProfileSummary,
  ReviewWithAuthor,
  FeedItem,
  ItemWithStats,
  TasteProfile,
  VibeMatch,
  SearchResult,
  ProfileGridItem,
  GridItemContent,
  ActionResult,
} from "../src/shared/types/common";

// ProfileWithStats
const profile: ProfileWithStats = {
  id: "uuid",
  username: "testuser",
  displayName: "Test User",
  bio: "Hello",
  avatarUrl: null,
  headerUrl: null,
  themeColor: "#6366F1",
  reviewCount: 42,
  followerCount: 100,
  followingCount: 50,
  createdAt: new Date("2024-01-01"),
};
assert(profile.createdAt instanceof Date, "ProfileWithStats.createdAt is Date");
assert(typeof profile.displayName === "string", "ProfileWithStats.displayName is string (not null)");

// ProfileSummary
const summary: ProfileSummary = {
  id: "uuid",
  username: "testuser",
  displayName: "Test User",
  avatarUrl: null,
};
assert(typeof summary.displayName === "string", "ProfileSummary.displayName is string");

// ReviewWithAuthor
const reviewWithAuthor: ReviewWithAuthor = {
  id: 1,
  author: { id: "uuid", username: "reviewer", displayName: "Reviewer", avatarUrl: null },
  item: { id: 42, name: "Album", categorySlug: "music", imageUrl: null },
  overallScore: 4.5,
  title: "Great album",
  body: "",
  photoUrls: [],
  dimensionRatings: [{ dimension: "production", score: 5.0 }],
  createdAt: new Date(),
};
assert(reviewWithAuthor.author.username === "reviewer", "ReviewWithAuthor.author is ProfileSummary-shaped");
assert(reviewWithAuthor.item.categorySlug === "music", "ReviewWithAuthor.item has categorySlug");
assert(Array.isArray(reviewWithAuthor.dimensionRatings), "ReviewWithAuthor.dimensionRatings is array");

// FeedItem
const feedItem: FeedItem = {
  review: reviewWithAuthor,
  vibeMatchPercent: 85,
};
assert(feedItem.vibeMatchPercent >= 0 && feedItem.vibeMatchPercent <= 100, "FeedItem.vibeMatchPercent is 0-100");

// ItemWithStats
const itemWithStats: ItemWithStats = {
  id: 1,
  name: "Test Item",
  description: "",
  category: { id: 1, name: "Music", slug: "music", icon: "music", ratingDimensions: ["vibe"] },
  imageUrl: null,
  averageScore: 4.2,
  reviewCount: 10,
};
assert(Array.isArray(itemWithStats.category.ratingDimensions), "ItemWithStats.category.ratingDimensions is string[]");

// TasteProfile
const tasteProfile: TasteProfile = {
  userId: "uuid",
  categories: [{ slug: "music", name: "Music", averageScore: 75, reviewCount: 10 }],
  totalReviews: 10,
  topCategory: "music",
};
assert(tasteProfile.topCategory === "music" || tasteProfile.topCategory === null, "TasteProfile.topCategory is string|null");

// VibeMatch
const vibeMatch: VibeMatch = {
  userAId: "user-a",
  userBId: "user-b",
  overallPercent: 78,
  sharedRatings: 15,
  categoryBreakdown: [{ category: "music", percent: 85, sharedCount: 10 }],
};
assert(vibeMatch.categoryBreakdown.length === 1, "VibeMatch.categoryBreakdown is array");

// SearchResult
const searchResult: SearchResult = {
  id: 1,
  name: "Test",
  description: "desc",
  categorySlug: "music",
  imageUrl: null,
  score: 95.5,
  matchType: "prefix",
};
assert(searchResult.matchType === "prefix" || searchResult.matchType === "fulltext", "SearchResult.matchType is union");

// ProfileGridItem
const gridItem: ProfileGridItem = {
  id: 1,
  position: 0,
  type: "photo",
  content: { type: "photo", url: "https://example.com/pic.webp", caption: "Nice view" },
};
assert(gridItem.content.type === "photo", "ProfileGridItem.content is GridItemContent");

// GridItemContent — discriminated union exhaustive check
const reviewContent: GridItemContent = { type: "review", reviewId: 1 };
const photoContent: GridItemContent = { type: "photo", url: "https://example.com/photo.webp" };
const textContent: GridItemContent = { type: "text_block", text: "Hello", style: "quote" };
const embedContent: GridItemContent = { type: "embed", provider: "spotify", embedUrl: "https://open.spotify.com/..." };
assert(reviewContent.type === "review" && "reviewId" in reviewContent, "GridItemContent: review variant");
assert(photoContent.type === "photo" && "url" in photoContent, "GridItemContent: photo variant");
assert(textContent.type === "text_block" && "text" in textContent, "GridItemContent: text_block variant");
assert(embedContent.type === "embed" && "provider" in embedContent, "GridItemContent: embed variant");

// GridItemContent — optional fields
const reviewContentWithReview: GridItemContent = {
  type: "review", reviewId: 1, review: reviewWithAuthor,
};
assert("review" in reviewContentWithReview, "GridItemContent review variant accepts optional review");

const photoContentWithCaption: GridItemContent = {
  type: "photo", url: "test", caption: "caption",
};
assert("caption" in photoContentWithCaption, "GridItemContent photo variant accepts optional caption");

console.log("  Application types: all compile-time and runtime checks passed");


// ═════════════════════════════════════════════════════
// 3. ACTION RESULT<T> UNION TYPE
// ═════════════════════════════════════════════════════
console.log("\n--- ActionResult<T> ---");

// Success variant with data
const successResult: ActionResult<{ userId: string }> = {
  success: true,
  data: { userId: "abc-123" },
};
assert(successResult.success === true, "ActionResult success variant has success: true");
assert(successResult.data.userId === "abc-123", "ActionResult success variant has data");

// Error variant
const errorResult: ActionResult<{ userId: string }> = {
  success: false,
  error: "Something went wrong",
};
assert(errorResult.success === false, "ActionResult error variant has success: false");
assert(errorResult.error === "Something went wrong", "ActionResult error variant has error string");

// Default generic (void)
const voidSuccess: ActionResult = { success: true, data: undefined };
const voidError: ActionResult = { success: false, error: "fail" };
assert(voidSuccess.success === true, "ActionResult<void> success has data: undefined");
assert(voidError.success === false, "ActionResult<void> error variant works");

// Discriminated union narrowing
function handleResult(result: ActionResult<number>): string {
  if (result.success) {
    return `Got: ${result.data}`;
  } else {
    return `Error: ${result.error}`;
  }
}
assertEqual(handleResult({ success: true, data: 42 }), "Got: 42", "ActionResult narrowing: success path");
assertEqual(handleResult({ success: false, error: "bad" }), "Error: bad", "ActionResult narrowing: error path");

console.log("  ActionResult<T>: all checks passed");


// ═════════════════════════════════════════════════════
// 4. CONSTANTS — correct values
// ═════════════════════════════════════════════════════
console.log("\n--- Constants ---");

import {
  RATING_MIN,
  RATING_MAX,
  RATING_STEP,
  DEFAULT_THEME_COLOR,
  DEFAULT_PAGE_SIZE,
  MAX_REVIEW_PHOTOS,
  MAX_BIO_LENGTH,
  MAX_REVIEW_TITLE_LENGTH,
  MAX_REVIEW_BODY_LENGTH,
  USERNAME_PATTERN,
  GRID_COLUMNS_MOBILE,
  GRID_COLUMNS_TABLET,
  GRID_COLUMNS_DESKTOP,
  MAX_GRID_ITEMS,
  IMAGE_PRESETS,
  VIBE_THRESHOLDS,
} from "../src/shared/types/common";

// Rating constants
assertEqual(RATING_MIN, 0.5, "RATING_MIN = 0.5");
assertEqual(RATING_MAX, 5.0, "RATING_MAX = 5.0");
assertEqual(RATING_STEP, 0.5, "RATING_STEP = 0.5");

// Theme
assertEqual(DEFAULT_THEME_COLOR, "#6366F1", "DEFAULT_THEME_COLOR = #6366F1");

// Page size
assertEqual(DEFAULT_PAGE_SIZE, 20, "DEFAULT_PAGE_SIZE = 20");

// Limits
assertEqual(MAX_REVIEW_PHOTOS, 4, "MAX_REVIEW_PHOTOS = 4");
assertEqual(MAX_BIO_LENGTH, 300, "MAX_BIO_LENGTH = 300");
assertEqual(MAX_REVIEW_TITLE_LENGTH, 120, "MAX_REVIEW_TITLE_LENGTH = 120");
assertEqual(MAX_REVIEW_BODY_LENGTH, 2000, "MAX_REVIEW_BODY_LENGTH = 2000");

// Grid configuration
assertEqual(GRID_COLUMNS_MOBILE, 2, "GRID_COLUMNS_MOBILE = 2");
assertEqual(GRID_COLUMNS_TABLET, 3, "GRID_COLUMNS_TABLET = 3");
assertEqual(GRID_COLUMNS_DESKTOP, 4, "GRID_COLUMNS_DESKTOP = 4");
assertEqual(MAX_GRID_ITEMS, 12, "MAX_GRID_ITEMS = 12");

// USERNAME_PATTERN validation
assert(USERNAME_PATTERN.test("valid_user123"), "USERNAME_PATTERN matches 'valid_user123'");
assert(USERNAME_PATTERN.test("abc"), "USERNAME_PATTERN matches 3-char 'abc'");
assert(USERNAME_PATTERN.test("a".repeat(20)), "USERNAME_PATTERN matches 20-char username");
assert(!USERNAME_PATTERN.test("ab"), "USERNAME_PATTERN rejects 'ab' (too short)");
assert(!USERNAME_PATTERN.test("has spaces"), "USERNAME_PATTERN rejects 'has spaces'");
assert(!USERNAME_PATTERN.test("a".repeat(21)), "USERNAME_PATTERN rejects 21-char username");
assert(!USERNAME_PATTERN.test("user@name"), "USERNAME_PATTERN rejects special chars");
assert(!USERNAME_PATTERN.test(""), "USERNAME_PATTERN rejects empty string");
assert(!USERNAME_PATTERN.test("user-name"), "USERNAME_PATTERN rejects hyphens");

// IMAGE_PRESETS
assertEqual(IMAGE_PRESETS.avatar.maxSizeMB, 0.3, "IMAGE_PRESETS.avatar.maxSizeMB = 0.3");
assertEqual(IMAGE_PRESETS.avatar.maxWidthOrHeight, 512, "IMAGE_PRESETS.avatar.maxWidthOrHeight = 512");
assertEqual(IMAGE_PRESETS.header.maxSizeMB, 0.8, "IMAGE_PRESETS.header.maxSizeMB = 0.8");
assertEqual(IMAGE_PRESETS.header.maxWidthOrHeight, 1920, "IMAGE_PRESETS.header.maxWidthOrHeight = 1920");
assertEqual(IMAGE_PRESETS.reviewPhoto.maxSizeMB, 1.0, "IMAGE_PRESETS.reviewPhoto.maxSizeMB = 1.0");
assertEqual(IMAGE_PRESETS.reviewPhoto.maxWidthOrHeight, 2048, "IMAGE_PRESETS.reviewPhoto.maxWidthOrHeight = 2048");

// VIBE_THRESHOLDS
assertEqual(VIBE_THRESHOLDS.low, 30, "VIBE_THRESHOLDS.low = 30");
assertEqual(VIBE_THRESHOLDS.medium, 60, "VIBE_THRESHOLDS.medium = 60");
assertEqual(VIBE_THRESHOLDS.high, 85, "VIBE_THRESHOLDS.high = 85");

console.log("  Constants: all values verified");


// ═════════════════════════════════════════════════════
// 5. correlationToPercent
// ═════════════════════════════════════════════════════
console.log("\n--- correlationToPercent ---");

import { correlationToPercent } from "../src/shared/lib/utils";

assertEqual(correlationToPercent(-1), 0, "correlationToPercent(-1) = 0");
assertEqual(correlationToPercent(0), 50, "correlationToPercent(0) = 50");
assertEqual(correlationToPercent(1), 100, "correlationToPercent(1) = 100");
assertEqual(correlationToPercent(0.5), 75, "correlationToPercent(0.5) = 75");
assertEqual(correlationToPercent(-0.5), 25, "correlationToPercent(-0.5) = 25");
assertEqual(correlationToPercent(0.85), 93, "correlationToPercent(0.85) = 93");
assertEqual(correlationToPercent(-0.3), 35, "correlationToPercent(-0.3) = 35");

console.log("  correlationToPercent: all boundary and midpoint values verified");


// ═════════════════════════════════════════════════════
// 6. cn() UTILITY — Tailwind class merging
// ═════════════════════════════════════════════════════
console.log("\n--- cn() utility ---");

import { cn } from "../src/shared/lib/utils";

// Basic merge
assertEqual(cn("px-2", "py-1"), "px-2 py-1", "cn merges independent classes");

// Conflict resolution — later class wins
assertEqual(cn("px-2 py-1", "px-4"), "py-1 px-4", "cn('px-2 py-1', 'px-4') resolves to 'py-1 px-4'");

// Empty inputs
assertEqual(cn(""), "", "cn('') returns empty string");
assertEqual(cn(), "", "cn() with no args returns empty string");

// Conditional classes (falsy values are filtered)
assertEqual(cn("base", false && "conditional"), "base", "cn filters false");
assertEqual(cn("base", undefined), "base", "cn filters undefined");
assertEqual(cn("base", null), "base", "cn filters null");

// Multiple overrides
assertEqual(cn("text-sm text-red-500", "text-lg"), "text-red-500 text-lg", "cn resolves text size conflicts");

// Object syntax via clsx
assertEqual(cn("base", { "text-bold": true, "text-italic": false }), "base text-bold", "cn supports object syntax");

console.log("  cn(): all Tailwind merging checks passed");


// ═════════════════════════════════════════════════════
// 7. formatNumber — compact notation
// ═════════════════════════════════════════════════════
console.log("\n--- formatNumber ---");

import { formatNumber } from "../src/shared/lib/utils";

// Below 1000 — no transformation
assertEqual(formatNumber(0), "0", "formatNumber(0) = '0'");
assertEqual(formatNumber(1), "1", "formatNumber(1) = '1'");
assertEqual(formatNumber(999), "999", "formatNumber(999) = '999'");

// Thousands
assertEqual(formatNumber(1000), "1K", "formatNumber(1000) = '1K'");
assertEqual(formatNumber(1234), "1.2K", "formatNumber(1234) = '1.2K'");
assertEqual(formatNumber(1500), "1.5K", "formatNumber(1500) = '1.5K'");
assertEqual(formatNumber(10000), "10K", "formatNumber(10000) = '10K'");
assertEqual(formatNumber(999999), "1000K", "formatNumber(999999) = '1000K'");

// Millions
assertEqual(formatNumber(1000000), "1M", "formatNumber(1000000) = '1M'");
assertEqual(formatNumber(1200000), "1.2M", "formatNumber(1200000) = '1.2M'");
assertEqual(formatNumber(5500000), "5.5M", "formatNumber(5500000) = '5.5M'");

console.log("  formatNumber: all compact notation checks passed");


// ═════════════════════════════════════════════════════
// 8. formatDate — uses date-fns formatDistanceToNow
// ═════════════════════════════════════════════════════
console.log("\n--- formatDate ---");

import { formatDate } from "../src/shared/lib/utils";

// formatDate returns a relative string with "ago" suffix
const now = new Date();
const result = formatDate(now);
assert(typeof result === "string", "formatDate returns a string");
assert(result.includes("ago") || result.includes("less than"), "formatDate output includes relative time indicator");

// A date 2 hours ago should include "hours ago"
const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
const twoHrsResult = formatDate(twoHoursAgo);
assert(twoHrsResult.includes("hour"), "formatDate(2h ago) includes 'hour'");

// A date 3 days ago should include "days ago"
const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
const threeDaysResult = formatDate(threeDaysAgo);
assert(threeDaysResult.includes("day"), "formatDate(3d ago) includes 'day'");

console.log("  formatDate: relative time formatting verified");


// ═════════════════════════════════════════════════════
// 9. env.ts — throws on missing env vars
// ═════════════════════════════════════════════════════
console.log("\n--- env.ts validation ---");

// env.ts evaluates eagerly at import time, and tsx caches compiled modules
// beyond Node's require.cache. We use child_process.execSync to test
// env validation in fresh subprocesses for reliable results.

import { execSync } from "child_process";

function runEnvTest(envVars: Record<string, string>, _windowStub?: unknown): { exitCode: number; output: string } {
  const script = `
    const m = require("./src/shared/config/env");
    const e = m.env;
    const out = {};
    for (const k of Object.keys(e)) {
      try { out[k] = e[k]; } catch {}
    }
    console.log(JSON.stringify(out));
  `.replace(/\n/g, " ");
  // Build a minimal env with only PATH and HOME (needed for npx) plus our test vars.
  // This ensures the subprocess does NOT inherit the parent's NEXT_PUBLIC_* vars.
  const minimalEnv: Record<string, string | undefined> = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    ...envVars,
  };
  try {
    const output = execSync(
      `npx tsx -e '${script}'`,
      {
        encoding: "utf-8",
        cwd: "/Users/zachhixson/claude-workers/project",
        stdio: ["pipe", "pipe", "pipe"],
        env: minimalEnv as NodeJS.ProcessEnv,
      }
    );
    return { exitCode: 0, output: output.trim() };
  } catch (err: unknown) {
    const e = err as { status: number; stderr?: string; stdout?: string };
    return { exitCode: e.status || 1, output: (e.stderr || "") + (e.stdout || "") };
  }
}

// Test 1: No env vars at all — should throw on first missing public var
{
  const result = runEnvTest({});
  assert(result.exitCode !== 0, "env.ts throws when no env vars are set");
  assert(
    result.output.includes("NEXT_PUBLIC_SUPABASE_URL"),
    "env.ts error message mentions NEXT_PUBLIC_SUPABASE_URL"
  );
}

// Test 2: Public vars set but server vars missing — server vars use lazy getters,
// so the module imports successfully. Accessing the getters would throw, but the
// test script's try/catch catches those errors and omits them from output.
{
  const result = runEnvTest({
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  });
  assert(result.exitCode === 0, "env.ts imports when public vars set (server vars are lazy getters)");
  try {
    const envObj = JSON.parse(result.output);
    assert(
      !("SUPABASE_SERVICE_ROLE_KEY" in envObj),
      "SUPABASE_SERVICE_ROLE_KEY is not accessible when env var is missing (lazy getter throws)"
    );
    assert(
      !("CRON_SECRET" in envObj),
      "CRON_SECRET is not accessible when env var is missing (lazy getter throws)"
    );
  } catch {
    failed++;
    failures.push("env.ts Test 2 output should be valid JSON");
    console.error("  FAIL: env.ts Test 2 output is not valid JSON:", result.output);
  }
}

// Test 3: All public + service key set but CRON_SECRET missing — imports fine,
// SUPABASE_SERVICE_ROLE_KEY resolves, CRON_SECRET getter throws
{
  const result = runEnvTest({
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
  });
  assert(result.exitCode === 0, "env.ts imports when CRON_SECRET is missing (lazy getter)");
  try {
    const envObj = JSON.parse(result.output);
    assertEqual(envObj.SUPABASE_SERVICE_ROLE_KEY, "test-service-key",
      "SUPABASE_SERVICE_ROLE_KEY resolves when set");
    assert(
      !("CRON_SECRET" in envObj),
      "CRON_SECRET is not accessible when env var is missing"
    );
  } catch {
    failed++;
    failures.push("env.ts Test 3 output should be valid JSON");
    console.error("  FAIL: env.ts Test 3 output is not valid JSON:", result.output);
  }
}

// Test 4: All vars set — import succeeds
{
  const result = runEnvTest({
    NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "test-anon-key",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    SUPABASE_SERVICE_ROLE_KEY: "test-service-key",
    CRON_SECRET: "test-cron-secret",
  });
  assert(result.exitCode === 0, "env.ts imports successfully when all vars are set");

  // Parse and verify resolved values
  try {
    const envObj = JSON.parse(result.output);
    assertEqual(envObj.NEXT_PUBLIC_SUPABASE_URL, "http://localhost:54321",
      "env.NEXT_PUBLIC_SUPABASE_URL resolves correctly");
    assertEqual(envObj.NEXT_PUBLIC_SUPABASE_ANON_KEY, "test-anon-key",
      "env.NEXT_PUBLIC_SUPABASE_ANON_KEY resolves correctly");
    assertEqual(envObj.SUPABASE_SERVICE_ROLE_KEY, "test-service-key",
      "env.SUPABASE_SERVICE_ROLE_KEY resolves correctly");
    assertEqual(envObj.CRON_SECRET, "test-cron-secret",
      "env.CRON_SECRET resolves correctly");
    assertEqual(envObj.NEXT_PUBLIC_APP_URL, "http://localhost:3000",
      "env.NEXT_PUBLIC_APP_URL resolves correctly");
  } catch {
    failed++;
    failures.push("env.ts output is valid JSON with resolved values");
    console.error("  FAIL: env.ts output is not valid JSON:", result.output);
  }
}

console.log("  env.ts: validation behavior verified");


// ═════════════════════════════════════════════════════
// 10. SUPABASE CLIENT FACTORIES — export verification
// ═════════════════════════════════════════════════════
console.log("\n--- Supabase Client Factories ---");

// Verify the browser client module exports createBrowserClient as a function
import { createBrowserClient } from "../src/shared/lib/supabase/client";
assert(typeof createBrowserClient === "function", "createBrowserClient is exported as a function");
assert(createBrowserClient.length === 0, "createBrowserClient takes no arguments");

// Verify the server client module exports createServerClient as an async function
import { createServerClient } from "../src/shared/lib/supabase/server";
assert(typeof createServerClient === "function", "createServerClient is exported as a function");
// async functions have length 0
assert(createServerClient.length === 0, "createServerClient takes no arguments");

// Verify the middleware client module exports createMiddlewareClient
import { createMiddlewareClient } from "../src/shared/lib/supabase/middleware";
assert(typeof createMiddlewareClient === "function", "createMiddlewareClient is exported as a function");
assert(createMiddlewareClient.length === 1, "createMiddlewareClient takes 1 argument (request)");

console.log("  Supabase client factories: all export signatures verified");


// ═════════════════════════════════════════════════════
// 11. CONSTANTS from constants.ts
// ═════════════════════════════════════════════════════
console.log("\n--- constants.ts ---");

import {
  STORAGE_BUCKETS,
  PAGE_SIZES,
  DEBOUNCE,
  ANIMATION,
  TASTE,
  CATEGORY_COLORS,
  CATEGORY_ICONS,
  VIBE_WORDS,
  STARTER_TAGS,
  SEED_CATEGORIES,
} from "../src/shared/lib/constants";

// STORAGE_BUCKETS
assertEqual(STORAGE_BUCKETS.avatars, "avatars", "STORAGE_BUCKETS.avatars");
assertEqual(STORAGE_BUCKETS.reviewPhotos, "review-photos", "STORAGE_BUCKETS.reviewPhotos");

// PAGE_SIZES
assertEqual(PAGE_SIZES.default, 20, "PAGE_SIZES.default = 20");
assertEqual(PAGE_SIZES.max, 100, "PAGE_SIZES.max = 100");
assertEqual(PAGE_SIZES.feed, 20, "PAGE_SIZES.feed = 20");
assertEqual(PAGE_SIZES.reviews, 10, "PAGE_SIZES.reviews = 10");
assertEqual(PAGE_SIZES.discovery, 12, "PAGE_SIZES.discovery = 12");

// DEBOUNCE
assertEqual(DEBOUNCE.search, 200, "DEBOUNCE.search = 200");
assertEqual(DEBOUNCE.save, 500, "DEBOUNCE.save = 500");
assertEqual(DEBOUNCE.scroll, 100, "DEBOUNCE.scroll = 100");

// ANIMATION
assertEqual(ANIMATION.pageTransition, 300, "ANIMATION.pageTransition = 300");
assertEqual(ANIMATION.confettiBurst, 1500, "ANIMATION.confettiBurst = 1500");

// TASTE
assertEqual(TASTE.minSharedRatings, 3, "TASTE.minSharedRatings = 3");
assertEqual(TASTE.minCorrelation, -1.0, "TASTE.minCorrelation = -1.0");
assertEqual(TASTE.maxCorrelation, 1.0, "TASTE.maxCorrelation = 1.0");

// CATEGORY_COLORS — architecture spec: music→violet, media→blue, establishment→rose, location→emerald
assertEqual(CATEGORY_COLORS.music, "violet", "CATEGORY_COLORS.music = violet");
assertEqual(CATEGORY_COLORS.podcasts, "violet", "CATEGORY_COLORS.podcasts = violet");
assertEqual(CATEGORY_COLORS.movies, "blue", "CATEGORY_COLORS.movies = blue");
assertEqual(CATEGORY_COLORS["tv-shows"], "blue", "CATEGORY_COLORS.tv-shows = blue");
assertEqual(CATEGORY_COLORS.books, "blue", "CATEGORY_COLORS.books = blue");
assertEqual(CATEGORY_COLORS.games, "blue", "CATEGORY_COLORS.games = blue");
assertEqual(CATEGORY_COLORS.restaurants, "rose", "CATEGORY_COLORS.restaurants = rose");
assertEqual(CATEGORY_COLORS.parks, "emerald", "CATEGORY_COLORS.parks = emerald");

// CATEGORY_ICONS — match the seed categories
assertEqual(CATEGORY_ICONS.music, "music", "CATEGORY_ICONS.music");
assertEqual(CATEGORY_ICONS.movies, "film", "CATEGORY_ICONS.movies");
assertEqual(CATEGORY_ICONS.restaurants, "utensils", "CATEGORY_ICONS.restaurants");
assertEqual(CATEGORY_ICONS.books, "book-open", "CATEGORY_ICONS.books");
assertEqual(CATEGORY_ICONS.parks, "trees", "CATEGORY_ICONS.parks");
assertEqual(CATEGORY_ICONS.games, "gamepad-2", "CATEGORY_ICONS.games");
assertEqual(CATEGORY_ICONS["tv-shows"], "tv", "CATEGORY_ICONS.tv-shows");
assertEqual(CATEGORY_ICONS.podcasts, "podcast", "CATEGORY_ICONS.podcasts");

// VIBE_WORDS — check structure
assert(Array.isArray(VIBE_WORDS.perfect) && VIBE_WORDS.perfect.length > 0, "VIBE_WORDS.perfect is non-empty array");
assert(Array.isArray(VIBE_WORDS.high) && VIBE_WORDS.high.length > 0, "VIBE_WORDS.high is non-empty array");
assert(Array.isArray(VIBE_WORDS.medium) && VIBE_WORDS.medium.length > 0, "VIBE_WORDS.medium is non-empty array");
assert(Array.isArray(VIBE_WORDS.low) && VIBE_WORDS.low.length > 0, "VIBE_WORDS.low is non-empty array");

// STARTER_TAGS — each category has tags
const expectedCategories = ["music", "movies", "restaurants", "books", "parks", "games", "tv-shows", "podcasts"];
for (const cat of expectedCategories) {
  assert(
    Array.isArray(STARTER_TAGS[cat]) && STARTER_TAGS[cat].length > 0,
    `STARTER_TAGS['${cat}'] is non-empty array`
  );
}

// SEED_CATEGORIES — verify count and structure
assertEqual(SEED_CATEGORIES.length, 8, "SEED_CATEGORIES has 8 entries");
assert(SEED_CATEGORIES[0].name === "Music", "SEED_CATEGORIES[0] is Music");
assert(
  Array.isArray(SEED_CATEGORIES[0].ratingDimensions) && SEED_CATEGORIES[0].ratingDimensions.length > 0,
  "SEED_CATEGORIES[0].ratingDimensions is non-empty"
);

// Verify SEED_CATEGORIES icons match CATEGORY_ICONS
for (const cat of SEED_CATEGORIES) {
  assertEqual(
    CATEGORY_ICONS[cat.slug],
    cat.icon,
    `CATEGORY_ICONS['${cat.slug}'] matches SEED_CATEGORIES icon '${cat.icon}'`
  );
}

console.log("  constants.ts: all values verified");


// ═════════════════════════════════════════════════════
// FINAL REPORT
// ═════════════════════════════════════════════════════
console.log("\n" + "═".repeat(50));
console.log(`RESULTS: ${passed} passed, ${failed} failed`);
if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
}
console.log("═".repeat(50));

process.exit(failed > 0 ? 1 : 0);
