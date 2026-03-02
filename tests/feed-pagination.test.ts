/**
 * Feed Pagination Cursor Tests
 *
 * Verifies that the feed pagination cursor is derived from the RETURNED
 * items (after scoring/sorting/slicing), NOT from the full over-fetch set.
 *
 * The feed algorithm:
 * 1. Fetches pageSize * 3 items from DB (over-fetch)
 * 2. Scores each item: similarityFactor * followBoost * recencyDecay + photoBonus
 * 3. Sorts by score DESC
 * 4. Returns only the top pageSize items
 * 5. Sets nextCursor = oldest created_at from the RETURNED page
 *
 * The cursor must come from the returned subset so that items discarded
 * by the scoring cutoff can be re-fetched on subsequent page calls.
 *
 * Run with: npx tsx tests/feed-pagination.test.ts
 */

// Make this file a module to avoid global scope conflicts with other test files
export {};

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

// ─────────────────────────────────────────────────────
// Replicate the feed scoring + cursor algorithm
// ─────────────────────────────────────────────────────

// Constants matching feed-queries.ts
const RECENCY_HALF_LIFE_MS = 48 * 60 * 60 * 1000;
const FOLLOW_BOOST = 3.0;
const PHOTO_BONUS = 0.1;

interface ScoredItem {
  id: number;
  createdAt: string;
  score: number;
}

/**
 * Replicates the scoring formula from feed-queries.ts:
 *   score = similarityFactor * followBoost * recencyDecay + photoBonus
 */
function computeScore(
  correlation: number,
  isFollowed: boolean,
  ageMs: number,
  hasPhotos: boolean
): number {
  const similarityFactor = 0.5 + (correlation + 1) / 2;
  const followBoost = isFollowed ? FOLLOW_BOOST : 1.0;
  const recencyDecay = Math.pow(0.5, ageMs / RECENCY_HALF_LIFE_MS);
  const photoBonus = hasPhotos ? PHOTO_BONUS : 0;
  return similarityFactor * followBoost * recencyDecay + photoBonus;
}

/**
 * Replicates the pagination cursor logic from feed-queries.ts (lines 233-250).
 * Takes scored items, sorts by score DESC, slices to pageSize,
 * and derives cursor from the RETURNED subset.
 */
function paginateFeed(
  scoredItems: ScoredItem[],
  pageSize: number
): { returnedIds: number[]; nextCursor: string | null } {
  // Sort by score descending (matching feed-queries.ts line 234)
  const sorted = [...scoredItems].sort((a, b) => b.score - a.score);

  // Take only the requested page size (matching line 237)
  const pageItems = sorted.slice(0, pageSize);

  // Cursor from the RETURNED page only (matching lines 244-248)
  let nextCursor: string | null = null;
  if (pageItems.length === pageSize) {
    const oldestReturned = pageItems.reduce((oldest, item) =>
      item.createdAt < oldest.createdAt ? item : oldest
    );
    nextCursor = oldestReturned.createdAt;
  }

  return {
    returnedIds: pageItems.map((item) => item.id),
    nextCursor,
  };
}

// ─────────────────────────────────────────────────────
// Helper: generate items with controlled scores/dates
// ─────────────────────────────────────────────────────

function makeItem(id: number, createdAt: string, score: number): ScoredItem {
  // Normalize to full ISO format (with .000Z) for consistent comparisons
  return { id, createdAt: new Date(createdAt).toISOString(), score };
}

/**
 * Generate N items with descending dates and varying scores.
 * Items are created with timestamps going back from a base time.
 * Score pattern allows controlling which items land in the returned page
 * vs. which are in the over-fetch discard set.
 */
function generateItems(
  count: number,
  baseTime: Date,
  scoreMapper: (index: number) => number
): ScoredItem[] {
  const items: ScoredItem[] = [];
  for (let i = 0; i < count; i++) {
    const time = new Date(baseTime.getTime() - i * 60 * 60 * 1000); // 1 hour apart
    items.push(makeItem(i + 1, time.toISOString(), scoreMapper(i)));
  }
  return items;
}

// ═════════════════════════════════════════════════════
// 1. nextCursor from returned items, NOT full over-fetch
// ═════════════════════════════════════════════════════
console.log("\n--- nextCursor from returned items ---");

