/**
 * Tests for content pages: Feed, Item detail, Review (new), and Cron route.
 *
 * Covers:
 * 1. Feed page exports default function, imports FeedList
 * 2. Item page exports default async function, imports getItemById / ItemDetail / ItemReviewList
 * 3. Review page is a "use client" component, imports ReviewForm
 * 4. Cron route exports GET handler, checks CRON_SECRET, returns JSON
 * 5. Feed page renders FeedList (client component fetches FeedItem[] internally)
 * 6. Item page calls notFound() when item doesn't exist
 * 7. Review page reads searchParams.item for pre-selection
 * 8. Cron route returns 401 for invalid secret
 * 9. TypeScript compilation passes
 *
 * Run with: npx tsx tests/test-content-pages.ts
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

const ROOT = path.resolve(__dirname, "..");

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
}

// ─────────────────────────────────────────────────────
// 1. Feed page — exports default function, imports FeedList
// ─────────────────────────────────────────────────────

console.log("\n── Feed page (src/app/(app)/page.tsx) ──");

const feedPageSrc = readSource("src/app/(app)/page.tsx");

assert(
  /export\s+default\s+function\s+\w+/.test(feedPageSrc),
  "Feed page exports a default function"
);

assert(
  feedPageSrc.includes("FeedList"),
  "Feed page imports/uses FeedList"
);

assert(
  feedPageSrc.includes("@/features/feed/components/feed-list"),
  "Feed page imports FeedList from correct module path"
);

// ─────────────────────────────────────────────────────
// 2. Item page — exports default async function, imports key modules
// ─────────────────────────────────────────────────────

console.log("\n── Item page (src/app/(app)/item/[id]/page.tsx) ──");

const itemPageSrc = readSource("src/app/(app)/item/[id]/page.tsx");

assert(
  /export\s+default\s+async\s+function\s+\w+/.test(itemPageSrc),
  "Item page exports a default async function"
);

assert(
  itemPageSrc.includes("getItemById"),
  "Item page imports getItemById"
);

assert(
  itemPageSrc.includes("ItemDetail"),
  "Item page imports ItemDetail"
);

assert(
  itemPageSrc.includes("ItemReviewList"),
  "Item page imports ItemReviewList"
);

assert(
  itemPageSrc.includes("@/features/item/lib/item-queries"),
  "Item page imports from item-queries module"
);

assert(
  itemPageSrc.includes("@/features/item/components/item-detail"),
  "Item page imports from item-detail component module"
);

assert(
  itemPageSrc.includes("@/features/item/components/item-review-list"),
  "Item page imports from item-review-list component module"
);

// ─────────────────────────────────────────────────────
// 3. Review page — "use client", imports ReviewForm
// ─────────────────────────────────────────────────────

console.log("\n── Review page (src/app/(app)/review/new/page.tsx) ──");

const reviewPageSrc = readSource("src/app/(app)/review/new/page.tsx");

assert(
  reviewPageSrc.trimStart().startsWith('"use client"'),
  "Review page has 'use client' directive at the top"
);

assert(
  reviewPageSrc.includes("ReviewForm"),
  "Review page imports/uses ReviewForm"
);

assert(
  reviewPageSrc.includes("@/features/review/components/review-form"),
  "Review page imports ReviewForm from correct module path"
);

// ─────────────────────────────────────────────────────
// 4. Cron route — exports GET handler, checks CRON_SECRET, returns JSON
// ─────────────────────────────────────────────────────

console.log("\n── Cron route (src/app/api/cron/refresh-taste/route.ts) ──");

const cronRouteSrc = readSource("src/app/api/cron/refresh-taste/route.ts");

assert(
  /export\s+async\s+function\s+GET/.test(cronRouteSrc),
  "Cron route exports async GET handler"
);

assert(
  cronRouteSrc.includes("CRON_SECRET"),
  "Cron route references CRON_SECRET for auth"
);

assert(
  cronRouteSrc.includes("Response.json"),
  "Cron route returns JSON via Response.json"
);

assert(
  cronRouteSrc.includes("authorization"),
  "Cron route reads the authorization header"
);

assert(
  /Bearer\s/.test(cronRouteSrc) || cronRouteSrc.includes("`Bearer"),
  "Cron route uses Bearer token pattern"
);

// ─────────────────────────────────────────────────────
// 5. Feed page renders FeedList (client component fetches FeedItem[] internally)
// ─────────────────────────────────────────────────────

console.log("\n── Feed page data flow ──");

// The feed page renders <FeedList /> which internally fetches FeedItem[] via getFeedForUser.
// Verify FeedList is a client component that imports getFeedForUser and uses FeedItem type.
const feedListSrc = readSource("src/features/feed/components/feed-list.tsx");

assert(
  feedListSrc.trimStart().startsWith('"use client"'),
  "FeedList is a client component ('use client')"
);

assert(
  feedListSrc.includes("getFeedForUser"),
  "FeedList imports getFeedForUser for data fetching"
);

assert(
  feedListSrc.includes("FeedItem"),
  "FeedList uses FeedItem type"
);

// The feed page renders FeedList as its sole content
assert(
  feedPageSrc.includes("<FeedList"),
  "Feed page renders <FeedList /> component"
);

// ─────────────────────────────────────────────────────
// 6. Item page calls notFound() when item doesn't exist
// ─────────────────────────────────────────────────────

console.log("\n── Item page notFound() handling ──");

assert(
  itemPageSrc.includes('from "next/navigation"') &&
    itemPageSrc.includes("notFound"),
  "Item page imports notFound from next/navigation"
);

// Check that notFound() is called after the item lookup
assert(
  itemPageSrc.includes("notFound()"),
  "Item page calls notFound()"
);

// Verify there are TWO notFound() calls: one for invalid ID, one for missing item
const notFoundCalls = (itemPageSrc.match(/notFound\(\)/g) || []).length;
assert(
  notFoundCalls >= 2,
  `Item page has at least 2 notFound() calls (invalid id + missing item), found ${notFoundCalls}`
);

// Verify the invalid-ID guard: NaN or <= 0 triggers notFound()
assert(
  itemPageSrc.includes("Number.isNaN") || itemPageSrc.includes("isNaN"),
  "Item page validates item ID is a valid number"
);

// Verify the null-item guard: !item → notFound()
assert(
  /if\s*\(\s*!item\s*\)/.test(itemPageSrc),
  "Item page checks for null item before rendering"
);

// ─────────────────────────────────────────────────────
// 7. Review page reads searchParams.item for pre-selection
// ─────────────────────────────────────────────────────

console.log("\n── Review page searchParams handling ──");

assert(
  reviewPageSrc.includes("useSearchParams"),
  "Review page uses useSearchParams hook"
);

assert(
  reviewPageSrc.includes('.get("item")') || reviewPageSrc.includes(".get('item')"),
  "Review page reads 'item' from search params"
);

assert(
  reviewPageSrc.includes("preselectedItemId"),
  "Review page passes preselectedItemId to ReviewForm"
);

// Verify Number() conversion for the item ID
assert(
  reviewPageSrc.includes("Number(itemId)") || reviewPageSrc.includes("Number(item"),
  "Review page converts item param to a number"
);

// ─────────────────────────────────────────────────────
// 8. Cron route returns 401 for invalid secret
// ─────────────────────────────────────────────────────

console.log("\n── Cron route 401 response ──");

assert(
  cronRouteSrc.includes("401"),
  "Cron route includes 401 status code"
);

assert(
  cronRouteSrc.includes("Unauthorized") || cronRouteSrc.includes("unauthorized"),
  "Cron route returns an Unauthorized error message"
);

// Verify the auth comparison pattern: if header !== expected → 401
assert(
  /authHeader\s*!==\s*expectedToken/.test(cronRouteSrc) ||
    /authorization.*!==/.test(cronRouteSrc) ||
    cronRouteSrc.includes("!== expectedToken"),
  "Cron route compares auth header against expected token"
);

// Verify 401 is in the context of a Response.json call with status
assert(
  /Response\.json\([^)]*,\s*\{\s*status:\s*401\s*\}/.test(cronRouteSrc),
  "Cron route returns Response.json with status: 401"
);

// ─────────────────────────────────────────────────────
// 9. TypeScript compilation passes
// ─────────────────────────────────────────────────────

console.log("\n── TypeScript compilation ──");

try {
  execSync("npx tsc --noEmit 2>&1", { cwd: ROOT, encoding: "utf-8" });
  assert(true, "TypeScript compilation passes (npx tsc --noEmit)");
} catch (err: unknown) {
  const stderr =
    err instanceof Error && "stdout" in err
      ? (err as { stdout: string }).stdout
      : String(err);
  console.error("  tsc output:", stderr.slice(0, 500));
  assert(false, "TypeScript compilation passes (npx tsc --noEmit)");
}

// ─────────────────────────────────────────────────────
// Report
// ─────────────────────────────────────────────────────

console.log("\n════════════════════════════════════════");
console.log(`  Content-pages tests: ${passed} passed, ${failed} failed`);
if (failures.length > 0) {
  console.log("  Failures:");
  failures.forEach((f) => console.log(`    • ${f}`));
}
console.log("════════════════════════════════════════\n");

process.exit(failed > 0 ? 1 : 0);
