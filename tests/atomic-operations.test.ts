/**
 * Tests for atomic operations and sentinel ID elimination.
 *
 * Verifies:
 * 1. updateReview uses RPC (upsert_review_ratings) instead of delete+insert
 * 2. updateReview RPC error handling returns { success: false } without rollback
 * 3. updateProfileGrid uses RPC (upsert_profile_grid) instead of delete+insert
 * 4. New item uses null (not -1) as sentinel for "create new item"
 * 5. createReview with null itemId creates the item first, then the review
 *
 * Run with: npx tsx tests/atomic-operations.test.ts
 */

import * as fs from "fs";
import * as path from "path";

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
// Source file readers
// ─────────────────────────────────────────────────────

const ROOT = path.resolve(__dirname, "..");

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
}

// ─────────────────────────────────────────────────────
// Test 1: updateReview uses RPC for dimension ratings
// ─────────────────────────────────────────────────────

console.log("\n── Test 1: updateReview uses atomic RPC ──");

{
  const src = readSource("src/features/review/actions/review-actions.ts");

  // Find the updateReview function body (from "export async function updateReview" to the next export or end)
  const updateReviewStart = src.indexOf("export async function updateReview");
  assert(updateReviewStart !== -1, "updateReview function exists in review-actions.ts");

  // Get the function body (up to the next export)
  const afterUpdateReview = src.slice(updateReviewStart);
  const nextExport = afterUpdateReview.indexOf("\nexport ", 1);
  const updateReviewBody = nextExport !== -1
    ? afterUpdateReview.slice(0, nextExport)
    : afterUpdateReview;

  // Verify RPC call is present
  const usesRpc = updateReviewBody.includes(".rpc('upsert_review_ratings'") ||
                  updateReviewBody.includes('.rpc("upsert_review_ratings"');
  assert(usesRpc, "updateReview calls supabase.rpc('upsert_review_ratings')");

  // Verify RPC passes p_review_id parameter
  const passesReviewId = updateReviewBody.includes("p_review_id");
  assert(passesReviewId, "updateReview passes p_review_id to RPC");

  // Verify RPC passes p_ratings parameter
  const passesRatings = updateReviewBody.includes("p_ratings");
  assert(passesRatings, "updateReview passes p_ratings to RPC");

  // Verify NO separate .delete() call on review_ratings within updateReview
  // Look for .from("review_ratings").delete() or .from('review_ratings').delete() pattern
  const hasDeleteReviewRatings =
    updateReviewBody.includes('.from("review_ratings")') &&
    updateReviewBody.includes(".delete()");
  const hasDeleteReviewRatingsAlt =
    updateReviewBody.includes(".from('review_ratings')") &&
    updateReviewBody.includes(".delete()");
  assert(
    !hasDeleteReviewRatings && !hasDeleteReviewRatingsAlt,
    "updateReview does NOT use .delete() on review_ratings (no delete+insert pattern)"
  );

  // Verify NO separate .insert() call on review_ratings within updateReview
  const hasInsertReviewRatings =
    (updateReviewBody.includes('.from("review_ratings")') ||
     updateReviewBody.includes(".from('review_ratings')")) &&
    updateReviewBody.includes(".insert(");
  assert(
    !hasInsertReviewRatings,
    "updateReview does NOT use .insert() on review_ratings (no delete+insert pattern)"
  );

  // Verify the RPC is used within the dimensionRatings branch
  const dimensionRatingsBlock = updateReviewBody.slice(
    updateReviewBody.indexOf("dimensionRatings !== undefined")
  );
  const rpcInBlock = dimensionRatingsBlock.includes("upsert_review_ratings");
  assert(rpcInBlock, "RPC call is inside the dimensionRatings handling block");
}

// ─────────────────────────────────────────────────────
// Test 2: updateReview RPC error handling
// ─────────────────────────────────────────────────────

console.log("\n── Test 2: updateReview RPC error handling ──");