{
  const pageSize = 20;
  const baseTime = new Date("2026-01-15T12:00:00Z");

  // Create 60 items (simulating pageSize * 3 over-fetch)
  // Items 1-20: HIGH scores (5.0-4.0) — these will be returned
  // Items 21-40: MEDIUM scores (2.0-1.0) — discarded by scoring
  // Items 41-60: LOW scores (0.5-0.1) — discarded by scoring
  const items = generateItems(60, baseTime, (i) => {
    if (i < 20) return 5.0 - i * 0.05;  // 5.0, 4.95, 4.90, ... (high scores)
    if (i < 40) return 2.0 - (i - 20) * 0.05; // 2.0, 1.95, ... (medium scores)
    return 0.5 - (i - 40) * 0.02; // 0.5, 0.48, ... (low scores)
  });

  const result = paginateFeed(items, pageSize);

  // Verify exactly 20 items returned
  assertEqual(result.returnedIds.length, pageSize, "Returns exactly pageSize items");

  // The returned items should be IDs 1-20 (highest scores)
  for (let i = 0; i < 20; i++) {
    assert(
      result.returnedIds.includes(i + 1),
      `Returned set includes high-score item ${i + 1}`
    );
  }

  // The oldest returned item is item 20 (created 19 hours before base)
  const oldestReturnedTime = new Date(baseTime.getTime() - 19 * 60 * 60 * 1000).toISOString();
  assertEqual(
    result.nextCursor,
    oldestReturnedTime,
    "nextCursor equals oldest createdAt from RETURNED 20 items"
  );

  // The oldest FETCHED item is item 60 (created 59 hours before base)
  const oldestFetchedTime = new Date(baseTime.getTime() - 59 * 60 * 60 * 1000).toISOString();
  assert(
    result.nextCursor !== oldestFetchedTime,
    "nextCursor is NOT the oldest from the full 60-item over-fetch set"
  );

  // Cursor should be NEWER than the oldest over-fetched item
  assert(
    result.nextCursor! > oldestFetchedTime,
    "Cursor is newer than oldest over-fetched item (allows re-fetch)"
  );
}

{
  // Same test with asymmetric scores: some old items score high, some new items score low
  const pageSize = 5;
  const baseTime = new Date("2026-02-01T00:00:00Z");

  // 15 items (3x over-fetch for pageSize=5)
  // Deliberately make OLDER items score HIGHER to verify cursor correctness
  const items: ScoredItem[] = [
    // Recent but low-scoring (discarded)
    makeItem(1, "2026-02-01T00:00:00Z", 0.1),  // newest, lowest score
    makeItem(2, "2026-01-31T23:00:00Z", 0.2),
    makeItem(3, "2026-01-31T22:00:00Z", 0.3),
    makeItem(4, "2026-01-31T21:00:00Z", 0.4),
    makeItem(5, "2026-01-31T20:00:00Z", 0.5),
    // Mid-age, mid-scoring (some returned, some discarded)
    makeItem(6, "2026-01-31T19:00:00Z", 3.0),
    makeItem(7, "2026-01-31T18:00:00Z", 3.5),
    makeItem(8, "2026-01-31T17:00:00Z", 4.0),
    makeItem(9, "2026-01-31T16:00:00Z", 4.5),
    makeItem(10, "2026-01-31T15:00:00Z", 2.0),
    // Old but high-scoring (returned)
    makeItem(11, "2026-01-31T14:00:00Z", 5.0),
    makeItem(12, "2026-01-31T13:00:00Z", 4.8),
    makeItem(13, "2026-01-31T12:00:00Z", 4.6),
    makeItem(14, "2026-01-31T11:00:00Z", 4.4),
    makeItem(15, "2026-01-31T10:00:00Z", 4.2),
  ];

  const result = paginateFeed(items, pageSize);

  // Top 5 by score: items 11 (5.0), 12 (4.8), 13 (4.6), 9 (4.5), 14 (4.4)
  assertEqual(result.returnedIds.length, 5, "Returns exactly 5 items");
  assert(result.returnedIds.includes(11), "Highest scorer (id=11, score=5.0) returned");
  assert(result.returnedIds.includes(12), "Second highest (id=12, score=4.8) returned");
  assert(result.returnedIds.includes(13), "Third highest (id=13, score=4.6) returned");
  assert(result.returnedIds.includes(9), "Fourth highest (id=9, score=4.5) returned");
  assert(result.returnedIds.includes(14), "Fifth highest (id=14, score=4.4) returned");

  // Oldest returned item: id=14 at 2026-01-31T11:00:00Z
  assertEqual(
    result.nextCursor,
    "2026-01-31T11:00:00.000Z",
    "Cursor is oldest createdAt from returned set (item 14)"
  );

  // NOT the oldest fetched item (id=15 at 2026-01-31T10:00:00Z)
  assert(
    result.nextCursor !== "2026-01-31T10:00:00.000Z",
    "Cursor is NOT the oldest fetched item (item 15 was discarded)"
  );

  // Item 15 (score=4.2, old) was discarded despite being fetched.
  // It should NOT be permanently skipped — the cursor allows it to be
  // re-fetched because cursor (11:00) is NEWER than item 15's time (10:00).
  assert(
    !result.returnedIds.includes(15),
    "Item 15 was correctly discarded (score=4.2 < cutoff)"
  );
}

