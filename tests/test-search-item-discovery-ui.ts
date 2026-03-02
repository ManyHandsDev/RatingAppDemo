/**
 * Comprehensive tests for search, item, and discovery UI components.
 *
 * Covers:
 * 1. SearchBar exports with expanding animation. Uses useDebounce hook.
 * 2. SearchResults exports with results, query, activeTab props.
 * 3. SearchEmpty exports with query display.
 * 4. ItemDetail exports with item and userReview props.
 * 5. RatingDistribution exports with RatingDistributionProps. Uses Recharts BarChart.
 * 6. ItemReviewList exports with itemId prop. Uses InfiniteScroll.
 * 7. DiscoveryGrid exports and renders trending + suggestions sections.
 * 8. MatchCard exports with profile, matchPercent, sharedTag props.
 * 9. All components use 'use client' directive.
 * 10. No forbidden patterns.
 * 11. TypeScript compilation passes.
 *
 * Run with: npx tsx tests/test-search-item-discovery-ui.ts
 */

import { readFileSync } from "fs";
import { execSync } from "child_process";
import { resolve } from "path";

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

// ─────────────────────────────────────────────────────
// Helper: read source file
// ─────────────────────────────────────────────────────

const ROOT = resolve(__dirname, "..");

function readSource(relPath: string): string {
  return readFileSync(resolve(ROOT, relPath), "utf-8");
}

// ─────────────────────────────────────────────────────
// Source files under test
// ─────────────────────────────────────────────────────

const SEARCH_BAR = "src/features/search/components/search-bar.tsx";
const SEARCH_RESULTS = "src/features/search/components/search-results.tsx";
const SEARCH_EMPTY = "src/features/search/components/search-empty.tsx";
const SEARCH_QUERIES = "src/features/search/lib/search-queries.ts";
const SEARCH_TYPES = "src/features/search/types.ts";

const ITEM_DETAIL = "src/features/item/components/item-detail.tsx";
const RATING_DISTRIBUTION = "src/features/item/components/rating-distribution.tsx";
const ITEM_REVIEW_LIST = "src/features/item/components/item-review-list.tsx";
const ITEM_QUERIES = "src/features/item/lib/item-queries.ts";
const ITEM_TYPES = "src/features/item/types.ts";

const DISCOVERY_GRID = "src/features/discovery/components/discovery-grid.tsx";
const MATCH_CARD = "src/features/discovery/components/match-card.tsx";
const DISCOVERY_QUERIES = "src/features/discovery/lib/discovery-queries.ts";
const DISCOVERY_TYPES = "src/features/discovery/types.ts";

// All UI component files
const UI_COMPONENT_FILES = [
  SEARCH_BAR,
  SEARCH_RESULTS,
  SEARCH_EMPTY,
  ITEM_DETAIL,
  RATING_DISTRIBUTION,
  ITEM_REVIEW_LIST,
  DISCOVERY_GRID,
  MATCH_CARD,
];

// All feature files (including non-component modules)
const ALL_FEATURE_FILES = [
  ...UI_COMPONENT_FILES,
  SEARCH_QUERIES,
  SEARCH_TYPES,
  ITEM_QUERIES,
  ITEM_TYPES,
  DISCOVERY_QUERIES,
  DISCOVERY_TYPES,
];

// Pre-read all source files
const sources = new Map<string, string>();
for (const file of ALL_FEATURE_FILES) {
  sources.set(file, readSource(file));
}


// ═════════════════════════════════════════════════════
// 1. SearchBar — exports, animation, useDebounce
// ═════════════════════════════════════════════════════
console.log("\n--- SearchBar ---");