{
  const src = readSource("src/features/review/actions/review-actions.ts");

  const updateReviewStart = src.indexOf("export async function updateReview");
  const afterUpdateReview = src.slice(updateReviewStart);
  const nextExport = afterUpdateReview.indexOf("\nexport ", 1);
  const updateReviewBody = nextExport !== -1
    ? afterUpdateReview.slice(0, nextExport)
    : afterUpdateReview;

  // After the RPC call, check error handling returns { success: false }
  const rpcCallIndex = updateReviewBody.indexOf("upsert_review_ratings");
  assert(rpcCallIndex !== -1, "RPC call found for error handling analysis");

  const afterRpc = updateReviewBody.slice(rpcCallIndex);

  // Verify it checks for ratingsError
  const checksError = afterRpc.includes("ratingsError");
  assert(checksError, "updateReview checks for RPC error (ratingsError)");

  // Verify error returns { success: false, error: ratingsError.message }
  const returnsError = afterRpc.includes("success: false") && afterRpc.includes("ratingsError.message");
  assert(returnsError, "updateReview returns { success: false, error: ratingsError.message } on RPC error");

  // Verify NO manual rollback (no .delete() after RPC error)
  // In the old delete+insert pattern, a failed insert would trigger rollback.
  // With atomic RPC, no rollback is needed — the DB handles atomicity.
  const afterRpcError = afterRpc.slice(afterRpc.indexOf("ratingsError"));
  const hasRollbackDelete = afterRpcError.includes('.delete()');
  assert(!hasRollbackDelete, "updateReview does NOT perform manual rollback on RPC error (atomic)");

  // Verify the success path returns { success: true }
  const returnsSuccess = updateReviewBody.includes("success: true, data: undefined");
  assert(returnsSuccess, "updateReview returns { success: true, data: undefined } on success");
}

// ─────────────────────────────────────────────────────
// Test 3: updateProfileGrid uses RPC
// ─────────────────────────────────────────────────────

console.log("\n── Test 3: updateProfileGrid uses atomic RPC ──");

{
  const src = readSource("src/features/profile/actions/profile-actions.ts");

  // Find the updateProfileGrid function
  const funcStart = src.indexOf("export async function updateProfileGrid");
  assert(funcStart !== -1, "updateProfileGrid function exists in profile-actions.ts");

  // Get the function body
  const afterFunc = src.slice(funcStart);
  const nextExport = afterFunc.indexOf("\nexport ", 1);
  const funcBody = nextExport !== -1 ? afterFunc.slice(0, nextExport) : afterFunc;

  // Verify RPC call is present
  const usesRpc = funcBody.includes(".rpc('upsert_profile_grid'") ||
                  funcBody.includes('.rpc("upsert_profile_grid"');
  assert(usesRpc, "updateProfileGrid calls supabase.rpc('upsert_profile_grid')");

  // Verify RPC passes p_profile_id parameter
  const passesProfileId = funcBody.includes("p_profile_id");
  assert(passesProfileId, "updateProfileGrid passes p_profile_id to RPC");

  // Verify RPC passes p_items parameter
  const passesItems = funcBody.includes("p_items");
  assert(passesItems, "updateProfileGrid passes p_items to RPC");

  // Verify NO separate delete+insert pattern on profile_grid_items
  const hasDelete =
    (funcBody.includes('.from("profile_grid_items")') ||
     funcBody.includes(".from('profile_grid_items')")) &&
    funcBody.includes(".delete()");
  assert(!hasDelete, "updateProfileGrid does NOT use .delete() on profile_grid_items");

  const hasInsert =
    (funcBody.includes('.from("profile_grid_items")') ||
     funcBody.includes(".from('profile_grid_items')")) &&
    funcBody.includes(".insert(");
  assert(!hasInsert, "updateProfileGrid does NOT use .insert() on profile_grid_items");

  // Verify error handling returns { success: false }
  const checksError = funcBody.includes("if (error)") && funcBody.includes("success: false");
  assert(checksError, "updateProfileGrid returns { success: false } on RPC error");

  // Verify success returns { success: true }
  const returnsSuccess = funcBody.includes("success: true, data: undefined");
  assert(returnsSuccess, "updateProfileGrid returns { success: true, data: undefined } on success");
}

