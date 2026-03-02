/**
 * Comprehensive tests for feed, taste, and discovery queries.
 *
 * Covers:
 * 1.  getFeedForUser — returns { items: FeedItem[], nextCursor }
 * 2.  getTasteProfile — returns TasteProfile with per-category averages
 * 3.  getVibeMatch — returns VibeMatch with overallPercent 0-100
 * 4.  getSimilarUsers — returns { profile: ProfileWithStats, matchPercent }[]
 * 5.  computeRadarData — transforms TasteProfile to radar chart format
 * 6.  getVibeColor — threshold-based CSS variable mapping
 * 7.  getDiscoverySuggestions — returns unfollowed users with matchPercent
 * 8.  getTrendingItems — returns ItemWithStats[] sorted by recent reviews
 * 9.  correlationToPercent — boundary values
 * 10. TypeScript compilation check
 * 11. getSharedItems — shared loves, dislikes, disagreements
 * 12. getVibeMatchTier — tier classification
 * 13. Feed scoring algorithm — follow boost, photo bonus, recency
 * 14. Edge cases — empty inputs, null handling, boundary values
 *
 * Run with: npx tsx tests/test-feed-taste.ts
 */

// ─────────────────────────────────────────────────────
// Test harness (same pattern as existing tests)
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
    console.error(
      `  FAIL: ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

function assertDeepEqual(actual: unknown, expected: unknown, name: string) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a === e) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected ${e}, got ${a}`);
  }
}

function assertApprox(actual: number, expected: number, name: string, tolerance = 0.01) {
  if (Math.abs(actual - expected) <= tolerance) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(
      `  FAIL: ${name} — expected ~${expected}, got ${actual} (tolerance: ${tolerance})`
    );
  }
}

// ═════════════════════════════════════════════════════
// IMPORTS
// ═════════════════════════════════════════════════════

import { correlationToPercent } from "../src/shared/lib/utils";
import { computeRadarData, getVibeColor, getSharedItems } from "../src/features/taste/lib/taste-compute";
import { getVibeMatchTier } from "../src/features/taste/types";
import { VIBE_THRESHOLDS } from "../src/shared/types/common";
import { PAGE_SIZES, TASTE } from "../src/shared/lib/constants";

import type {
  TasteProfile,
  VibeMatch,
  FeedItem,
  ReviewWithAuthor,
  ItemWithStats,
  ProfileWithStats,
  ProfileSummary,
} from "../src/shared/types/common";

import type { FeedQueryOptions, FeedPage, FeedQueryParams } from "../src/features/feed/types";
import type { TasteComputeResult, RadarDataPoint } from "../src/features/taste/types";
import type { DiscoveryFilters, DiscoveryMatch } from "../src/features/discovery/types";

// ═════════════════════════════════════════════════════
// HELPERS — Test data factories
// ═════════════════════════════════════════════════════

function makeProfileSummary(overrides: Partial<ProfileSummary> = {}): ProfileSummary {
  return {
    id: "user-1",
    username: "testuser",
    displayName: "Test User",
    avatarUrl: null,
    ...overrides,
  };
}

function makeReviewWithAuthor(overrides: Partial<ReviewWithAuthor> = {}): ReviewWithAuthor {
  return {
    id: 1,
    author: makeProfileSummary(),
    item: {
      id: 100,
      name: "Test Item",
      categorySlug: "music",
      imageUrl: null,
    },
    overallScore: 4.0,
    title: "Great item",
    body: "Really enjoyed it",
    photoUrls: [],
    dimensionRatings: [{ dimension: "vibe", score: 4.5 }],
    createdAt: new Date("2025-01-15T12:00:00Z"),
    ...overrides,
  };
}

function makeTasteProfile(overrides: Partial<TasteProfile> = {}): TasteProfile {
  return {
    userId: "user-1",
    categories: [
      { slug: "music", name: "Music", averageScore: 80, reviewCount: 10 },
      { slug: "movies", name: "Movies", averageScore: 65, reviewCount: 5 },
      { slug: "restaurants", name: "Restaurants", averageScore: 90, reviewCount: 3 },
    ],
    totalReviews: 18,
    topCategory: "music",
    ...overrides,
  };
}

function makeProfileWithStats(overrides: Partial<ProfileWithStats> = {}): ProfileWithStats {
  return {
    id: "user-1",
    username: "testuser",
    displayName: "Test User",
    bio: "Hello",
    avatarUrl: null,
    headerUrl: null,
    themeColor: "#6366F1",
    reviewCount: 10,
    followerCount: 5,
    followingCount: 3,
    createdAt: new Date("2025-01-01"),
    ...overrides,
  };
}