// ═════════════════════════════════════════════════════
// 2. End of feed — fewer items than pageSize → null cursor
// ═════════════════════════════════════════════════════
console.log("\n--- End of feed ---");

{
  const pageSize = 20;
  const baseTime = new Date("2026-01-15T12:00:00Z");

  // Only 10 items available (less than pageSize of 20)
  const items = generateItems(10, baseTime, (i) => 5.0 - i * 0.1);

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 10, "Returns all 10 available items");
  assertEqual(result.nextCursor, null, "nextCursor is null when fewer items than pageSize");
}

{
  // Exactly pageSize items → cursor IS set (there might be more)
  const pageSize = 5;
  const baseTime = new Date("2026-01-15T12:00:00Z");

  const items = generateItems(5, baseTime, (i) => 5.0 - i * 0.1);

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 5, "Returns all 5 items");
  assert(result.nextCursor !== null, "nextCursor is set when exactly pageSize items returned");
}

{
  // pageSize - 1 items → cursor is null
  const pageSize = 5;
  const baseTime = new Date("2026-01-15T12:00:00Z");

  const items = generateItems(4, baseTime, (i) => 5.0 - i * 0.1);

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 4, "Returns all 4 items");
  assertEqual(result.nextCursor, null, "nextCursor is null when items < pageSize (4 < 5)");
}

{
  // Single item → null cursor
  const items = [makeItem(1, "2026-01-15T12:00:00Z", 5.0)];

  const result = paginateFeed(items, 20);

  assertEqual(result.returnedIds.length, 1, "Returns single item");
  assertEqual(result.nextCursor, null, "nextCursor is null for single item (1 < 20)");
}

// ═════════════════════════════════════════════════════
// 3. No items permanently skipped — cursor allows re-fetch
// ═════════════════════════════════════════════════════
console.log("\n--- No items permanently skipped ---");

