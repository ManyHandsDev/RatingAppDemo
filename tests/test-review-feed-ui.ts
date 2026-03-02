/**
 * Tests for review and feed UI components: StarRating, StarDisplay,
 * ReviewCard, ReviewForm, ReviewPhotoGrid, FeedList, FeedCard, FeedEmpty.
 *
 * Covers:
 * 1. StarRating exports with props { value, onChange, size, disabled }. Supports half-star values (0.5 step).
 * 2. StarDisplay exports with props { value, size, className }.
 * 3. ReviewCard exports with props { review, vibeMatchPercent, viewerRating, onLike, onBookmark }.
 * 4. ReviewForm exports with props { preselectedItemId, preselectedCategory }.
 * 5. ReviewPhotoGrid exports with props { photoUrls, onPhotoClick }.
 * 6. FeedList exports as 'use client' component using InfiniteScroll.
 * 7. FeedCard exports as wrapper around ReviewCard.
 * 8. FeedEmpty exports with Lucide icon and CTA button.
 * 9. All components use 'use client' directive.
 * 10. No forbidden patterns (raw hex, gray-scale classes).
 * 11. TypeScript compilation passes.
 *
 * Run with: npx tsx tests/test-review-feed-ui.ts
 */

import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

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
    console.error(
      `  FAIL: ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

// ─────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────

const PROJECT_ROOT = path.resolve(__dirname, "..");
const REVIEW_COMPONENTS = path.join(PROJECT_ROOT, "src/features/review/components");
const FEED_COMPONENTS = path.join(PROJECT_ROOT, "src/features/feed/components");

function readFile(dir: string, filename: string): string {
  return fs.readFileSync(path.join(dir, filename), "utf-8");
}

// ═════════════════════════════════════════════════════
// 1. StarRating — exports, props, half-star support
// ═════════════════════════════════════════════════════
console.log("\n--- 1. StarRating ---");

{
  const src = readFile(REVIEW_COMPONENTS, "star-rating.tsx");

  assert(src.length > 0, "star-rating.tsx exists and has content");

  assert(
    src.includes("export function StarRating"),
    "StarRating is a named export function"
  );

  // Verify required props
  assert(
    src.includes("value: number") || src.includes("value:"),
    "StarRating has value prop"
  );
  assert(
    src.includes("onChange: (value: number) => void") || src.includes("onChange:"),
    "StarRating has onChange prop"
  );
  assert(
    src.includes("size?:") || src.includes('size ='),
    "StarRating has optional size prop"
  );
  assert(
    src.includes("disabled") && (src.includes("disabled?:") || src.includes("disabled =")),
    "StarRating has optional disabled prop"
  );

  // Verify half-star support (0.5 step)
  assert(
    src.includes("0.5"),
    "StarRating supports 0.5 step (half-star values)"
  );

  // Verify click position detection for half-stars
  assert(
    src.includes("clientX") && src.includes("getBoundingClientRect"),
    "StarRating detects click position for half-star selection"
  );

  // Verify hover preview
  assert(
    src.includes("hoverValue") || src.includes("hover"),
    "StarRating supports hover preview"
  );

  // Verify it renders 5 stars
  assert(
    src.includes("length: 5") || src.includes("{ length: 5 }"),
    "StarRating renders 5 star elements"
  );

  // Verify ARIA support
  assert(
    src.includes("role=") && src.includes("aria-"),
    "StarRating has ARIA accessibility attributes"
  );
}

// ═════════════════════════════════════════════════════
// 2. StarDisplay — exports, props
// ═════════════════════════════════════════════════════
console.log("\n--- 2. StarDisplay ---");

{
  const src = readFile(REVIEW_COMPONENTS, "star-display.tsx");

  assert(src.length > 0, "star-display.tsx exists and has content");

  assert(
    src.includes("export function StarDisplay"),
    "StarDisplay is a named export function"
  );

  // Verify required props
  assert(
    src.includes("value: number"),
    "StarDisplay has value prop typed as number"
  );
  assert(
    src.includes("size?:") || src.includes('size ='),
    "StarDisplay has optional size prop"
  );
  assert(
    src.includes("className?:") || src.includes("className?: string"),
    "StarDisplay has optional className prop"
  );

  // Verify it renders 5 stars
  assert(
    src.includes("length: 5") || src.includes("{ length: 5 }"),
    "StarDisplay renders 5 star elements"
  );

  // Verify clip-path for half-star display
  assert(
    src.includes("clipPath"),
    "StarDisplay uses clipPath for fractional star display"
  );

  // Verify aria-label for accessibility
  assert(
    src.includes("aria-label"),
    "StarDisplay has aria-label for accessibility"
  );
}

// ═════════════════════════════════════════════════════
// 3. ReviewCard — exports, props
// ═════════════════════════════════════════════════════
console.log("\n--- 3. ReviewCard ---");

{
  const src = readFile(REVIEW_COMPONENTS, "review-card.tsx");

  assert(src.length > 0, "review-card.tsx exists and has content");

  assert(
    src.includes("export function ReviewCard"),
    "ReviewCard is a named export function"
  );

  // Verify required props
  assert(
    src.includes("review: ReviewWithAuthor") || src.includes("review:"),
    "ReviewCard has review prop"
  );
  assert(
    src.includes("vibeMatchPercent?:") || src.includes("vibeMatchPercent:"),
    "ReviewCard has vibeMatchPercent prop"
  );
  assert(
    src.includes("viewerRating?:") || src.includes("viewerRating:"),
    "ReviewCard has viewerRating prop"
  );
  assert(
    src.includes("onLike?:") || src.includes("onLike:"),
    "ReviewCard has onLike prop"
  );
  assert(
    src.includes("onBookmark?:") || src.includes("onBookmark:"),
    "ReviewCard has onBookmark prop"
  );

  // Verify it uses StarDisplay
  assert(
    src.includes("StarDisplay"),
    "ReviewCard uses StarDisplay component"
  );

  // Verify it uses UserAvatar
  assert(
    src.includes("UserAvatar"),
    "ReviewCard uses UserAvatar component"
  );

  // Verify it uses ReviewPhotoGrid
  assert(
    src.includes("ReviewPhotoGrid"),
    "ReviewCard uses ReviewPhotoGrid component"
  );

  // Verify body truncation
  assert(
    src.includes("shouldTruncate") && src.includes("200"),
    "ReviewCard truncates body text at 200 chars"
  );

  // Verify like/bookmark action buttons
  assert(
    src.includes("Heart") && src.includes("Bookmark"),
    "ReviewCard has Heart and Bookmark action buttons"
  );

  // Verify double-tap to like
  assert(
    src.includes("handleDoubleTap") || src.includes("doubleTap"),
    "ReviewCard supports double-tap to like"
  );

  // Verify hover lift effect
  assert(
    src.includes("hover:translate-y") || src.includes("hover:shadow"),
    "ReviewCard has hover lift/shadow effect"
  );
}

// ═════════════════════════════════════════════════════
// 4. ReviewForm — exports, props
// ═════════════════════════════════════════════════════
console.log("\n--- 4. ReviewForm ---");

{
  const src = readFile(REVIEW_COMPONENTS, "review-form.tsx");

  assert(src.length > 0, "review-form.tsx exists and has content");

  assert(
    src.includes("export function ReviewForm"),
    "ReviewForm is a named export function"
  );

  // Verify required props
  assert(
    src.includes("preselectedItemId?:") || src.includes("preselectedItemId:"),
    "ReviewForm has preselectedItemId prop"
  );
  assert(
    src.includes("preselectedCategory?:") || src.includes("preselectedCategory:"),
    "ReviewForm has preselectedCategory prop"
  );

  // Verify category picker
  assert(
    src.includes("SEED_CATEGORIES"),
    "ReviewForm uses SEED_CATEGORIES for category picker"
  );

  // Verify Fuse.js search
  assert(
    src.includes("Fuse") && src.includes("fuse.js"),
    "ReviewForm uses Fuse.js for fuzzy item search"
  );

  // Verify StarRating usage
  assert(
    src.includes("StarRating"),
    "ReviewForm uses StarRating component"
  );

  // Verify photo upload
  assert(
    src.includes("fileInputRef") && src.includes('type="file"'),
    "ReviewForm has photo upload input"
  );

  // Verify character counter
  assert(
    src.includes("bodyCharCount") && src.includes("MAX_REVIEW_BODY_LENGTH"),
    "ReviewForm has character counter for review body"
  );

  // Verify tag input
  assert(
    src.includes("tagInput") && src.includes("handleAddTag"),
    "ReviewForm has tag input functionality"
  );

  // Verify tag suggestions from STARTER_TAGS
  assert(
    src.includes("STARTER_TAGS"),
    "ReviewForm uses STARTER_TAGS for tag suggestions"
  );

  // Verify submit button
  assert(
    src.includes('type="submit"') && src.includes("Post Review"),
    "ReviewForm has submit button with 'Post Review' text"
  );
}

// ═════════════════════════════════════════════════════
// 5. ReviewPhotoGrid — exports, props
// ═════════════════════════════════════════════════════
console.log("\n--- 5. ReviewPhotoGrid ---");

{
  const src = readFile(REVIEW_COMPONENTS, "review-photo-grid.tsx");

  assert(src.length > 0, "review-photo-grid.tsx exists and has content");

  assert(
    src.includes("export function ReviewPhotoGrid"),
    "ReviewPhotoGrid is a named export function"
  );

  // Verify required props
  assert(
    src.includes("photoUrls: string[]"),
    "ReviewPhotoGrid has photoUrls prop typed as string[]"
  );
  assert(
    src.includes("onPhotoClick?:") || src.includes("onPhotoClick:"),
    "ReviewPhotoGrid has onPhotoClick prop"
  );

  // Verify fullscreen viewer
  assert(
    src.includes("Dialog") && src.includes("fullscreenIndex"),
    "ReviewPhotoGrid has fullscreen photo viewer with Dialog"
  );

  // Verify navigation dots
  assert(
    src.includes("rounded-full") && src.includes("setFullscreenIndex"),
    "ReviewPhotoGrid has navigation dots in fullscreen viewer"
  );

  // Verify responsive grid layout
  assert(
    src.includes("grid-cols-1") && src.includes("grid-cols-2"),
    "ReviewPhotoGrid has responsive grid columns"
  );

  // Verify max 4 photos
  assert(
    src.includes("slice(0, 4)"),
    "ReviewPhotoGrid limits display to 4 photos"
  );
}

// ═════════════════════════════════════════════════════
// 6. FeedList — exports, 'use client', InfiniteScroll
// ═════════════════════════════════════════════════════
console.log("\n--- 6. FeedList ---");

{
  const src = readFile(FEED_COMPONENTS, "feed-list.tsx");

  assert(src.length > 0, "feed-list.tsx exists and has content");

  assert(
    src.includes("export function FeedList"),
    "FeedList is a named export function"
  );

  assert(
    src.trimStart().startsWith('"use client"'),
    "FeedList has 'use client' directive"
  );

  // Verify InfiniteScroll usage
  assert(
    src.includes("InfiniteScroll") && src.includes("@/shared/components/infinite-scroll"),
    "FeedList imports and uses InfiniteScroll"
  );

  // Verify it uses feed store
  assert(
    src.includes("useFeedStore"),
    "FeedList uses useFeedStore for state management"
  );

  // Verify it uses auth store
  assert(
    src.includes("useAuthStore"),
    "FeedList uses useAuthStore for user context"
  );

  // Verify staggered entrance animation
  assert(
    src.includes("STAGGER_DELAY") || src.includes("stagger"),
    "FeedList has staggered entrance animation"
  );

  // Verify pull-to-refresh
  assert(
    src.includes("pullDistance") && src.includes("handleRefresh"),
    "FeedList implements pull-to-refresh"
  );

  // Verify scroll position preservation
  assert(
    src.includes("scrollY") && src.includes("setScrollY"),
    "FeedList preserves scroll position"
  );

  // Verify empty state
  assert(
    src.includes("FeedEmpty"),
    "FeedList renders FeedEmpty for empty state"
  );
}

// ═════════════════════════════════════════════════════
// 7. FeedCard — exports, wraps ReviewCard
// ═════════════════════════════════════════════════════
console.log("\n--- 7. FeedCard ---");

{
  const src = readFile(FEED_COMPONENTS, "feed-card.tsx");

  assert(src.length > 0, "feed-card.tsx exists and has content");

  assert(
    src.includes("export function FeedCard"),
    "FeedCard is a named export function"
  );

  // Verify it wraps ReviewCard
  assert(
    src.includes("ReviewCard") && src.includes("@/features/review/components/review-card"),
    "FeedCard imports and renders ReviewCard"
  );

  // Verify FeedCardWithDiscovery export
  assert(
    src.includes("export function FeedCardWithDiscovery"),
    "FeedCardWithDiscovery is also exported"
  );

  // Verify discovery card interspersion
  assert(
    src.includes("DiscoveryCard") || src.includes("getDiscoveryCard"),
    "FeedCard has discovery card interspersion logic"
  );

  // Verify user-suggestion and trending types
  assert(
    src.includes("user-suggestion") && src.includes("trending"),
    "FeedCard supports user-suggestion and trending discovery cards"
  );
}

// ═════════════════════════════════════════════════════
// 8. FeedEmpty — exports, Lucide icon, CTA button
// ═════════════════════════════════════════════════════
console.log("\n--- 8. FeedEmpty ---");

{
  const src = readFile(FEED_COMPONENTS, "feed-empty.tsx");

  assert(src.length > 0, "feed-empty.tsx exists and has content");

  assert(
    src.includes("export function FeedEmpty"),
    "FeedEmpty is a named export function"
  );

  // Verify Lucide icon
  assert(
    src.includes("Compass") && src.includes("lucide-react"),
    "FeedEmpty uses Compass icon from lucide-react"
  );

  // Verify icon size
  assert(
    src.includes("size={48}"),
    "FeedEmpty Compass icon is 48px"
  );

  // Verify CTA button
  assert(
    src.includes("Button") && src.includes("@/shared/ui/button"),
    "FeedEmpty uses Button from shared UI"
  );

  // Verify link to discover page
  assert(
    src.includes("/discover") && src.includes("Browse items"),
    "FeedEmpty has 'Browse items' CTA linking to /discover"
  );

  // Verify empty state messaging
  assert(
    src.includes("Your feed is empty"),
    "FeedEmpty displays 'Your feed is empty' message"
  );
}

// ═════════════════════════════════════════════════════
// 9. All components use 'use client' directive
// ═════════════════════════════════════════════════════
console.log("\n--- 9. 'use client' directives ---");

{
  const allFiles: Array<{ dir: string; file: string }> = [
    { dir: REVIEW_COMPONENTS, file: "star-rating.tsx" },
    { dir: REVIEW_COMPONENTS, file: "star-display.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-card.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-form.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-photo-grid.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-list.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-card.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-empty.tsx" },
  ];

  for (const { dir, file } of allFiles) {
    const src = readFile(dir, file);
    assert(
      src.trimStart().startsWith('"use client"'),
      `${file} has 'use client' directive`
    );
  }
}

// ═════════════════════════════════════════════════════
// 10. No forbidden patterns (raw hex, gray-scale classes)
// ═════════════════════════════════════════════════════
console.log("\n--- 10. Forbidden patterns ---");

{
  const allFiles: Array<{ dir: string; file: string }> = [
    { dir: REVIEW_COMPONENTS, file: "star-rating.tsx" },
    { dir: REVIEW_COMPONENTS, file: "star-display.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-card.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-form.tsx" },
    { dir: REVIEW_COMPONENTS, file: "review-photo-grid.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-list.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-card.tsx" },
    { dir: FEED_COMPONENTS, file: "feed-empty.tsx" },
  ];

  for (const { dir, file } of allFiles) {
    const src = readFile(dir, file);

    // Check for raw hex color values in className attributes
    const lines = src.split("\n");
    let hasRawHex = false;
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("import")) continue;
      if (trimmed.includes("className") && /#[0-9a-fA-F]{3,8}/.test(trimmed)) {
        hasRawHex = true;
        break;
      }
    }
    assert(
      !hasRawHex,
      `${file}: no raw hex colors in className attributes`
    );

    // Check for gray-scale Tailwind utility classes
    const grayPattern = /\bgray-\d{2,3}\b/;
    assert(
      !grayPattern.test(src),
      `${file}: no gray-NNN Tailwind classes`
    );

    // Check for text-gray/bg-gray/border-gray variants
    const grayClassPattern = /(text|bg|border|ring)-gray/;
    assert(
      !grayClassPattern.test(src),
      `${file}: no text-gray/bg-gray/border-gray classes`
    );

    // Check for raw color scale classes (slate, zinc, stone, neutral)
    const rawScalePattern = /(text|bg|border|ring)-(slate|zinc|stone|neutral)-\d/;
    assert(
      !rawScalePattern.test(src),
      `${file}: no raw color scale classes (slate/zinc/stone/neutral)`
    );
  }
}

// ═════════════════════════════════════════════════════
// 11. TypeScript compilation
// ═════════════════════════════════════════════════════
console.log("\n--- 11. TypeScript compilation ---");

{
  const targetDirs = [
    "src/features/review/components/",
    "src/features/feed/components/",
  ];

  try {
    execSync("npx tsc --noEmit 2>&1", {
      encoding: "utf-8",
      cwd: PROJECT_ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });
    assert(true, "npx tsc --noEmit exits cleanly (no errors)");
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number };
    const fullOutput = (e.stdout || "") + (e.stderr || "");
    // Check if errors are only in our component files
    const componentErrors = fullOutput
      .split("\n")
      .filter((line) =>
        targetDirs.some((dir) => line.includes(dir)) &&
        line.includes("error TS")
      );

    if (componentErrors.length === 0) {
      assert(
        true,
        "npx tsc --noEmit: no errors in review/feed component files (pre-existing errors in other files ignored)"
      );
    } else {
      assert(
        false,
        `npx tsc --noEmit: ${componentErrors.length} error(s) in review/feed components:\n    ${componentErrors.join("\n    ")}`
      );
    }
  }
}

// ═════════════════════════════════════════════════════
// Summary
// ═════════════════════════════════════════════════════
console.log("\n" + "=".repeat(50));
console.log(`RESULTS: ${passed} passed, ${failed} failed`);

if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
}

console.log("=".repeat(50));

process.exit(failed > 0 ? 1 : 0);
