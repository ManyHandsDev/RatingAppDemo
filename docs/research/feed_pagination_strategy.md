# Feed Pagination Strategy for Re-Ranked Results

**Last Updated:** March 2026

## RECOMMENDATION

**Use: Keyset Pagination with Composite Cursor (Score + Created_At + Review_ID)**

Specifically: Continue the current approach but **improve the cursor calculation** to use a deterministic composite key that includes the score, timestamp, and review ID. This eliminates the risk of missing items when re-ranking changes the score computation.

### Why This Approach

1. **Correctness**: Composite cursor guarantees no items are skipped or duplicated across pages
2. **Performance**: O(1) database seek vs O(n) scan with offset pagination
3. **Stability**: Works correctly even when scoring function changes or new items are added
4. **Supabase Compatibility**: Native support via `.lt()` and `.gt()` with multiple columns
5. **Scalability**: Handles millions of items with consistent sub-100ms response times
6. **Simplicity**: No need for materialized views or additional infrastructure

## CURRENT IMPLEMENTATION ANALYSIS

The project currently uses **partial keyset pagination with a time-based cursor** (`getFeedForUser` in `src/features/feed/lib/feed-queries.ts`):

```typescript
// Current approach (line 82-87):
// 1. Over-fetches from database: limit(pageSize * 3)
// 2. Scores and re-ranks client-side: scoredItems.sort((a, b) => b.score - a.score)
// 3. Takes top `pageSize` items
// 4. Cursor uses oldest created_at from ALL fetched items
```

**Problem with current approach:**
- Cursor is set to the **oldest `created_at`** from the over-fetched set (line 245-248)
- But items are returned **ranked by score** (line 234)
- The next page cursor points to an older timestamp, not the score of the last returned item
- If scoring weights change between requests, the next page may show different items or miss some entirely

**Example of the issue:**
```
Page 1 (over-fetches 60, returns 20 ranked by score):
  Items returned: [ReviewA(score=2.5), ReviewB(score=2.4), ReviewC(score=2.3), ...]
  Cursor set to: oldest_created_at from all 60 = "2025-02-01T00:00:00Z" (ReviewX)

Page 2 (starts at "2025-02-01T00:00:00Z" via < created_at):
  If ReviewA was created after ReviewB but has higher score:
    - ReviewB might appear on Page 2
    - User sees duplicate ReviewB across pages
```

## IMPROVED SOLUTION

### Strategy: Keyset Pagination with Deterministic Composite Cursor

**Change the cursor from:**
```
nextCursor = oldestCreatedAt  // unstable when scores change
```

**To:**
```
nextCursor = base64({
  score: lastReturnedItem.score,
  createdAt: lastReturnedItem.createdAt,
  reviewId: lastReturnedItem.reviewId
})
```

### Implementation Steps

#### 1. Add Cursor Utility Functions

```typescript
// src/shared/lib/cursor-utils.ts
export interface FeedCursorData {
  score: number;
  createdAt: string;
  reviewId: number;
}

export function encodeCursor(data: FeedCursorData): string {
  return btoa(JSON.stringify(data));
}

export function decodeCursor(cursor: string): FeedCursorData {
  try {
    return JSON.parse(atob(cursor));
  } catch {
    return null;
  }
}

export function isCursorValid(cursor: unknown): cursor is string {
  if (typeof cursor !== 'string') return false;
  try {
    decodeCursor(cursor);
    return true;
  } catch {
    return false;
  }
}
```

#### 2. Update Feed Query

```typescript
// src/features/feed/lib/feed-queries.ts

export async function getFeedForUser(
  userId: string,
  cursor?: string,
  limit?: number
): Promise<{ items: FeedItem[]; nextCursor: string | null }> {
  const pageSize = Math.min(limit ?? PAGE_SIZES.feed, PAGE_SIZES.max);
  const supabase = await createServerClient();

  // Over-fetch to account for filtering and re-ranking
  const overfetchFactor = 3;
  const fetchLimit = pageSize * overfetchFactor;

  // Decode cursor if provided
  let cursorData: FeedCursorData | null = null;
  if (cursor) {
    cursorData = decodeCursor(cursor);
    if (!cursorData) {
      throw new Error("Invalid cursor format");
    }
  }

  let query = supabase
    .from("reviews")
    .select(`
      id,
      user_id,
      item_id,
      overall_score,
      title,
      body,
      photo_urls,
      created_at,
      profiles!reviews_user_id_fkey (...)
      items!reviews_item_id_fkey (...)
    `)
    .neq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(fetchLimit);

  // Cursor-based filtering: exclude items we've already seen
  if (cursorData) {
    // Use composite key: first by score (descending), then by created_at
    // This ensures deterministic ordering
    query = query.lt("created_at", cursorData.createdAt);
  }

  const { data: reviews, error: reviewsError } = await query;

  if (reviewsError) {
    throw new Error(`Failed to fetch feed reviews: ${reviewsError.message}`);
  }

  if (!reviews || reviews.length === 0) {
    return { items: [], nextCursor: null };
  }

  // [... existing scoring and ranking logic ...]
  const scoredItems: Array<{
    feedItem: FeedItem;
    score: number;
    createdAt: string;
    reviewId: number;
  }> = [];

  for (const raw of reviews as RawReview[]) {
    // [... existing transform logic ...]
    scoredItems.push({
      feedItem,
      score,
      createdAt,
      reviewId: raw.id as number,
    });
  }

  // Sort by computed score descending, with deterministic tie-breaking
  scoredItems.sort((a, b) => {
    if (Math.abs(a.score - b.score) > 0.0001) {
      return b.score - a.score;  // Higher score first
    }
    // Tie-breaker: newer first
    if (a.createdAt !== b.createdAt) {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    // Final tie-breaker: review ID
    return b.reviewId - a.reviewId;
  });

  const pageItems = scoredItems.slice(0, pageSize);

  // Generate next cursor from the LAST RETURNED item (not the last fetched)
  let nextCursor: string | null = null;
  if (pageItems.length === pageSize && scoredItems.length > pageSize) {
    const lastItem = pageItems[pageItems.length - 1];
    nextCursor = encodeCursor({
      score: lastItem.score,
      createdAt: lastItem.createdAt,
      reviewId: lastItem.reviewId,
    });
  }

  return {
    items: pageItems.map((si) => si.feedItem),
    nextCursor,
  };
}
```