{
  const pageSize = 3;

  // Page 1 fetch: 9 items (3x over-fetch)
  const page1Items: ScoredItem[] = [
    makeItem(1, "2026-01-15T09:00:00Z", 10.0), // returned (highest score)
    makeItem(2, "2026-01-15T08:00:00Z", 9.0),  // returned
    makeItem(3, "2026-01-15T07:00:00Z", 8.0),  // returned (oldest in page)
    makeItem(4, "2026-01-15T06:00:00Z", 1.0),  // discarded (low score)
    makeItem(5, "2026-01-15T05:00:00Z", 0.5),  // discarded
    makeItem(6, "2026-01-15T04:00:00Z", 0.3),  // discarded
    makeItem(7, "2026-01-15T03:00:00Z", 7.0),  // discarded (high score but below top 3)
    makeItem(8, "2026-01-15T02:00:00Z", 6.0),  // discarded
    makeItem(9, "2026-01-15T01:00:00Z", 5.0),  // discarded
  ];

  const page1 = paginateFeed(page1Items, pageSize);

  // Page 1 returns items 1, 2, 3 (top 3 by score: 10, 9, 8)
  assertEqual(page1.returnedIds.length, 3, "Page 1: returns 3 items");
  assert(page1.returnedIds.includes(1), "Page 1: item 1 returned");
  assert(page1.returnedIds.includes(2), "Page 1: item 2 returned");
  assert(page1.returnedIds.includes(3), "Page 1: item 3 returned");

  // Cursor is oldest returned = item 3 at 07:00
  assertEqual(
    page1.nextCursor,
    "2026-01-15T07:00:00.000Z",
    "Page 1 cursor: oldest returned item's createdAt"
  );

  // KEY INVARIANT: Items 4-9 were fetched but discarded.
  // Items 4, 5, 6 have createdAt BEFORE the cursor (06:00, 05:00, 04:00 < 07:00).
  // Using cursor with lt(created_at, cursor), these items WILL be re-fetched
  // on the next page call because their dates are less than the cursor.
  assert(
    "2026-01-15T06:00:00.000Z" < page1.nextCursor!,
    "Discarded item 4 (06:00) is before cursor (07:00) — will be re-fetched"
  );
  assert(
    "2026-01-15T05:00:00.000Z" < page1.nextCursor!,
    "Discarded item 5 (05:00) is before cursor — will be re-fetched"
  );
  assert(
    "2026-01-15T04:00:00.000Z" < page1.nextCursor!,
    "Discarded item 6 (04:00) is before cursor — will be re-fetched"
  );
  assert(
    "2026-01-15T03:00:00.000Z" < page1.nextCursor!,
    "Discarded item 7 (03:00) is before cursor — will be re-fetched"
  );
  assert(
    "2026-01-15T02:00:00.000Z" < page1.nextCursor!,
    "Discarded item 8 (02:00) is before cursor — will be re-fetched"
  );
  assert(
    "2026-01-15T01:00:00.000Z" < page1.nextCursor!,
    "Discarded item 9 (01:00) is before cursor — will be re-fetched"
  );

  // Simulate page 2: DB query with lt(created_at, cursor) would return items
  // with created_at < "2026-01-15T07:00:00Z", which includes items 4-9.
  // They get a second chance at ranking.
  const page2Items = page1Items.filter(
    (item) => item.createdAt < page1.nextCursor!
  );
  assertEqual(
    page2Items.length,
    6,
    "Page 2 re-fetches all 6 discarded items (none permanently skipped)"
  );
  assert(
    page2Items.some((item) => item.id === 7),
    "High-scoring item 7 (score=7.0) gets re-fetched for page 2"
  );
}

{
  // Verify that the old buggy behavior (cursor from full set) WOULD skip items
  const pageSize = 3;

  const items: ScoredItem[] = [
    makeItem(1, "2026-03-01T10:00:00Z", 10.0),
    makeItem(2, "2026-03-01T09:00:00Z", 9.0),
    makeItem(3, "2026-03-01T08:00:00Z", 8.0),
    makeItem(4, "2026-03-01T07:00:00Z", 0.1),  // low score, but should be re-fetchable
    makeItem(5, "2026-03-01T06:00:00Z", 7.0),  // discarded, high score
    makeItem(6, "2026-03-01T05:00:00Z", 6.0),  // discarded
  ];

  const result = paginateFeed(items, pageSize);

  // Returned: items 1 (10.0), 2 (9.0), 3 (8.0)
  // Cursor should be item 3's time: 08:00 (normalized by makeItem)
  assertEqual(
    result.nextCursor,
    new Date("2026-03-01T08:00:00Z").toISOString(),
    "Cursor from returned items (not full set)"
  );

  // If cursor were from the full set, it would be item 6's time (05:00).
  // That would mean items 4, 5 at 07:00 and 06:00 would NOT satisfy
  // lt(created_at, "05:00") — they'd be permanently skipped!
  // With the correct cursor (08:00), both items 4 and 5 satisfy
  // lt(created_at, "08:00"), so they will be re-fetched.
  const wouldBeRefetched = items.filter(
    (item) => item.createdAt < result.nextCursor! && !result.returnedIds.includes(item.id)
  );
  assertEqual(
    wouldBeRefetched.length,
    3,
    "All 3 discarded items (4, 5, 6) are re-fetchable with correct cursor"
  );

  // With buggy cursor from full set:
  const buggyCursor = items.reduce((oldest, item) =>
    item.createdAt < oldest.createdAt ? item : oldest
  ).createdAt;
  assertEqual(buggyCursor, new Date("2026-03-01T05:00:00Z").toISOString(), "Buggy cursor would be oldest fetched (05:00)");

  // With the buggy cursor (05:00), lt(created_at, "05:00") means only items
  // BEFORE 05:00 would be fetched. Items 4 (07:00), 5 (06:00), and 6 (05:00)
  // all have created_at >= "05:00", so NONE satisfy lt(created_at, "05:00").
  // All 3 discarded items would be permanently skipped!
  // But with the correct cursor (08:00), they satisfy lt(created_at, "08:00").
  const wouldNotBeRefetchedWithBug = items.filter(
    (item) => item.createdAt >= buggyCursor && item.createdAt < result.nextCursor! && !result.returnedIds.includes(item.id)
  );
  assertEqual(
    wouldNotBeRefetchedWithBug.length,
    3,
    "Buggy cursor would permanently skip all 3 discarded items (4, 5, 6)"
  );
}