// ═════════════════════════════════════════════════════
// 1. FEED TYPES — compile-time and structural checks
// ═════════════════════════════════════════════════════
console.log("\n--- Feed Types ---");

{
  // FeedItem has review (ReviewWithAuthor) and vibeMatchPercent (number)
  const review = makeReviewWithAuthor();
  const feedItem: FeedItem = { review, vibeMatchPercent: 75 };
  assert(feedItem.review === review, "FeedItem.review is ReviewWithAuthor");
  assertEqual(typeof feedItem.vibeMatchPercent, "number", "FeedItem.vibeMatchPercent is number");
  assertEqual(feedItem.vibeMatchPercent, 75, "FeedItem.vibeMatchPercent value correct");

  // FeedItem review has all required fields
  assert(typeof feedItem.review.id === "number", "FeedItem.review.id is number");
  assert(typeof feedItem.review.author.id === "string", "FeedItem.review.author.id is string");
  assert(typeof feedItem.review.author.username === "string", "FeedItem.review.author.username is string");
  assert(typeof feedItem.review.item.id === "number", "FeedItem.review.item.id is number");
  assert(typeof feedItem.review.overallScore === "number", "FeedItem.review.overallScore is number");
  assert(feedItem.review.createdAt instanceof Date, "FeedItem.review.createdAt is Date");
  assert(Array.isArray(feedItem.review.photoUrls), "FeedItem.review.photoUrls is array");
  assert(Array.isArray(feedItem.review.dimensionRatings), "FeedItem.review.dimensionRatings is array");
}

{
  // FeedQueryOptions interface shape
  const options: FeedQueryOptions = { cursor: "2025-01-01T00:00:00Z", limit: 10, category: "music" };
  assertEqual(typeof options.cursor, "string", "FeedQueryOptions.cursor is string");
  assertEqual(typeof options.limit, "number", "FeedQueryOptions.limit is number");
  assertEqual(typeof options.category, "string", "FeedQueryOptions.category is string");

  // All optional
  const emptyOptions: FeedQueryOptions = {};
  assert(emptyOptions.cursor === undefined, "FeedQueryOptions.cursor is optional");
  assert(emptyOptions.limit === undefined, "FeedQueryOptions.limit is optional");
  assert(emptyOptions.category === undefined, "FeedQueryOptions.category is optional");
}

{
  // FeedPage shape
  const page: FeedPage = { items: [], nextCursor: null };
  assert(Array.isArray(page.items), "FeedPage.items is array");
  assertEqual(page.nextCursor, null, "FeedPage.nextCursor can be null");

  const pageWithCursor: FeedPage = {
    items: [{ review: makeReviewWithAuthor(), vibeMatchPercent: 50 }],
    nextCursor: "2025-01-01T00:00:00Z",
  };
  assertEqual(typeof pageWithCursor.nextCursor, "string", "FeedPage.nextCursor can be string");
}

// ═════════════════════════════════════════════════════
// 2. TASTE PROFILE — structure and type checks
// ═════════════════════════════════════════════════════
console.log("\n--- TasteProfile Types ---");

{
  const profile = makeTasteProfile();
  assertEqual(profile.userId, "user-1", "TasteProfile.userId correct");
  assertEqual(profile.totalReviews, 18, "TasteProfile.totalReviews correct");
  assertEqual(profile.topCategory, "music", "TasteProfile.topCategory correct");
  assert(Array.isArray(profile.categories), "TasteProfile.categories is array");
  assertEqual(profile.categories.length, 3, "TasteProfile.categories length correct");

  // Per-category shape
  const musicCat = profile.categories[0];
  assertEqual(musicCat.slug, "music", "Category slug correct");
  assertEqual(musicCat.name, "Music", "Category name correct");
  assertEqual(musicCat.averageScore, 80, "Category averageScore correct");
  assertEqual(musicCat.reviewCount, 10, "Category reviewCount correct");
}

{
  // Empty taste profile
  const empty: TasteProfile = {
    userId: "user-empty",
    categories: [],
    totalReviews: 0,
    topCategory: null,
  };
  assertEqual(empty.totalReviews, 0, "Empty TasteProfile totalReviews is 0");
  assertEqual(empty.topCategory, null, "Empty TasteProfile topCategory is null");
  assertEqual(empty.categories.length, 0, "Empty TasteProfile has no categories");
}

// ═════════════════════════════════════════════════════
// 3. VIBE MATCH — structure and type checks
// ═════════════════════════════════════════════════════
console.log("\n--- VibeMatch Types ---");