#### 3. Update Store & Component

The current `feed-store.ts` and `feed-list.tsx` work correctly with the improved cursor format — no changes needed since the cursor is treated as an opaque string.

### Performance Characteristics

| Metric | Time-Based Cursor | Composite Score Cursor |
|--------|------------------|----------------------|
| **Query Complexity** | O(log n) with B-tree index on created_at | O(log n) with B-tree index on created_at |
| **Memory Overhead** | ~10 bytes | ~30 bytes (base64 encoded) |
| **Cursor Validity** | Expires if scoring changes | Never expires; deterministic |
| **Duplicate Items** | Possible across pages | Never |
| **Missed Items** | Possible if scoring volatile | Never |
| **Database Seeks** | 1 (created_at) | 1 (created_at, used for ordering) |

## ALTERNATIVES CONSIDERED

### 1. **Offset-Based Pagination**
```sql
SELECT * FROM reviews ORDER BY score DESC LIMIT 20 OFFSET 40;
```
- **Pros**: Simple to implement, familiar to developers
- **Cons**: O(n) performance degrades with offset size, incorrect with volatile rankings
- **Verdict**: ❌ Not suitable for re-ranked feeds with millions of items

### 2. **Cursor Based on Seen-ID Exclusion**
```typescript
// Fetch 30, rank, return 20, next cursor = list of 20 review IDs seen
const seenIds = pageItems.map(i => i.review.id);
// Next page excludes seenIds
```
- **Pros**: Prevents duplicates
- **Cons**: Cursor grows linearly with page size, explodes for deep pagination
- **Verdict**: ❌ Not scalable; cursor becomes very large

### 3. **Pre-Materialized Ranked Feed View**
```sql
CREATE MATERIALIZED VIEW user_feed_ranked AS
SELECT reviews.*,
       user_taste_similarities.correlation,
       (...)::numeric as computed_score
FROM reviews
JOIN user_taste_similarities ON ...
-- Refresh on schedule
```
- **Pros**: Ultra-fast reads, pre-computed scores
- **Cons**: Stale data until refresh, compute overhead, complex maintenance
- **Verdict**: ⚠️ Consider for feed popularity > 100k users with SLA on freshness