{
  const src = sources.get(SEARCH_BAR)!;

  // Export
  assert(
    /export\s+function\s+SearchBar/.test(src),
    "SearchBar is exported as a named function"
  );

  // Props
  assert(
    src.includes("className?: string"),
    "SearchBar accepts className prop"
  );

  // Uses useDebounce hook
  assert(
    src.includes("useDebounce"),
    "SearchBar imports/uses useDebounce"
  );
  assert(
    /from\s+["']@\/shared\/hooks\/use-debounce["']/.test(src),
    "SearchBar imports useDebounce from @/shared/hooks/use-debounce"
  );

  // Expanding animation via framer-motion
  assert(
    src.includes("framer-motion"),
    "SearchBar imports framer-motion"
  );
  assert(
    src.includes("motion.div") || src.includes("<motion.div"),
    "SearchBar uses motion.div for animation"
  );
  assert(
    src.includes("AnimatePresence"),
    "SearchBar uses AnimatePresence for transitions"
  );

  // Search functionality
  assert(
    src.includes("search_items_hybrid"),
    "SearchBar calls search_items_hybrid RPC"
  );
  assert(
    src.includes("createBrowserClient"),
    "SearchBar uses createBrowserClient for Supabase"
  );

  // Input and clear
  assert(
    src.includes("<Input"),
    "SearchBar renders an Input component"
  );
  assert(
    /placeholder=.*[Ss]earch/.test(src),
    "SearchBar has search placeholder text"
  );

  // Tab support
  assert(
    src.includes("TabsList") && src.includes("TabsTrigger"),
    "SearchBar renders Tabs with TabsList and TabsTrigger"
  );
  assert(
    src.includes('"items"') && src.includes('"people"') && src.includes('"categories"'),
    "SearchBar supports items, people, and categories tabs"
  );

  // Escape and click-outside handlers
  assert(
    src.includes("Escape"),
    "SearchBar handles Escape key"
  );
  assert(
    src.includes("mousedown") || src.includes("handleClickOutside"),
    "SearchBar handles click outside"
  );

  console.log("  SearchBar: all checks passed");
}


// ═════════════════════════════════════════════════════
// 2. SearchResults — exports, props interface
// ═════════════════════════════════════════════════════
console.log("\n--- SearchResults ---");

{
  const src = sources.get(SEARCH_RESULTS)!;

  // Export
  assert(
    /export\s+function\s+SearchResults/.test(src),
    "SearchResults is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface SearchResultsProps"),
    "SearchResults defines SearchResultsProps interface"
  );
  assert(
    /results:\s*SearchResult\[\]/.test(src),
    "SearchResultsProps has results: SearchResult[] prop"
  );
  assert(
    /query:\s*string/.test(src),
    "SearchResultsProps has query: string prop"
  );
  assert(
    /activeTab:\s*["']people["']\s*\|\s*["']items["']\s*\|\s*["']categories["']/.test(src) ||
    /activeTab:\s*["']items["']\s*\|\s*["']people["']\s*\|\s*["']categories["']/.test(src) ||
    src.includes('activeTab: "people" | "items" | "categories"') ||
    src.includes('activeTab: "items" | "people" | "categories"'),
    "SearchResultsProps has activeTab union type"
  );

  // Internal row components
  assert(
    /function\s+ItemResultRow/.test(src),
    "SearchResults has internal ItemResultRow component"
  );
  assert(
    /function\s+PeopleResultRow/.test(src),
    "SearchResults has internal PeopleResultRow component"
  );
  assert(
    src.includes("SEED_CATEGORIES"),
    "SearchResults uses SEED_CATEGORIES for category grid"
  );

  // Highlight match helper
  assert(
    /function\s+highlightMatch/.test(src),
    "SearchResults has highlightMatch helper function"
  );
  assert(
    src.includes("<mark"),
    "highlightMatch uses <mark> element for highlighting"
  );

  // Uses CATEGORY_COLORS
  assert(
    src.includes("CATEGORY_COLORS"),
    "SearchResults uses CATEGORY_COLORS for badge coloring"
  );

  // Empty states — items and people tabs use SearchEmpty component,
  // categories tab shows "No items found in <category>" for empty filtered results
  assert(
    src.includes("SearchEmpty"),
    "SearchResults uses SearchEmpty for empty item/people states"
  );
  assert(
    src.includes("No items found in"),
    "SearchResults shows 'No items found in' for empty category filter"
  );

  console.log("  SearchResults: all checks passed");
}