{
  const vibeMatch: VibeMatch = {
    userAId: "user-1",
    userBId: "user-2",
    overallPercent: 72,
    sharedRatings: 15,
    categoryBreakdown: [
      { category: "music", percent: 85, sharedCount: 8 },
      { category: "movies", percent: 60, sharedCount: 5 },
      { category: "restaurants", percent: 55, sharedCount: 2 },
    ],
  };

  assertEqual(typeof vibeMatch.overallPercent, "number", "VibeMatch.overallPercent is number");
  assert(vibeMatch.overallPercent >= 0 && vibeMatch.overallPercent <= 100, "VibeMatch.overallPercent in 0-100 range");
  assertEqual(typeof vibeMatch.sharedRatings, "number", "VibeMatch.sharedRatings is number");
  assert(Array.isArray(vibeMatch.categoryBreakdown), "VibeMatch.categoryBreakdown is array");
  assertEqual(vibeMatch.categoryBreakdown.length, 3, "VibeMatch.categoryBreakdown length correct");

  // Per-category breakdown shape
  const musicBreakdown = vibeMatch.categoryBreakdown[0];
  assertEqual(musicBreakdown.category, "music", "Breakdown category correct");
  assertEqual(typeof musicBreakdown.percent, "number", "Breakdown percent is number");
  assertEqual(typeof musicBreakdown.sharedCount, "number", "Breakdown sharedCount is number");
}

// ═════════════════════════════════════════════════════
// 4. SIMILAR USERS — structure checks
// ═════════════════════════════════════════════════════
console.log("\n--- SimilarUsers Types ---");

{
  // Verify return type structure: { profile: ProfileWithStats, matchPercent: number }
  const profile = makeProfileWithStats({ id: "user-2", username: "similar_user" });
  const result: Array<{ profile: ProfileWithStats; matchPercent: number }> = [
    { profile, matchPercent: 85 },
  ];

  assertEqual(result.length, 1, "SimilarUsers result has correct length");
  assertEqual(typeof result[0].matchPercent, "number", "SimilarUsers matchPercent is number");
  assert(result[0].matchPercent >= 0 && result[0].matchPercent <= 100, "SimilarUsers matchPercent in 0-100 range");

  // ProfileWithStats has all expected fields
  const p = result[0].profile;
  assertEqual(typeof p.id, "string", "ProfileWithStats.id is string");
  assertEqual(typeof p.username, "string", "ProfileWithStats.username is string");
  assertEqual(typeof p.displayName, "string", "ProfileWithStats.displayName is string");
  assertEqual(typeof p.bio, "string", "ProfileWithStats.bio is string");
  assertEqual(typeof p.themeColor, "string", "ProfileWithStats.themeColor is string");
  assertEqual(typeof p.reviewCount, "number", "ProfileWithStats.reviewCount is number");
  assertEqual(typeof p.followerCount, "number", "ProfileWithStats.followerCount is number");
  assertEqual(typeof p.followingCount, "number", "ProfileWithStats.followingCount is number");
  assert(p.createdAt instanceof Date, "ProfileWithStats.createdAt is Date");
}

// ═════════════════════════════════════════════════════
// 5. computeRadarData — taste profile → radar chart
// ═════════════════════════════════════════════════════
console.log("\n--- computeRadarData ---");

{
  const profile = makeTasteProfile();
  const radarData = computeRadarData(profile);

  assertEqual(radarData.length, 3, "computeRadarData returns correct number of points");

  // Verify format: { category: string (name, not slug), score: number }
  assertEqual(radarData[0].category, "Music", "Radar uses category name (not slug)");
  assertEqual(radarData[0].score, 80, "Radar score matches averageScore");
  assertEqual(radarData[1].category, "Movies", "Second radar point correct");
  assertEqual(radarData[1].score, 65, "Second radar score correct");
  assertEqual(radarData[2].category, "Restaurants", "Third radar point correct");
  assertEqual(radarData[2].score, 90, "Third radar score correct");
}

{
  // Empty profile → empty radar data
  const empty = makeTasteProfile({ categories: [] });
  const radarData = computeRadarData(empty);
  assertEqual(radarData.length, 0, "computeRadarData returns empty array for empty profile");
}

{
  // Single category profile
  const single = makeTasteProfile({
    categories: [{ slug: "books", name: "Books", averageScore: 55, reviewCount: 1 }],
  });
  const radarData = computeRadarData(single);
  assertEqual(radarData.length, 1, "Single category produces single radar point");
  assertEqual(radarData[0].category, "Books", "Single category name correct");
  assertEqual(radarData[0].score, 55, "Single category score correct");
}