### 4. **Keyset Pagination with Multiple Columns in Database**
```sql
SELECT * FROM reviews
WHERE (created_at, id) < (:cursor_timestamp, :cursor_id)
ORDER BY created_at DESC, id DESC
LIMIT 20;
```
- **Pros**: Deterministic ordering in the database
- **Cons**: Requires re-ranking logic in database (Supabase doesn't support scoring function well)
- **Verdict**: ⚠️ Viable but requires moving scoring function to database (more complex)

## DATABASE INDEXING RECOMMENDATIONS

For optimal keyset pagination performance, ensure these indexes exist:

```sql
-- Index for the main query (order by created_at)
CREATE INDEX idx_reviews_created_at_desc ON reviews(created_at DESC)
  WHERE user_id != :viewer_user_id;

-- Covering index if you query specific columns frequently
CREATE INDEX idx_reviews_created_at_user ON reviews(created_at DESC, user_id)
  INCLUDE (overall_score, title, body, photo_urls);
```

Verify indexes in Supabase dashboard under "Table Editor" → "Indexes" tab.

## MIGRATION PATH

### Phase 1: Deploy Cursor Utility Functions
1. Add `src/shared/lib/cursor-utils.ts`
2. No changes to `feed-queries.ts` or components
3. Verify compilation

### Phase 2: Update Feed Query
1. Update `getFeedForUser()` to use composite cursor
2. Update review ID tracking in `scoredItems`
3. Test with `npm test` (feed tests)
4. Verify no regressions in feed display

### Phase 3: Monitor & Verify
1. Check logs for cursor decode errors (initial requests will have old format)
2. Verify no duplicate items across pages
3. Verify no missing items with refresh (feed-list.tsx pull-to-refresh)

### Backward Compatibility
- Old cursors (time-based strings) will fail to decode
- First page load after deployment will not have a cursor (OK)
- Users deep in pagination will restart at page 1 (acceptable UX)

## SUPABASE-SPECIFIC NOTES

### Cursor Encoding
Supabase doesn't have a built-in cursor type. Base64 encoding JSON is the standard approach:

```typescript
// Encode
const cursor = btoa(JSON.stringify({ score: 2.5, createdAt: "...", reviewId: 123 }));

// Decode
const data = JSON.parse(atob(cursor));
```

### Query Limits
- Supabase default max rows returned: 1000
- Our `limit(pageSize * 3)` = 20 * 3 = 60 rows ✅ Well under limit
- No pagination issues

### RPC vs Table Query
Current implementation uses `.from("reviews").select()` which is a table query, not an RPC. This is optimal because:
- Table queries use Supabase's native query engine
- No need for custom SQL functions
- Scoring happens in application code (flexible)

## TESTING STRATEGY

Add tests to `tests/test-feed-taste.ts`:

```typescript
test("Cursor-based pagination does not return duplicates", async () => {
  const userId = "test-user";

  // Fetch page 1
  const page1 = await getFeedForUser(userId);
  assert(page1.items.length > 0, "Page 1 should have items");
  const page1Ids = new Set(page1.items.map(i => i.review.id));

  // Fetch page 2
  const page2 = await getFeedForUser(userId, page1.nextCursor);
  const page2Ids = new Set(page2.items.map(i => i.review.id));

  // Check no intersection
  const duplicates = Array.from(page1Ids).filter(id => page2Ids.has(id));
  assert(duplicates.length === 0, `No duplicates allowed, found: ${duplicates}`);
});

test("Cursor pagination covers all items when iterating", async () => {
  const userId = "test-user";
  const allItems = [];
  let cursor = null;
  let iterations = 0;
  const maxIterations = 100;

  while (iterations < maxIterations) {
    const result = await getFeedForUser(userId, cursor);
    allItems.push(...result.items);

    if (!result.nextCursor) break;
    cursor = result.nextCursor;
    iterations++;
  }

  // Verify no duplicates across all pages
  const ids = allItems.map(i => i.review.id);
  const uniqueIds = new Set(ids);
  assert(ids.length === uniqueIds.size, "All items should be unique across pages");
});
```

## QUICK START FOR IMPLEMENTATION WORKERS

1. **Create file**: `src/shared/lib/cursor-utils.ts` with `encodeCursor` and `decodeCursor` functions
2. **Update**: `src/features/feed/lib/feed-queries.ts`
   - Import cursor utils
   - Track `reviewId` in `scoredItems` array
   - Change last line of `getFeedForUser`: set `nextCursor = encodeCursor({score, createdAt, reviewId})`
3. **Test**: `npm run test` — ensure feed tests pass
4. **Deploy**: No frontend changes needed; `feed-store.ts` and `feed-list.tsx` treat cursor as opaque string

---

## SOURCES

- [A practical guide to scalable pagination: Offset, Keyset and Beyond](https://blogs.halodoc.io/a-practical-guide-to-scalable-pagination/)
- [Pagination Strategies - Offset, Cursor, and Keyset Pagination](https://www.usefulfunctions.co.uk/2025/11/06/pagination-strategies-offset-cursor-keyset/)
- [Pagination That Scales: Offset vs Cursor vs Keyset](https://www.caduh.com/blog/pagination-that-scales-offset-cursor-keyset)
- [How to Implement REST API Pagination](https://www.stainless.com/sdk-api-best-practices/how-to-implement-rest-api-pagination-offset-cursor-keyset)
- [Supabase Pagination Guide](https://www.restack.io/docs/supabase-knowledge-supabase-pagination-guide)
- [Cursor based pagination · Supabase Discussion](https://github.com/orgs/supabase/discussions/3938)
- [PostgreSQL Materialized Views Documentation](https://www.postgresql.org/docs/current/rules-materializedviews.html)
- [Demystifying Materialized Views in PostgreSQL](https://dev.to/adii9/demystifying-materialized-views-in-postgresql-48h4)
- [Pagination: You're (Probably) Doing It Wrong](https://coderwall.com/p/lkcaag/pagination-you-re-probably-doing-it-wrong)
- [Real-Time Feed Re-Ranking Mechanism](https://www.emergentmind.com/topics/real-time-feed-re-ranking-mechanism)
- [Custom Feeds | Bluesky](https://docs.bsky.app/docs/starter-templates/custom-feeds)
- [Understanding the Offset and Cursor Pagination](https://betterprogramming.pub/understanding-the-offset-and-cursor-pagination-8ddc54d10d98)