// ═════════════════════════════════════════════════════
// 4. Empty feed — no items → empty array and null cursor
// ═════════════════════════════════════════════════════
console.log("\n--- Empty feed ---");

{
  const result = paginateFeed([], 20);

  assertEqual(result.returnedIds.length, 0, "Empty feed returns empty array");
  assertEqual(result.nextCursor, null, "Empty feed returns null cursor");
}

{
  // Verify the early return in getFeedForUser (line 95-97)
  // When reviews is null or empty, it returns { items: [], nextCursor: null }
  const result = paginateFeed([], 5);

  assertEqual(result.returnedIds.length, 0, "Empty feed (pageSize=5) returns empty array");
  assertEqual(result.nextCursor, null, "Empty feed (pageSize=5) returns null cursor");
}

// ═════════════════════════════════════════════════════
// 5. Scoring integration — verify score affects which items are returned
// ═════════════════════════════════════════════════════
console.log("\n--- Scoring integration ---");

{
  // Verify that scoring correctly determines which items make the cut
  const now = Date.now();
  const pageSize = 3;

  // 9 items with different characteristics
  const items: ScoredItem[] = [
    // Followed user with photos (highest boost) — oldest
    makeItem(1, new Date(now - 72 * 3600 * 1000).toISOString(),
      computeScore(0.5, true, 72 * 3600 * 1000, true)),
    // Regular user, recent, no photos
    makeItem(2, new Date(now - 1 * 3600 * 1000).toISOString(),
      computeScore(0, false, 1 * 3600 * 1000, false)),
    // High similarity, medium age
    makeItem(3, new Date(now - 24 * 3600 * 1000).toISOString(),
      computeScore(0.9, false, 24 * 3600 * 1000, false)),
    // Negative similarity, recent
    makeItem(4, new Date(now - 2 * 3600 * 1000).toISOString(),
      computeScore(-0.8, false, 2 * 3600 * 1000, false)),
    // Followed + recent (should be top scorer)
    makeItem(5, new Date(now - 0.5 * 3600 * 1000).toISOString(),
      computeScore(0, true, 0.5 * 3600 * 1000, false)),
    // Very old, even followed
    makeItem(6, new Date(now - 200 * 3600 * 1000).toISOString(),
      computeScore(0, true, 200 * 3600 * 1000, false)),
    // Medium everything
    makeItem(7, new Date(now - 12 * 3600 * 1000).toISOString(),
      computeScore(0.3, false, 12 * 3600 * 1000, true)),
    // Perfect similarity, quite old
    makeItem(8, new Date(now - 96 * 3600 * 1000).toISOString(),
      computeScore(1.0, false, 96 * 3600 * 1000, false)),
    // Zero similarity, very recent
    makeItem(9, new Date(now - 0.1 * 3600 * 1000).toISOString(),
      computeScore(0, false, 0.1 * 3600 * 1000, false)),
  ];

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 3, "Returns exactly 3 items");

  // Sort items by score to find expected top 3
  const sortedByScore = [...items].sort((a, b) => b.score - a.score);
  const expectedTopIds = sortedByScore.slice(0, 3).map((item) => item.id);

  for (const id of expectedTopIds) {
    assert(result.returnedIds.includes(id), `Top-3 item ${id} is in returned set`);
  }

  // Cursor should be the oldest createdAt among the top 3
  const topItems = items.filter((item) => expectedTopIds.includes(item.id));
  const oldestTopCreatedAt = topItems.reduce((oldest, item) =>
    item.createdAt < oldest.createdAt ? item : oldest
  ).createdAt;
  assertEqual(
    result.nextCursor,
    oldestTopCreatedAt,
    "Cursor matches oldest createdAt in top-3 returned items"
  );
}