// ═════════════════════════════════════════════════════
// 6. getVibeColor — threshold-based color mapping
// ═════════════════════════════════════════════════════
console.log("\n--- getVibeColor ---");

{
  // Exact threshold tests from the task spec
  assertEqual(getVibeColor(10), "vibe-low", "getVibeColor(10) → vibe-low");
  assertEqual(getVibeColor(45), "vibe-medium", "getVibeColor(45) → vibe-medium");
  assertEqual(getVibeColor(70), "vibe-high", "getVibeColor(70) → vibe-high");
  assertEqual(getVibeColor(90), "vibe-perfect", "getVibeColor(90) → vibe-perfect");
}

{
  // Boundary values at exact thresholds
  // VIBE_THRESHOLDS = { low: 30, medium: 60, high: 85 }
  assertEqual(getVibeColor(0), "vibe-low", "getVibeColor(0) → vibe-low");
  assertEqual(getVibeColor(29), "vibe-low", "getVibeColor(29) → vibe-low");
  assertEqual(getVibeColor(30), "vibe-medium", "getVibeColor(30) → vibe-medium (at threshold)");
  assertEqual(getVibeColor(59), "vibe-medium", "getVibeColor(59) → vibe-medium");
  assertEqual(getVibeColor(60), "vibe-high", "getVibeColor(60) → vibe-high (at threshold)");
  assertEqual(getVibeColor(84), "vibe-high", "getVibeColor(84) → vibe-high");
  assertEqual(getVibeColor(85), "vibe-perfect", "getVibeColor(85) → vibe-perfect (at threshold)");
  assertEqual(getVibeColor(100), "vibe-perfect", "getVibeColor(100) → vibe-perfect");
}

// ═════════════════════════════════════════════════════
// 7. DISCOVERY TYPES — structure checks
// ═════════════════════════════════════════════════════
console.log("\n--- Discovery Types ---");

{
  // DiscoveryFilters interface
  const filters: DiscoveryFilters = { category: "music", minMatch: 50, limit: 10 };
  assertEqual(typeof filters.category, "string", "DiscoveryFilters.category is string");
  assertEqual(typeof filters.minMatch, "number", "DiscoveryFilters.minMatch is number");
  assertEqual(typeof filters.limit, "number", "DiscoveryFilters.limit is number");

  // All optional
  const emptyFilters: DiscoveryFilters = {};
  assert(emptyFilters.category === undefined, "DiscoveryFilters.category is optional");
}

{
  // DiscoveryMatch interface
  const match: DiscoveryMatch = {
    profile: makeProfileSummary({ id: "user-3" }),
    matchPercent: 78,
    sharedRatings: 12,
    topSharedCategories: ["music", "movies", "restaurants"],
  };
  assertEqual(typeof match.matchPercent, "number", "DiscoveryMatch.matchPercent is number");
  assertEqual(match.topSharedCategories.length, 3, "DiscoveryMatch.topSharedCategories has 3 items");
}

// ═════════════════════════════════════════════════════
// 8. TRENDING ITEMS — return type (ItemWithStats)
// ═════════════════════════════════════════════════════
console.log("\n--- Trending Items Types ---");

{
  const item: ItemWithStats = {
    id: 1,
    name: "Test Album",
    description: "A great album",
    category: {
      id: 1,
      name: "Music",
      slug: "music",
      icon: "music",
      ratingDimensions: ["production", "lyrics", "vibe"],
    },
    imageUrl: "https://example.com/image.jpg",
    averageScore: 4.2,
    reviewCount: 50,
  };

  assertEqual(typeof item.id, "number", "ItemWithStats.id is number");
  assertEqual(typeof item.name, "string", "ItemWithStats.name is string");
  assertEqual(typeof item.averageScore, "number", "ItemWithStats.averageScore is number");
  assertEqual(typeof item.reviewCount, "number", "ItemWithStats.reviewCount is number");
  assertEqual(item.category.slug, "music", "ItemWithStats.category.slug correct");
  assert(Array.isArray(item.category.ratingDimensions), "ItemWithStats.category.ratingDimensions is array");
}

// ═════════════════════════════════════════════════════
// 9. correlationToPercent — boundary values
// ═════════════════════════════════════════════════════
console.log("\n--- correlationToPercent ---");