// ═════════════════════════════════════════════════════
// 3. SearchEmpty — exports, query display
// ═════════════════════════════════════════════════════
console.log("\n--- SearchEmpty ---");

{
  const src = sources.get(SEARCH_EMPTY)!;

  // Export
  assert(
    /export\s+function\s+SearchEmpty/.test(src),
    "SearchEmpty is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface SearchEmptyProps"),
    "SearchEmpty defines SearchEmptyProps interface"
  );
  assert(
    /query:\s*string/.test(src),
    "SearchEmptyProps has query: string prop"
  );

  // Displays query
  assert(
    src.includes("{query}"),
    "SearchEmpty displays the query string"
  );
  assert(
    src.includes("No results for"),
    "SearchEmpty shows 'No results for' message"
  );

  // Helpful suggestion text
  assert(
    src.includes("Try different keywords") || src.includes("check the spelling"),
    "SearchEmpty provides helpful suggestion text"
  );

  // Search icon
  assert(
    src.includes("Search") && src.includes("lucide-react"),
    "SearchEmpty uses Search icon from lucide-react"
  );

  console.log("  SearchEmpty: all checks passed");
}


// ═════════════════════════════════════════════════════
// 4. ItemDetail — exports, props
// ═════════════════════════════════════════════════════
console.log("\n--- ItemDetail ---");

{
  const src = sources.get(ITEM_DETAIL)!;

  // Export
  assert(
    /export\s+function\s+ItemDetail/.test(src),
    "ItemDetail is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface ItemDetailProps"),
    "ItemDetail defines ItemDetailProps interface"
  );
  assert(
    /item:\s*ItemWithStats/.test(src),
    "ItemDetailProps has item: ItemWithStats prop"
  );
  assert(
    /userReview:\s*ReviewWithAuthor\s*\|\s*null/.test(src),
    "ItemDetailProps has userReview: ReviewWithAuthor | null prop"
  );
  assert(
    /ratingDistribution:\s*RatingDimensionData\[\]/.test(src),
    "ItemDetailProps has ratingDistribution: RatingDimensionData[] prop"
  );

  // Uses framer-motion
  assert(
    src.includes("framer-motion"),
    "ItemDetail imports framer-motion"
  );
  assert(
    src.includes("motion.div") || src.includes("<motion.div"),
    "ItemDetail uses motion.div for animations"
  );

  // Hero image section
  assert(
    src.includes("object-cover"),
    "ItemDetail has image section with object-cover"
  );

  // Rating display
  assert(
    src.includes("averageScore") && src.includes(".toFixed(1)"),
    "ItemDetail displays formatted average score"
  );
  assert(
    src.includes("reviewCount"),
    "ItemDetail displays review count"
  );

  // Category badge with colors
  assert(
    src.includes("CATEGORY_COLORS"),
    "ItemDetail uses CATEGORY_COLORS"
  );
  assert(
    src.includes("Badge"),
    "ItemDetail renders category Badge"
  );

  // Rating distribution section
  assert(
    src.includes("RatingDistribution"),
    "ItemDetail renders RatingDistribution component"
  );
  assert(
    src.includes("Rating Breakdown"),
    "ItemDetail has 'Rating Breakdown' section heading"
  );

  // Rate CTA (when no user review)
  assert(
    src.includes("!userReview") && src.includes("Rate"),
    "ItemDetail shows rate CTA when no user review"
  );
  assert(
    src.includes("/review/new"),
    "ItemDetail links to /review/new for creating a review"
  );

  // User's existing review indicator
  assert(
    src.includes("Your Rating"),
    "ItemDetail shows 'Your Rating' when user has reviewed"
  );
  assert(
    src.includes("userReview.overallScore"),
    "ItemDetail displays user's existing review score"
  );

  console.log("  ItemDetail: all checks passed");
}