// ═════════════════════════════════════════════════════
// 6. Cursor with identical timestamps
// ═════════════════════════════════════════════════════
console.log("\n--- Edge: identical timestamps ---");

{
  const pageSize = 3;

  // Items with same timestamp but different scores
  const items: ScoredItem[] = [
    makeItem(1, "2026-01-15T12:00:00.000Z", 5.0),
    makeItem(2, "2026-01-15T12:00:00.000Z", 4.0),
    makeItem(3, "2026-01-15T12:00:00.000Z", 3.0),
    makeItem(4, "2026-01-15T12:00:00.000Z", 2.0), // discarded
    makeItem(5, "2026-01-15T12:00:00.000Z", 1.0), // discarded
  ];

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 3, "Returns 3 items with identical timestamps");
  assert(result.returnedIds.includes(1), "Highest score returned");
  assert(result.returnedIds.includes(2), "Second highest returned");
  assert(result.returnedIds.includes(3), "Third highest returned");
  assertEqual(
    result.nextCursor,
    "2026-01-15T12:00:00.000Z",
    "Cursor is the shared timestamp when all returned items have same time"
  );
}

// ═════════════════════════════════════════════════════
// 7. Large page sizes — cursor correctness at scale
// ═════════════════════════════════════════════════════
console.log("\n--- Large page sizes ---");

{
  const pageSize = 20; // Default feed page size
  const baseTime = new Date("2026-01-15T12:00:00Z");

  // 60 items (3x over-fetch), first 25 get high scores, rest get low scores
  // This ensures exactly 20 high-scoring items are returned and 40 are discarded
  const items = generateItems(60, baseTime, (i) => {
    if (i < 25) return 5.0 - i * 0.01; // top 25: scores 5.0, 4.99, 4.98, ... 4.76
    return 1.0 - (i - 25) * 0.01; // bottom 35: scores 1.0, 0.99, 0.98, ...
  });

  const result = paginateFeed(items, pageSize);

  assertEqual(result.returnedIds.length, 20, "Returns exactly 20 items");
  assert(result.nextCursor !== null, "Cursor is set for full page");

  // Verify cursor is from the returned set, not the full set
  const returnedItems = items.filter((item) => result.returnedIds.includes(item.id));
  const oldestReturned = returnedItems.reduce((oldest, item) =>
    item.createdAt < oldest.createdAt ? item : oldest
  );
  assertEqual(
    result.nextCursor,
    oldestReturned.createdAt,
    "Large page: cursor from returned set"
  );

  // Cursor should be item 20's timestamp (oldest among top-20 by score)
  // Item 20 is at baseTime - 19 hours
  const expectedCursor = new Date(baseTime.getTime() - 19 * 60 * 60 * 1000).toISOString();
  assertEqual(
    result.nextCursor,
    expectedCursor,
    "Large page: cursor is item 20's timestamp (19h before base)"
  );

  // Oldest fetched item (item 60 at baseTime-59h) should NOT be the cursor
  const oldestFetched = items.reduce((oldest, item) =>
    item.createdAt < oldest.createdAt ? item : oldest
  );
  assert(
    result.nextCursor! > oldestFetched.createdAt,
    "Large page: cursor is newer than oldest fetched item"
  );

  // All 40 discarded items should be re-fetchable (their dates < cursor)
  const discardedItems = items.filter((item) => !result.returnedIds.includes(item.id));
  assertEqual(discardedItems.length, 40, "40 items were discarded");
  const allRefetchable = discardedItems.every(
    (item) => item.createdAt < result.nextCursor!
  );
  assert(allRefetchable, "All discarded items have dates before cursor — can be re-fetched");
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