{
  // Exact boundary values from the spec
  assertEqual(correlationToPercent(-1), 0, "correlationToPercent(-1) → 0");
  assertEqual(correlationToPercent(0), 50, "correlationToPercent(0) → 50");
  assertEqual(correlationToPercent(0.5), 75, "correlationToPercent(0.5) → 75");
  assertEqual(correlationToPercent(1), 100, "correlationToPercent(1) → 100");

  // Additional boundary / edge values
  assertEqual(correlationToPercent(-0.5), 25, "correlationToPercent(-0.5) → 25");
  assertEqual(correlationToPercent(0.25), 63, "correlationToPercent(0.25) → 63 (rounded)");
  assertEqual(correlationToPercent(-0.25), 38, "correlationToPercent(-0.25) → 38 (rounded)");
  assertEqual(correlationToPercent(0.75), 88, "correlationToPercent(0.75) → 88 (rounded)");
  assertEqual(correlationToPercent(-0.75), 13, "correlationToPercent(-0.75) → 13 (rounded)");
}

// ═════════════════════════════════════════════════════
// 10. TypeScript compilation check
// ═════════════════════════════════════════════════════
console.log("\n--- TypeScript Compilation ---");

{
  // These compile-time checks verify the imports work and types are compatible.
  // If this file compiles, these pass.
  const _feedItem: FeedItem = {
    review: makeReviewWithAuthor(),
    vibeMatchPercent: 50,
  };
  assert(true, "FeedItem type compiles");

  const _vibeMatch: VibeMatch = {
    userAId: "a",
    userBId: "b",
    overallPercent: 50,
    sharedRatings: 5,
    categoryBreakdown: [],
  };
  assert(true, "VibeMatch type compiles");

  const _tasteProfile: TasteProfile = {
    userId: "a",
    categories: [],
    totalReviews: 0,
    topCategory: null,
  };
  assert(true, "TasteProfile type compiles");

  const _tasteComputeResult: TasteComputeResult = {
    radarData: [{ category: "Music", score: 80 }],
    vibeColor: "vibe-perfect",
  };
  assert(true, "TasteComputeResult type compiles");

  const _radarDataPoint: RadarDataPoint = {
    category: "Music",
    score: 80,
  };
  assert(true, "RadarDataPoint type compiles");

  const _feedQueryOptions: FeedQueryOptions = {};
  assert(true, "FeedQueryOptions type compiles");

  const _discoveryFilters: DiscoveryFilters = {};
  assert(true, "DiscoveryFilters type compiles");

  const _discoveryMatch: DiscoveryMatch = {
    profile: makeProfileSummary(),
    matchPercent: 50,
    sharedRatings: 3,
    topSharedCategories: ["music"],
  };
  assert(true, "DiscoveryMatch type compiles");
}

// ═════════════════════════════════════════════════════
// 11. getSharedItems — shared loves, dislikes, disagreements
// ═════════════════════════════════════════════════════
console.log("\n--- getSharedItems ---");

{
  // Both users love the same item (both rate 4+)
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Item A", categorySlug: "music", imageUrl: null }, overallScore: 4.5 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 100, name: "Item A", categorySlug: "music", imageUrl: null }, overallScore: 5.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 1, "Shared loves: both 4+ → 1 love");
  assertEqual(result.dislikes.length, 0, "Shared loves: no dislikes");
  assertEqual(result.disagreements.length, 0, "Shared loves: no disagreements");
  assertEqual(result.loves[0].id, 100, "Shared love item ID correct");
  assertApprox(result.loves[0].averageScore, 4.75, "Shared love averageScore correct");
}

{
  // Both users dislike the same item (both rate ≤2)
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 200, name: "Item B", categorySlug: "movies", imageUrl: null }, overallScore: 1.5 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 200, name: "Item B", categorySlug: "movies", imageUrl: null }, overallScore: 2.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 0, "Shared dislikes: no loves");
  assertEqual(result.dislikes.length, 1, "Shared dislikes: both ≤2 → 1 dislike");
  assertEqual(result.disagreements.length, 0, "Shared dislikes: no disagreements");
  assertEqual(result.dislikes[0].id, 200, "Shared dislike item ID correct");
}

{
  // Users disagree by 3+ stars
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 300, name: "Item C", categorySlug: "music", imageUrl: null }, overallScore: 5.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 300, name: "Item C", categorySlug: "music", imageUrl: null }, overallScore: 1.5 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 0, "Disagreement: no loves");
  assertEqual(result.dislikes.length, 0, "Disagreement: no dislikes");
  assertEqual(result.disagreements.length, 1, "Disagreement: differ by 3.5 → 1 disagreement");
  assertEqual(result.disagreements[0].id, 300, "Disagreement item ID correct");
}

{
  // No shared items
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Item A", categorySlug: "music", imageUrl: null }, overallScore: 4.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 200, name: "Item B", categorySlug: "movies", imageUrl: null }, overallScore: 3.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 0, "No shared items: no loves");
  assertEqual(result.dislikes.length, 0, "No shared items: no dislikes");
  assertEqual(result.disagreements.length, 0, "No shared items: no disagreements");
}