// ═════════════════════════════════════════════════════
// 5. RatingDistribution — exports, Recharts BarChart
// ═════════════════════════════════════════════════════
console.log("\n--- RatingDistribution ---");

{
  const src = sources.get(RATING_DISTRIBUTION)!;

  // Export
  assert(
    /export\s+function\s+RatingDistribution/.test(src),
    "RatingDistribution is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface RatingDistributionProps"),
    "RatingDistribution defines RatingDistributionProps interface"
  );
  assert(
    /data:\s*Array<\{/.test(src) || /data:\s*\{/.test(src),
    "RatingDistributionProps has data prop"
  );
  assert(
    src.includes("dimension: string"),
    "RatingDistributionProps data includes dimension: string"
  );
  assert(
    src.includes("average: number"),
    "RatingDistributionProps data includes average: number"
  );
  assert(
    src.includes("count: number"),
    "RatingDistributionProps data includes count: number"
  );
  assert(
    src.includes("maxScore?: number"),
    "RatingDistributionProps has optional maxScore prop"
  );
  assert(
    src.includes("className?: string"),
    "RatingDistributionProps has optional className prop"
  );

  // Uses Recharts
  assert(
    /from\s+["']recharts["']/.test(src),
    "RatingDistribution imports from recharts"
  );
  assert(
    src.includes("BarChart"),
    "RatingDistribution uses BarChart from recharts"
  );
  assert(
    src.includes("Bar"),
    "RatingDistribution uses Bar component"
  );
  assert(
    src.includes("XAxis"),
    "RatingDistribution uses XAxis"
  );
  assert(
    src.includes("YAxis"),
    "RatingDistribution uses YAxis"
  );
  assert(
    src.includes("ResponsiveContainer"),
    "RatingDistribution uses ResponsiveContainer"
  );
  assert(
    src.includes("Cell"),
    "RatingDistribution uses Cell for dynamic bar coloring"
  );
  assert(
    src.includes("LabelList"),
    "RatingDistribution uses LabelList for score labels"
  );

  // Vertical layout
  assert(
    src.includes('layout="vertical"'),
    "RatingDistribution uses vertical layout for horizontal bars"
  );

  // Dynamic bar colors based on score ratio
  assert(
    src.includes("ratio") || src.includes("hue"),
    "RatingDistribution computes dynamic colors based on score"
  );

  console.log("  RatingDistribution: all checks passed");
}


// ═════════════════════════════════════════════════════
// 6. ItemReviewList — exports, itemId prop, InfiniteScroll
// ═════════════════════════════════════════════════════
console.log("\n--- ItemReviewList ---");

{
  const src = sources.get(ITEM_REVIEW_LIST)!;

  // Export
  assert(
    /export\s+function\s+ItemReviewList/.test(src),
    "ItemReviewList is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface ItemReviewListProps"),
    "ItemReviewList defines ItemReviewListProps interface"
  );
  assert(
    /itemId:\s*number/.test(src),
    "ItemReviewListProps has itemId: number prop"
  );

  // Uses InfiniteScroll
  assert(
    src.includes("InfiniteScroll"),
    "ItemReviewList imports InfiniteScroll"
  );
  assert(
    /from\s+["']@\/shared\/components\/infinite-scroll["']/.test(src),
    "ItemReviewList imports InfiniteScroll from @/shared/components/infinite-scroll"
  );
  assert(
    src.includes("<InfiniteScroll"),
    "ItemReviewList renders InfiniteScroll component"
  );
  assert(
    src.includes("onLoadMore") && src.includes("hasMore") && src.includes("loading"),
    "ItemReviewList passes onLoadMore, hasMore, loading to InfiniteScroll"
  );

  // Sort modes
  assert(
    src.includes('"recent"') && src.includes('"highest"') && src.includes('"lowest"'),
    "ItemReviewList supports recent, highest, lowest sort modes"
  );
  assert(
    src.includes("SortMode"),
    "ItemReviewList defines SortMode type"
  );

  // Internal ReviewCard
  assert(
    /function\s+ReviewCard/.test(src),
    "ItemReviewList has internal ReviewCard component"
  );

  // Internal skeleton
  assert(
    /function\s+ReviewListSkeleton/.test(src),
    "ItemReviewList has internal ReviewListSkeleton component"
  );

  // Supabase query for reviews
  assert(
    src.includes("createBrowserClient"),
    "ItemReviewList uses createBrowserClient for Supabase"
  );
  assert(
    src.includes('.from("reviews")'),
    "ItemReviewList queries reviews table"
  );

  // Cursor-based pagination
  assert(
    src.includes("nextCursor"),
    "ItemReviewList implements cursor-based pagination"
  );

  // Uses AnimatePresence
  assert(
    src.includes("AnimatePresence"),
    "ItemReviewList uses AnimatePresence for transitions"
  );

  console.log("  ItemReviewList: all checks passed");
}


// ═════════════════════════════════════════════════════
// 7. DiscoveryGrid — exports, trending + suggestions
// ═════════════════════════════════════════════════════
console.log("\n--- DiscoveryGrid ---");

{
  const src = sources.get(DISCOVERY_GRID)!;

  // Export
  assert(
    /export\s+function\s+DiscoveryGrid/.test(src),
    "DiscoveryGrid is exported as a named function"
  );

  // No props (fetches data internally)
  assert(
    /export\s+function\s+DiscoveryGrid\(\)/.test(src),
    "DiscoveryGrid takes no props"
  );

  // Internal components
  assert(
    /function\s+HeroCarousel/.test(src),
    "DiscoveryGrid has internal HeroCarousel component"
  );
  assert(
    /function\s+CategoryFilter/.test(src),
    "DiscoveryGrid has internal CategoryFilter component"
  );
  assert(
    /function\s+TrendingItemCard/.test(src),
    "DiscoveryGrid has internal TrendingItemCard component"
  );
  assert(
    /function\s+HorizontalScrollSection/.test(src),
    "DiscoveryGrid has internal HorizontalScrollSection component"
  );
  assert(
    /function\s+ReviewerBubble/.test(src),
    "DiscoveryGrid has internal ReviewerBubble component"
  );

  // Renders trending section
  assert(
    src.includes("Trending Now"),
    "DiscoveryGrid renders 'Trending Now' section"
  );
  assert(
    src.includes("trendingItems"),
    "DiscoveryGrid manages trendingItems state"
  );

  // Renders suggestions section ("Vibes Like You")
  assert(
    src.includes("Vibes Like You"),
    "DiscoveryGrid renders 'Vibes Like You' suggestions section"
  );
  assert(
    src.includes("suggestions"),
    "DiscoveryGrid manages suggestions state"
  );
  assert(
    src.includes("MatchCard"),
    "DiscoveryGrid renders MatchCard components for suggestions"
  );

  // Rising reviewers section
  assert(
    src.includes("Rising Reviewers"),
    "DiscoveryGrid renders 'Rising Reviewers' section"
  );
  assert(
    src.includes("risingReviewers"),
    "DiscoveryGrid manages risingReviewers state"
  );

  // Uses auth store
  assert(
    src.includes("useAuthStore"),
    "DiscoveryGrid uses useAuthStore for user context"
  );

  // Supabase queries
  assert(
    src.includes("createBrowserClient"),
    "DiscoveryGrid uses createBrowserClient for Supabase"
  );

  // Category filter
  assert(
    src.includes("categoryFilter"),
    "DiscoveryGrid supports category filtering"
  );
  assert(
    src.includes("SEED_CATEGORIES"),
    "DiscoveryGrid uses SEED_CATEGORIES for filter display"
  );

  // Empty state
  assert(
    src.includes("Nothing to discover yet"),
    "DiscoveryGrid shows empty state message"
  );

  // Loading skeleton
  assert(
    src.includes("Skeleton"),
    "DiscoveryGrid shows loading skeletons"
  );

  // Follow handler
  assert(
    src.includes("handleFollow"),
    "DiscoveryGrid implements handleFollow callback"
  );

  console.log("  DiscoveryGrid: all checks passed");
}


// ═════════════════════════════════════════════════════
// 8. MatchCard — exports, profile/matchPercent/sharedTag
// ═════════════════════════════════════════════════════
console.log("\n--- MatchCard ---");

{
  const src = sources.get(MATCH_CARD)!;

  // Export
  assert(
    /export\s+function\s+MatchCard/.test(src),
    "MatchCard is exported as a named function"
  );

  // Props interface
  assert(
    src.includes("interface MatchCardProps"),
    "MatchCard defines MatchCardProps interface"
  );
  assert(
    /profile:\s*ProfileWithStats/.test(src),
    "MatchCardProps has profile: ProfileWithStats prop"
  );
  assert(
    /matchPercent:\s*number/.test(src),
    "MatchCardProps has matchPercent: number prop"
  );
  assert(
    /sharedTag\?:\s*string/.test(src),
    "MatchCardProps has optional sharedTag?: string prop"
  );
  assert(
    /onFollow\?:\s*\(userId:\s*string\)\s*=>\s*void/.test(src),
    "MatchCardProps has optional onFollow callback prop"
  );
  assert(
    /className\?:\s*string/.test(src),
    "MatchCardProps has optional className prop"
  );

  // Internal VibeRing component
  assert(
    /function\s+VibeRing/.test(src),
    "MatchCard has internal VibeRing SVG component"
  );
  assert(
    src.includes("<svg"),
    "VibeRing renders an SVG element"
  );
  assert(
    src.includes("<circle"),
    "VibeRing renders SVG circles"
  );
  assert(
    src.includes("circumference") && src.includes("offset"),
    "VibeRing calculates circumference and offset for progress ring"
  );

  // getVibeRingColor helper
  assert(
    /function\s+getVibeRingColor/.test(src),
    "MatchCard has getVibeRingColor helper"
  );
  assert(
    src.includes("VIBE_THRESHOLDS"),
    "getVibeRingColor uses VIBE_THRESHOLDS for color mapping"
  );

  // Uses Card component
  assert(
    src.includes("Card") && /from\s+["']@\/shared\/ui\/card["']/.test(src),
    "MatchCard uses Card component from shared UI"
  );

  // Links to profile
  assert(
    src.includes("/profile/"),
    "MatchCard links to user profile page"
  );

  // UserAvatar
  assert(
    src.includes("UserAvatar"),
    "MatchCard renders UserAvatar component"
  );

  // Shared tag badge
  assert(
    src.includes("sharedTag") && src.includes("Badge"),
    "MatchCard conditionally renders sharedTag in a Badge"
  );

  // Follow button
  assert(
    src.includes("onFollow") && src.includes("Follow"),
    "MatchCard renders follow button when onFollow is provided"
  );

  // Framer-motion animation
  assert(
    src.includes("whileHover"),
    "MatchCard uses whileHover animation"
  );

  console.log("  MatchCard: all checks passed");
}


// ═════════════════════════════════════════════════════
// 9. All UI components use 'use client' directive
// ═════════════════════════════════════════════════════
console.log("\n--- 'use client' Directive ---");

for (const file of UI_COMPONENT_FILES) {
  const src = sources.get(file)!;
  const shortName = file.split("/").pop()!;
  assert(
    src.trimStart().startsWith('"use client"') || src.trimStart().startsWith("'use client'"),
    `${shortName} starts with 'use client' directive`
  );
}

// Server-side modules should NOT have 'use client'
for (const file of [SEARCH_QUERIES, ITEM_QUERIES, DISCOVERY_QUERIES]) {
  const src = sources.get(file)!;
  const shortName = file.split("/").pop()!;
  assert(
    !src.includes('"use client"') && !src.includes("'use client'"),
    `${shortName} (server module) does NOT have 'use client' directive`
  );
}

// Type-only modules should NOT have 'use client'
for (const file of [SEARCH_TYPES, ITEM_TYPES, DISCOVERY_TYPES]) {
  const src = sources.get(file)!;
  const shortName = file.split("/").pop()!;
  assert(
    !src.includes('"use client"') && !src.includes("'use client'"),
    `${shortName} (types module) does NOT have 'use client' directive`
  );
}

console.log("  'use client' directive: all checks passed");


// ═════════════════════════════════════════════════════
// 10. No forbidden patterns
// ═════════════════════════════════════════════════════
console.log("\n--- Forbidden Patterns ---");

const FORBIDDEN_PATTERNS: Array<{ pattern: RegExp; description: string }> = [
  { pattern: /\bany\b(?!\s*\()(?!.*\/\/)/, description: "bare 'any' type (except in comments)" },
  { pattern: /console\.log\(/, description: "console.log (use console.error for errors only)" },
  { pattern: /TODO/i, description: "TODO comment" },
  { pattern: /FIXME/i, description: "FIXME comment" },
  { pattern: /HACK/i, description: "HACK comment" },
  { pattern: /eslint-disable/, description: "eslint-disable directive" },
  { pattern: /ts-ignore/, description: "@ts-ignore directive" },
  { pattern: /ts-nocheck/, description: "@ts-nocheck directive" },
];

for (const file of UI_COMPONENT_FILES) {
  const src = sources.get(file)!;
  const shortName = file.split("/").pop()!;
  const lines = src.split("\n");

  for (const { pattern, description } of FORBIDDEN_PATTERNS) {
    // Skip console.log check for search-bar which legitimately uses console.error
    if (description.includes("console.log")) {
      const hasConsoleLog = lines.some(
        (line) => line.includes("console.log(") && !line.trimStart().startsWith("//")
      );
      assert(!hasConsoleLog, `${shortName}: no ${description}`);
      continue;
    }

    // For 'any' type, check more carefully to avoid false positives
    if (description.includes("bare 'any'")) {
      const hasAnyType = lines.some((line) => {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*")) return false;
        // Match `: any` or `as any` type annotations
        return /:\s*any\b/.test(line) || /\bas\s+any\b/.test(line);
      });
      assert(!hasAnyType, `${shortName}: no ${description}`);
      continue;
    }

    // Check TODO/FIXME/HACK only in non-comment contexts is complex,
    // so we check all lines (these shouldn't appear anywhere)
    if (description.includes("TODO") || description.includes("FIXME") || description.includes("HACK")) {
      const hasPattern = lines.some((line) => pattern.test(line));
      assert(!hasPattern, `${shortName}: no ${description}`);
      continue;
    }

    // Default pattern check
    const hasPattern = lines.some((line) => pattern.test(line));
    assert(!hasPattern, `${shortName}: no ${description}`);
  }
}

console.log("  Forbidden patterns: all checks passed");


// ═════════════════════════════════════════════════════
// 11. TypeScript compilation passes
// ═════════════════════════════════════════════════════
console.log("\n--- TypeScript Compilation ---");

{
  try {
    execSync("npx tsc --noEmit", {
      cwd: ROOT,
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 120000,
    });
    assert(true, "TypeScript compilation (npx tsc --noEmit) passes with no errors");
  } catch (err: unknown) {
    const e = err as { stderr?: string; stdout?: string };
    const output = (e.stderr ?? "") + (e.stdout ?? "");

    // Check specifically for errors in our feature files
    const featureErrors: string[] = [];
    for (const file of ALL_FEATURE_FILES) {
      if (output.includes(file)) {
        featureErrors.push(file);
      }
    }

    if (featureErrors.length > 0) {
      assert(false, `TypeScript compilation fails in feature files: ${featureErrors.join(", ")}`);
      console.error("  TSC output:", output.slice(0, 500));
    } else {
      // Errors exist but not in our feature files — still report overall pass/fail
      assert(false, "TypeScript compilation (npx tsc --noEmit) passes with no errors");
      console.error("  TSC errors (not in feature files):", output.slice(0, 500));
    }
  }
}

console.log("  TypeScript compilation: check complete");


// ═════════════════════════════════════════════════════
// BONUS: Feature type modules export expected types
// ═════════════════════════════════════════════════════
console.log("\n--- Feature Type Exports ---");

{
  // Search types
  const searchTypes = sources.get(SEARCH_TYPES)!;
  assert(
    searchTypes.includes("export interface SearchQueryParams"),
    "search/types.ts exports SearchQueryParams"
  );
  assert(
    searchTypes.includes("export interface SearchFilters"),
    "search/types.ts exports SearchFilters"
  );

  // Item types
  const itemTypes = sources.get(ITEM_TYPES)!;
  assert(
    itemTypes.includes("export interface RatingDimensionData"),
    "item/types.ts exports RatingDimensionData"
  );
  assert(
    itemTypes.includes("export interface ItemFormData"),
    "item/types.ts exports ItemFormData"
  );
  assert(
    itemTypes.includes("export interface ItemDetailProps"),
    "item/types.ts exports ItemDetailProps"
  );

  // Discovery types
  const discoveryTypes = sources.get(DISCOVERY_TYPES)!;
  assert(
    discoveryTypes.includes("export interface DiscoveryMatch"),
    "discovery/types.ts exports DiscoveryMatch"
  );
  assert(
    discoveryTypes.includes("export interface DiscoveryFilters"),
    "discovery/types.ts exports DiscoveryFilters"
  );
}

console.log("  Feature type exports: all checks passed");


// ═════════════════════════════════════════════════════
// BONUS: Server-side query modules
// ═════════════════════════════════════════════════════
console.log("\n--- Server Query Modules ---");

{
  // Search queries
  const searchQ = sources.get(SEARCH_QUERIES)!;
  assert(
    /export\s+async\s+function\s+searchItems/.test(searchQ),
    "search-queries.ts exports async searchItems function"
  );
  assert(
    searchQ.includes("createServerClient"),
    "search-queries.ts uses createServerClient (server-side)"
  );
  assert(
    searchQ.includes("search_items_hybrid"),
    "search-queries.ts calls search_items_hybrid RPC"
  );

  // Item queries
  const itemQ = sources.get(ITEM_QUERIES)!;
  assert(
    /export\s+async\s+function\s+getItemById/.test(itemQ),
    "item-queries.ts exports async getItemById function"
  );
  assert(
    itemQ.includes("createServerClient"),
    "item-queries.ts uses createServerClient (server-side)"
  );

  // Discovery queries
  const discQ = sources.get(DISCOVERY_QUERIES)!;
  assert(
    /export\s+async\s+function\s+getDiscoverySuggestions/.test(discQ),
    "discovery-queries.ts exports async getDiscoverySuggestions function"
  );
  assert(
    /export\s+async\s+function\s+getTrendingItems/.test(discQ),
    "discovery-queries.ts exports async getTrendingItems function"
  );
  assert(
    discQ.includes("createServerClient"),
    "discovery-queries.ts uses createServerClient (server-side)"
  );
  assert(
    discQ.includes("correlationToPercent"),
    "discovery-queries.ts uses correlationToPercent for match calculation"
  );
}

console.log("  Server query modules: all checks passed");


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