// ─────────────────────────────────────────────────────
// Test 4: New item uses null, not -1 (sentinel elimination)
// ─────────────────────────────────────────────────────

console.log("\n── Test 4: Sentinel ID (-1) eliminated, null used instead ──");

{
  // 4a: Verify review-form.tsx uses null for new items
  const formSrc = readSource("src/features/review/components/review-form.tsx");

  // The ItemOption interface should have id: number | null (not just number)
  const hasNullableId = formSrc.includes("id: number | null");
  assert(hasNullableId, "ReviewForm ItemOption.id is number | null (supports null)");

  // New item creation should set id: null
  const setsIdNull = formSrc.includes("id: null");
  assert(setsIdNull, "ReviewForm sets id: null for newly created items");

  // Should NOT use -1 as sentinel
  const usesMinusOne = formSrc.includes("id: -1");
  assert(!usesMinusOne, "ReviewForm does NOT use id: -1 as sentinel value");

  // The submit handler should check for null, not -1
  const checksNull = formSrc.includes("selectedItem.id === null");
  assert(checksNull, "ReviewForm submit handler checks selectedItem.id === null for new items");

  // Should NOT check for -1
  const checksMinusOne = formSrc.includes("=== -1") || formSrc.includes("== -1");
  assert(!checksMinusOne, "ReviewForm does NOT check for -1 anywhere");

  // 4b: Verify createReview action accepts null itemId
  const actionSrc = readSource("src/features/review/actions/review-actions.ts");

  const acceptsNullItemId = actionSrc.includes("itemId: number | null");
  assert(acceptsNullItemId, "createReview accepts itemId: number | null");

  // 4c: Verify NO -1 sentinel in the action
  const actionUsesMinusOne = actionSrc.includes("=== -1") || actionSrc.includes("== -1");
  assert(!actionUsesMinusOne, "review-actions.ts does NOT reference -1 sentinel value");

  // 4d: Verify no -1 sentinel in the entire src/ tree
  const srcFiles = findTsFiles(path.join(ROOT, "src"));
  let fileWithMinusOneSentinel: string | null = null;
  for (const filePath of srcFiles) {
    const content = fs.readFileSync(filePath, "utf-8");
    // Look specifically for id: -1 pattern (not general negative numbers)
    if (content.includes("id: -1") || content.includes("itemId: -1") || content.includes("itemId === -1")) {
      fileWithMinusOneSentinel = filePath;
      break;
    }
  }
  assert(
    fileWithMinusOneSentinel === null,
    `No file in src/ uses -1 as a sentinel ID${fileWithMinusOneSentinel ? ` (found in ${fileWithMinusOneSentinel})` : ""}`
  );
}

// Helper: recursively find .ts/.tsx files
function findTsFiles(dir: string): string[] {
  const results: string[] = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && entry.name !== "node_modules" && entry.name !== ".next") {
      results.push(...findTsFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))) {
      results.push(fullPath);
    }
  }
  return results;
}

// ─────────────────────────────────────────────────────
// Test 5: createReview with null itemId creates item first
// ─────────────────────────────────────────────────────

console.log("\n── Test 5: createReview with null itemId creates item first ──");