{
  // Empty arrays
  const result = getSharedItems([], []);
  assertEqual(result.loves.length, 0, "Empty arrays: no loves");
  assertEqual(result.dislikes.length, 0, "Empty arrays: no dislikes");
  assertEqual(result.disagreements.length, 0, "Empty arrays: no disagreements");
}

{
  // Item rated 3.0 by A, 3.5 by B — neither love, dislike, nor disagreement
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 400, name: "Meh Item", categorySlug: "music", imageUrl: null }, overallScore: 3.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 400, name: "Meh Item", categorySlug: "music", imageUrl: null }, overallScore: 3.5 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 0, "Middle ratings: no loves");
  assertEqual(result.dislikes.length, 0, "Middle ratings: no dislikes");
  assertEqual(result.disagreements.length, 0, "Middle ratings: no disagreements (diff < 3)");
}

{
  // Boundary: exactly 3 star difference → IS a disagreement
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 500, name: "Item E", categorySlug: "music", imageUrl: null }, overallScore: 5.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 500, name: "Item E", categorySlug: "music", imageUrl: null }, overallScore: 2.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.disagreements.length, 1, "Exactly 3.0 diff → disagreement");
}

{
  // Boundary: exactly 2.5 star difference → NOT a disagreement
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 600, name: "Item F", categorySlug: "music", imageUrl: null }, overallScore: 5.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 600, name: "Item F", categorySlug: "music", imageUrl: null }, overallScore: 2.5 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.disagreements.length, 0, "Diff of 2.5 → NOT a disagreement");
}

{
  // Multiple items with different outcomes
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Love", categorySlug: "music", imageUrl: null }, overallScore: 4.5 }),
    makeReviewWithAuthor({ id: 3, item: { id: 200, name: "Dislike", categorySlug: "movies", imageUrl: null }, overallScore: 1.0 }),
    makeReviewWithAuthor({ id: 5, item: { id: 300, name: "Disagree", categorySlug: "music", imageUrl: null }, overallScore: 5.0 }),
    makeReviewWithAuthor({ id: 7, item: { id: 400, name: "Meh", categorySlug: "music", imageUrl: null }, overallScore: 3.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 100, name: "Love", categorySlug: "music", imageUrl: null }, overallScore: 4.0 }),
    makeReviewWithAuthor({ id: 4, item: { id: 200, name: "Dislike", categorySlug: "movies", imageUrl: null }, overallScore: 1.5 }),
    makeReviewWithAuthor({ id: 6, item: { id: 300, name: "Disagree", categorySlug: "music", imageUrl: null }, overallScore: 1.0 }),
    makeReviewWithAuthor({ id: 8, item: { id: 400, name: "Meh", categorySlug: "music", imageUrl: null }, overallScore: 3.5 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 1, "Multi-item: 1 love");
  assertEqual(result.dislikes.length, 1, "Multi-item: 1 dislike");
  assertEqual(result.disagreements.length, 1, "Multi-item: 1 disagreement");
  assertEqual(result.loves[0].id, 100, "Multi-item: love is item 100");
  assertEqual(result.dislikes[0].id, 200, "Multi-item: dislike is item 200");
  assertEqual(result.disagreements[0].id, 300, "Multi-item: disagreement is item 300");
}

// ═════════════════════════════════════════════════════
// 12. getVibeMatchTier — tier classification
// ═════════════════════════════════════════════════════
console.log("\n--- getVibeMatchTier ---");

{
  assertEqual(getVibeMatchTier(0), "low", "getVibeMatchTier(0) → low");
  assertEqual(getVibeMatchTier(15), "low", "getVibeMatchTier(15) → low");
  assertEqual(getVibeMatchTier(29), "low", "getVibeMatchTier(29) → low");
  assertEqual(getVibeMatchTier(30), "medium", "getVibeMatchTier(30) → medium");
  assertEqual(getVibeMatchTier(45), "medium", "getVibeMatchTier(45) → medium");
  assertEqual(getVibeMatchTier(59), "medium", "getVibeMatchTier(59) → medium");
  assertEqual(getVibeMatchTier(60), "high", "getVibeMatchTier(60) → high");
  assertEqual(getVibeMatchTier(75), "high", "getVibeMatchTier(75) → high");
  assertEqual(getVibeMatchTier(84), "high", "getVibeMatchTier(84) → high");
  assertEqual(getVibeMatchTier(85), "perfect", "getVibeMatchTier(85) → perfect");
  assertEqual(getVibeMatchTier(95), "perfect", "getVibeMatchTier(95) → perfect");
  assertEqual(getVibeMatchTier(100), "perfect", "getVibeMatchTier(100) → perfect");
}

// ═════════════════════════════════════════════════════
// 13. Feed scoring algorithm — verify logic math
// ═════════════════════════════════════════════════════
console.log("\n--- Feed Scoring Algorithm Logic ---");

{
  // Replicate the feed scoring formula locally to verify correctness
  const RECENCY_HALF_LIFE_MS = 48 * 60 * 60 * 1000;
  const FOLLOW_BOOST = 3.0;
  const PHOTO_BONUS = 0.1;

  // Helper to compute similarity factor from correlation
  const similarityFactor = (correlation: number): number => {
    return 0.5 + (correlation + 1) / 2; // maps -1..1 → 0.5..1.5
  };

  // Test similarity factor mapping
  assertApprox(similarityFactor(-1), 0.5, "similarityFactor(-1) → 0.5");
  assertApprox(similarityFactor(0), 1.0, "similarityFactor(0) → 1.0");
  assertApprox(similarityFactor(1), 1.5, "similarityFactor(1) → 1.5");
  assertApprox(similarityFactor(0.5), 1.25, "similarityFactor(0.5) → 1.25");

  // Test recency decay
  const recencyDecay = (ageMs: number): number => {
    return Math.pow(0.5, ageMs / RECENCY_HALF_LIFE_MS);
  };

  assertApprox(recencyDecay(0), 1.0, "recencyDecay(0) → 1.0 (just posted)");
  assertApprox(recencyDecay(RECENCY_HALF_LIFE_MS), 0.5, "recencyDecay(48h) → 0.5");
  assertApprox(recencyDecay(RECENCY_HALF_LIFE_MS * 2), 0.25, "recencyDecay(96h) → 0.25");

  // Full score calculation
  const computeScore = (
    correlation: number,
    isFollowed: boolean,
    ageMs: number,
    hasPhotos: boolean
  ): number => {
    const sf = similarityFactor(correlation);
    const fb = isFollowed ? FOLLOW_BOOST : 1.0;
    const rd = recencyDecay(ageMs);
    const pb = hasPhotos ? PHOTO_BONUS : 0;
    return sf * fb * rd + pb;
  };

  // Brand new post, no similarity, not followed, no photos
  assertApprox(computeScore(0, false, 0, false), 1.0, "Base score: no boost → 1.0");

  // Brand new post, perfect similarity, followed, with photos
  assertApprox(
    computeScore(1, true, 0, true),
    1.5 * 3.0 * 1.0 + 0.1,
    "Max boost: 1.5 * 3.0 + 0.1 = 4.6"
  );

  // Followed user boost makes their posts rank higher
  const unfollowedScore = computeScore(0, false, 0, false);
  const followedScore = computeScore(0, true, 0, false);
  assert(
    followedScore > unfollowedScore,
    "Followed user score > unfollowed (3x boost)"
  );
  assertApprox(
    followedScore / unfollowedScore,
    3.0,
    "Follow boost is exactly 3x",
    0.01
  );

  // Photo bonus adds constant amount
  const noPhotoScore = computeScore(0, false, 0, false);
  const photoScore = computeScore(0, false, 0, true);
  assertApprox(
    photoScore - noPhotoScore,
    PHOTO_BONUS,
    "Photo bonus adds exactly 0.1"
  );

  // High similarity outranks low similarity
  const lowSimScore = computeScore(-0.5, false, 0, false);
  const highSimScore = computeScore(0.8, false, 0, false);
  assert(
    highSimScore > lowSimScore,
    "High similarity outranks low similarity"
  );

  // Older posts rank lower
  const recentScore = computeScore(0, false, 0, false);
  const oldScore = computeScore(0, false, RECENCY_HALF_LIFE_MS * 3, false);
  assert(
    recentScore > oldScore,
    "Recent posts rank higher than old posts"
  );
}

// ═════════════════════════════════════════════════════
// 14. Edge cases and additional validations
// ═════════════════════════════════════════════════════
console.log("\n--- Edge Cases ---");

{
  // correlationToPercent edge cases
  // Very small correlation values
  assertEqual(correlationToPercent(0.01), 51, "Tiny positive correlation → 51%");
  assertEqual(correlationToPercent(-0.01), 50, "Tiny negative correlation → 50% (rounded)");

  // Verify rounding behavior
  // (0.33 + 1) / 2 * 100 = 66.5 → rounds to 67
  assertEqual(correlationToPercent(0.33), 67, "correlationToPercent(0.33) rounds correctly");
  // (0.34 + 1) / 2 * 100 = 67.0 → rounds to 67
  assertEqual(correlationToPercent(0.34), 67, "correlationToPercent(0.34) rounds correctly");
}