{
  const src = readSource("src/features/review/actions/review-actions.ts");

  // Find createReview function body
  const funcStart = src.indexOf("export async function createReview");
  assert(funcStart !== -1, "createReview function exists");

  const afterFunc = src.slice(funcStart);
  const nextExport = afterFunc.indexOf("\nexport ", 1);
  const funcBody = nextExport !== -1 ? afterFunc.slice(0, nextExport) : afterFunc;

  // 5a: Verify the function accepts null itemId
  assert(funcBody.includes("itemId: number | null"), "createReview signature accepts itemId: number | null");

  // 5b: Verify null/undefined check for itemId
  const checksNull = funcBody.includes("itemId === null") || funcBody.includes("itemId === undefined");
  assert(checksNull, "createReview checks if itemId is null/undefined");

  // 5c: When itemId is null, verify it requires newItemName and newItemCategorySlug
  const requiresNewItemFields = funcBody.includes("newItemName") && funcBody.includes("newItemCategorySlug");
  assert(requiresNewItemFields, "createReview accepts newItemName and newItemCategorySlug for new items");

  // 5d: Verify it looks up the category by slug
  const looksUpCategory = funcBody.includes('.from("categories")') || funcBody.includes(".from('categories')");
  assert(looksUpCategory, "createReview looks up category by slug when creating new item");

  const categorySlugLookup = funcBody.includes('.eq("slug"') || funcBody.includes(".eq('slug'");
  assert(categorySlugLookup, "createReview queries categories by slug");

  // 5e: Verify it creates the new item
  const createsItem = funcBody.includes('.from("items")') || funcBody.includes(".from('items')");
  assert(createsItem, "createReview inserts into items table for new item");

  const itemInsert = funcBody.includes('.insert(') && createsItem;
  assert(itemInsert, "createReview calls .insert() to create the item");

  // 5f: Verify the new item's ID is assigned back
  const assignsNewItemId = funcBody.includes("itemId = newItem.id");
  assert(assignsNewItemId, "createReview assigns newly created item ID (itemId = newItem.id)");

  // 5g: Verify the review insert uses the resolved itemId (not null)
  const reviewInsert = funcBody.indexOf('.from("reviews")') !== -1 || funcBody.indexOf(".from('reviews')") !== -1;
  assert(reviewInsert, "createReview inserts into reviews table");

  const usesResolvedItemId = funcBody.includes("item_id: itemId");
  assert(usesResolvedItemId, "createReview uses resolved itemId (not null) when inserting review");

  // 5h: Verify error handling for category lookup failure
  const catErrorCheck = funcBody.includes("catError") || funcBody.includes("Invalid category");
  assert(catErrorCheck, "createReview handles invalid category error");

  // 5i: Verify error handling for item creation failure
  const itemErrorCheck = funcBody.includes("itemError") || funcBody.includes("Failed to create item");
  assert(itemErrorCheck, "createReview handles item creation error");

  // 5j: Verify the return type includes itemId
  const returnsItemId = funcBody.includes("itemId: number") || funcBody.includes("itemId: itemId");
  assert(returnsItemId, "createReview returns the itemId in the success result");

  // 5k: Verify the item creation happens BEFORE the review insert
  const itemFromIndex = funcBody.indexOf('.from("items")') !== -1
    ? funcBody.indexOf('.from("items")')
    : funcBody.indexOf(".from('items')");
  const reviewFromIndex = funcBody.indexOf('.from("reviews")') !== -1
    ? funcBody.indexOf('.from("reviews")')
    : funcBody.indexOf(".from('reviews')");

  if (itemFromIndex !== -1 && reviewFromIndex !== -1) {
    assert(
      itemFromIndex < reviewFromIndex,
      "createReview creates item BEFORE creating review (correct order)"
    );
  } else {
    assert(false, "createReview creates item BEFORE creating review (could not determine order)");
  }

  // 5l: Verify validation of newItemName when itemId is null
  const validatesNewItemName = funcBody.includes("newItemName?.trim()");
  assert(validatesNewItemName, "createReview validates newItemName is not empty when creating new item");
}

// ─────────────────────────────────────────────────────
// Results
// ─────────────────────────────────────────────────────

console.log("\n════════════════════════════════════════════");
console.log(`Results: ${passed} passed, ${failed} failed out of ${passed + failed}`);

if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
}

console.log("════════════════════════════════════════════\n");
process.exit(failed > 0 ? 1 : 0);