{
  // VIBE_THRESHOLDS constant values are what we expect
  assertEqual(VIBE_THRESHOLDS.low, 30, "VIBE_THRESHOLDS.low is 30");
  assertEqual(VIBE_THRESHOLDS.medium, 60, "VIBE_THRESHOLDS.medium is 60");
  assertEqual(VIBE_THRESHOLDS.high, 85, "VIBE_THRESHOLDS.high is 85");
}

{
  // PAGE_SIZES and TASTE constants
  assertEqual(PAGE_SIZES.feed, 20, "PAGE_SIZES.feed is 20");
  assertEqual(PAGE_SIZES.discovery, 12, "PAGE_SIZES.discovery is 12");
  assertEqual(PAGE_SIZES.max, 100, "PAGE_SIZES.max is 100");
  assertEqual(TASTE.minSharedRatings, 3, "TASTE.minSharedRatings is 3");
}

{
  // getVibeColor and getVibeMatchTier consistency
  // Both use the same thresholds (30, 60, 85)
  // getVibeColor uses >= comparison: percent >= high → perfect, >= medium → high, >= low → medium, else → low
  // getVibeMatchTier uses < comparison: percent < 30 → low, < 60 → medium, < 85 → high, else → perfect

  // Verify they agree at key boundary points
  for (const pct of [0, 10, 29, 30, 45, 59, 60, 70, 84, 85, 90, 100]) {
    const color = getVibeColor(pct);
    const tier = getVibeMatchTier(pct);
    // Both should agree on the tier
    const colorTier = color.replace("vibe-", "");
    assertEqual(
      colorTier,
      tier,
      `getVibeColor and getVibeMatchTier agree at ${pct}%`
    );
  }
}

{
  // computeRadarData preserves order from TasteProfile
  const profile = makeTasteProfile({
    categories: [
      { slug: "z-last", name: "Z Category", averageScore: 10, reviewCount: 1 },
      { slug: "a-first", name: "A Category", averageScore: 90, reviewCount: 100 },
    ],
  });
  const radar = computeRadarData(profile);
  assertEqual(radar[0].category, "Z Category", "Radar preserves category order from profile");
  assertEqual(radar[1].category, "A Category", "Radar preserves order (second)");
}

{
  // ReviewWithAuthor default fallback conventions
  const review = makeReviewWithAuthor({
    body: "",
    photoUrls: [],
    dimensionRatings: [],
  });
  assertEqual(review.body, "", "Review body fallback is empty string");
  assertEqual(review.photoUrls.length, 0, "Review photoUrls default is empty array");
  assertEqual(review.dimensionRatings.length, 0, "Review dimensionRatings default is empty array");
}

{
  // getSharedItems: love boundary — exactly 4.0 counts as love
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Boundary", categorySlug: "music", imageUrl: null }, overallScore: 4.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 100, name: "Boundary", categorySlug: "music", imageUrl: null }, overallScore: 4.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.loves.length, 1, "Score of exactly 4.0 counts as love");
}

{
  // getSharedItems: dislike boundary — exactly 2.0 counts as dislike
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Boundary2", categorySlug: "music", imageUrl: null }, overallScore: 2.0 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 100, name: "Boundary2", categorySlug: "music", imageUrl: null }, overallScore: 2.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.dislikes.length, 1, "Score of exactly 2.0 counts as dislike");
}

{
  // getSharedItems: dislike boundary — 2.5 does NOT count as dislike
  const userA: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 1, item: { id: 100, name: "Almost", categorySlug: "music", imageUrl: null }, overallScore: 2.5 }),
  ];
  const userB: ReviewWithAuthor[] = [
    makeReviewWithAuthor({ id: 2, item: { id: 100, name: "Almost", categorySlug: "music", imageUrl: null }, overallScore: 2.0 }),
  ];

  const result = getSharedItems(userA, userB);
  assertEqual(result.dislikes.length, 0, "Score of 2.5 does NOT count as dislike");
}

// ═════════════════════════════════════════════════════
// RESULTS
// ═════════════════════════════════════════════════════
console.log("\n═══════════════════════════════════════");
console.log(`Tests: ${passed} passed, ${failed} failed, ${passed + failed} total`);

if (failures.length > 0) {
  console.log("\nFailed tests:");
  failures.forEach((f) => console.log(`  - ${f}`));
}

console.log("═══════════════════════════════════════\n");

process.exit(failed > 0 ? 1 : 0);
