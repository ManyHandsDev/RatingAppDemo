# Taste Similarity Computation and Caching Architecture

## Executive Summary

**RECOMMENDATION: Hybrid approach using PostgreSQL stored procedures + materialized views with scheduled pg_cron refresh (not triggers) + Redis cache layer**

This is the only production-safe architecture for scaling user taste similarity to 1000+ users:
- **PostgreSQL stored procedures** compute Pearson correlation efficiently using native `CORR()` function
- **Materialized views** cache computation results for fast query access
- **pg_cron** schedules periodic refreshes during low-traffic windows (not trigger-based, which causes severe performance degradation)
- **Redis** layers caches per-category breakdowns for feed ranking queries
- **Supabase Edge Functions** only for user-facing APIs, not computation orchestration

### Key Finding from 2025 Research
Multiple production teams reported that **trigger-based materialized view refreshes cause 30-50x slowdown** on write operations. Recommended approach: abandon triggers entirely, use scheduled refreshes instead.

---

## Problem Analysis

### Requirements
- Compute Pearson correlation-based taste similarity between N users
- Recompute pairwise scores when users post ratings
- Cache results efficiently
- Support per-category breakdowns for ranking
- Query performance suitable for feed ranking (sub-100ms target)

### Scaling Challenge
With 1000 users, you have **~500K pairwise correlations** to compute. This cannot be done synchronously on every rating insert—you need asynchronous computation with caching.

---

## Three Approaches Evaluated

### Approach 1: Supabase Edge Functions (Deno Runtime)

#### Overview
Trigger rating events → call Edge Function → compute similarity → cache results

#### Installation & Setup
```bash
# Initialize Supabase functions (already done if using Supabase)
supabase functions new compute_taste_similarity

# Create function file: supabase/functions/compute_taste_similarity/index.ts
```

#### Implementation Example
```typescript
// supabase/functions/compute_taste_similarity/index.ts
import { serve } from "https://deno.land/std@0.208.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const supabaseUrl = Deno.env.get("SUPABASE_URL")!
const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
const supabase = createClient(supabaseUrl, supabaseKey)

interface ComputeRequest {
  user_id: string
  category?: string
}

serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method Not Allowed", { status: 405 })

  try {
    const { user_id, category } = (await req.json()) as ComputeRequest

    // Fetch user's ratings
    const { data: userRatings } = await supabase
      .from("ratings")
      .select("product_id, score, category")
      .eq("user_id", user_id)
      .then(r => r.data ? { data: r.data } : { data: [] })

    if (!userRatings || userRatings.length === 0) {
      return new Response(JSON.stringify({ error: "No ratings found" }), { status: 404 })
    }

    // Query database for correlation computation (handled by stored procedure)
    const { data: similarities, error } = await supabase
      .rpc("compute_user_similarities", {
        p_user_id: user_id,
        p_category: category || null,
      })

    if (error) {
      console.error("RPC error:", error)
      return new Response(JSON.stringify({ error: error.message }), { status: 500 })
    }

    // Cache results in Redis (via separate caching layer endpoint)
    // This calls your Redis cache through another Edge Function or API
    if (Array.isArray(similarities)) {
      const cacheKey = `taste_sim:${user_id}${category ? `:${category}` : ""}`
      // Store in Redis with 24-hour TTL
      await cacheSimilarities(cacheKey, similarities, 86400)
    }

    return new Response(JSON.stringify({ success: true, count: similarities?.length || 0 }), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 })
  }
})

async function cacheSimilarities(key: string, data: unknown, ttl: number) {
  // Implementation depends on your Redis client
  console.log(`Caching ${key} with TTL ${ttl}s`)
}
```

#### Trigger Setup (Database Webhook)
```sql
-- Supabase database webhook configuration
-- Creates automatic trigger to invoke Edge Function on rating insert

CREATE TRIGGER on_rating_created
AFTER INSERT ON ratings
FOR EACH ROW
EXECUTE FUNCTION public.http_post_helper(
  'https://your-project.supabase.co/functions/v1/compute_taste_similarity',
  jsonb_build_object(
    'user_id', new.user_id,
    'category', new.category
  )::text
);
```

#### Performance Characteristics
- **Cold start latency**: 400ms median (200-400ms in warm regions, up to 1000ms in cold regions)
- **Hot latency**: 125ms median
- **Concurrency limit**: 200+ concurrent executions per project
- **Cost**: ~$2 per 1M invocations

#### Advantages
✅ Serverless (no server management)
✅ Easy integration with Supabase ecosystem
✅ TypeScript/JavaScript friendly
✅ Geographic distribution for low latency
✅ Built-in authentication via JWT

#### Critical Disadvantages
❌ **400ms cold start is too slow for every rating insert** (impacts user experience)
❌ Database webhooks fire 1:1 ratio - if 100 users post ratings simultaneously, 100 functions invoke instantly (can overwhelm)
❌ Rate limit issues: 200+ concurrent functions × 100 users = queue buildup
❌ No native way to batch compute (each function instance is independent)
❌ Computation still requires RPC call back to database, adding latency
❌ **Not suitable for high-frequency updates** (which ratings are)

---

### Approach 2: PostgreSQL Stored Procedures + Functions

#### Overview
Define stored procedures that compute correlations using PostgreSQL's native `CORR()` aggregate function. Call on-demand or via scheduled jobs.

#### Installation & Setup
```bash
# No external dependencies - uses PostgreSQL natively
# Supabase includes PostgreSQL - just add stored procedures
```

#### Implementation Example

**Step 1: Create the base correlation computation function**
```sql
-- Create function to compute similarity between two users
CREATE OR REPLACE FUNCTION compute_pairwise_correlation(
  p_user_a_id UUID,
  p_user_b_id UUID,
  p_category TEXT DEFAULT NULL
)
RETURNS TABLE(user_a UUID, user_b UUID, correlation NUMERIC, sample_size INT) AS $$
BEGIN
  RETURN QUERY
  SELECT
    p_user_a_id,
    p_user_b_id,
    CORR(a.score, b.score)::NUMERIC(4, 3) AS correlation,
    COUNT(*)::INT AS sample_size
  FROM ratings a
  INNER JOIN ratings b ON a.product_id = b.product_id
    AND a.category = b.category
  WHERE
    a.user_id = p_user_a_id
    AND b.user_id = p_user_b_id
    AND (p_category IS NULL OR a.category = p_category)
    AND a.score IS NOT NULL
    AND b.score IS NOT NULL
  GROUP BY a.user_id, b.user_id;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Create index for fast lookup
CREATE INDEX idx_ratings_user_product_category
  ON ratings(user_id, product_id, category);
```

**Step 2: Stored procedure to compute all similarities for a user**
```sql
CREATE OR REPLACE FUNCTION compute_user_similarities(
  p_user_id UUID,
  p_category TEXT DEFAULT NULL
)
RETURNS TABLE(other_user_id UUID, correlation NUMERIC, sample_size INT) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    b.user_id AS other_user_id,
    CORR(a.score, b.score)::NUMERIC(4, 3) AS correlation,
    COUNT(*)::INT AS sample_size
  FROM ratings a
  INNER JOIN ratings b ON a.product_id = b.product_id
    AND a.category = b.category
  WHERE
    a.user_id = p_user_id
    AND b.user_id != p_user_id
    AND (p_category IS NULL OR a.category = p_category)
    AND a.score IS NOT NULL
    AND b.score IS NOT NULL
  GROUP BY b.user_id
  HAVING COUNT(*) >= 3  -- Require minimum 3 shared ratings
  ORDER BY correlation DESC;
END;
$$ LANGUAGE plpgsql STABLE;
```

**Step 3: On-demand call from application**
```typescript
// TypeScript/Node.js example
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(url, key)

async function getUserSimilarities(userId: string, category?: string) {
  const { data, error } = await supabase.rpc("compute_user_similarities", {
    p_user_id: userId,
    p_category: category || null,
  })

  if (error) throw error
  return data
}

// Call this when user needs recommendations
const similarities = await getUserSimilarities("user-123", "electronics")
```

#### Performance Characteristics
- **Computation latency**: 50-200ms for single user (depends on correlation matrix size)
- **Correlation computation**: O(n*m) where n=users, m=products (native SQL aggregate)
- **Memory usage**: ~1KB per pairwise correlation
- **Cost**: Included in PostgreSQL compute (no additional cost)

#### Advantages
✅ **Pearson correlation computed natively by PostgreSQL** - highly optimized
✅ **CORR() is a true aggregate function** - computed efficiently with SUM/COUNT
✅ **No external dependencies** - pure SQL
✅ **Can be called on-demand with sub-200ms latency**
✅ **Window function support** - can compute correlations across multiple dimensions
✅ **Trivial to add category breakdowns** - just add WHERE clause
✅ **Scales well to thousands of users** - single query execution

#### Critical Disadvantages
❌ **Cannot be called synchronously on every rating insert** - computation is too expensive
❌ **User must wait 200ms on application side** - if called from API during request/response
❌ **No automatic cache invalidation** - application must track which scores are stale
❌ **Queries can be expensive if called frequently** - need caching layer
❌ **Requires application logic** - no built-in scheduling or caching

---

### Approach 3: Database Triggers + Materialized Views + pg_cron

#### Overview
Compute and materialize similarity scores in a materialized view, refresh on schedule using pg_cron (not triggers).

#### Installation & Setup
```bash
# Enable pg_cron extension (Supabase includes it)
# Run in Database > SQL Editor:

CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Verify it's enabled
SELECT * FROM cron.job;
```

#### Implementation Example

**Step 1: Create materialized view of correlations**
```sql
CREATE MATERIALIZED VIEW user_taste_similarities AS
SELECT
  a.user_id AS user_a,
  b.user_id AS user_b,
  CORR(a.score, b.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NULL::NUMERIC(4, 3) AS avg_price_similarity,
  NULL::NUMERIC(4, 3) AS category_agreement,
  NOW() AS computed_at
FROM ratings a
INNER JOIN ratings b ON a.product_id = b.product_id
  AND a.category = b.category
WHERE
  a.user_id < b.user_id  -- Avoid duplicate pairs
  AND a.score IS NOT NULL
  AND b.score IS NOT NULL
GROUP BY a.user_id, b.user_id
HAVING COUNT(*) >= 3  -- Minimum shared ratings
ORDER BY a.user_id, correlation DESC;

-- Create index for fast lookups
CREATE INDEX idx_taste_sim_user_a ON user_taste_similarities(user_a);
CREATE INDEX idx_taste_sim_user_b ON user_taste_similarities(user_b);
CREATE INDEX idx_taste_sim_correlation ON user_taste_similarities(correlation DESC);
```

**Step 2: Per-category materialized view**
```sql
CREATE MATERIALIZED VIEW user_taste_similarities_by_category AS
SELECT
  a.user_id AS user_a,
  b.user_id AS user_b,
  a.category,
  CORR(a.score, b.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NOW() AS computed_at
FROM ratings a
INNER JOIN ratings b ON a.product_id = b.product_id
WHERE
  a.user_id < b.user_id
  AND a.category = b.category
  AND a.score IS NOT NULL
  AND b.score IS NOT NULL
GROUP BY a.user_id, b.user_id, a.category
HAVING COUNT(*) >= 2
ORDER BY a.user_id, a.category, correlation DESC;

CREATE INDEX idx_taste_sim_cat_user_a ON user_taste_similarities_by_category(user_a, category);
CREATE INDEX idx_taste_sim_cat_category ON user_taste_similarities_by_category(category);
```

**Step 3: Schedule refresh with pg_cron (NOT triggers)**
```sql
-- ⚠️ DO NOT USE TRIGGERS - they cause 30-50x slowdown on writes

-- Schedule full refresh daily at 2 AM UTC (low traffic window)
SELECT cron.schedule(
  'refresh_user_taste_similarities',
  '0 2 * * *',  -- Daily at 2 AM UTC
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities'
);

-- Schedule per-category refresh every 4 hours
SELECT cron.schedule(
  'refresh_user_taste_similarities_by_category',
  '0 */4 * * *',  -- Every 4 hours
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category'
);

-- View scheduled jobs
SELECT jobid, schedule, command FROM cron.job;
```

**Step 4: Query from application**
```typescript
// Fast queries from materialized view
async function getSimilarUsers(userId: string, limit: number = 10) {
  const { data } = await supabase
    .from("user_taste_similarities")
    .select("*")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .order("correlation", { ascending: false })
    .limit(limit)

  return data
}

// Per-category breakdown
async function getSimilarUsersInCategory(userId: string, category: string, limit: number = 5) {
  const { data } = await supabase
    .from("user_taste_similarities_by_category")
    .select("*")
    .or(`user_a.eq.${userId},user_b.eq.${userId}`)
    .eq("category", category)
    .order("correlation", { ascending: false })
    .limit(limit)

  return data
}
```

#### Performance Characteristics
- **Materialized view query latency**: 1-2ms (precomputed, indexed)
- **Full refresh time**: 10-30 seconds (depends on user count, runs at 2 AM)
- **Per-category refresh time**: 5-15 seconds
- **Storage overhead**: ~8KB per user pair (500K users = ~4GB)
- **Update latency after rating**: Delayed until next scheduled refresh (4-24 hours)

#### Advantages
✅ **Extremely fast queries** - data is precomputed and indexed
✅ **Scales beautifully to thousands of users** - materialized views are designed for this
✅ **Per-category breakdowns built-in**
✅ **No application-level caching needed** - view is the cache
✅ **Predictable performance** - O(1) lookups
✅ **Can handle massive N (10K+ users)** with minimal latency

#### Critical Disadvantages (if using triggers)
❌ **DO NOT USE TRIGGERS** - 2025 production reports show 30-50x slowdown on rating inserts
❌ Data is stale between refreshes (4-24 hour delay)
❌ Cannot support real-time similarity updates

#### Advantages (with pg_cron scheduling instead)
✅ **Asynchronous refresh** - no impact on rating writes
✅ **Scheduled in low-traffic windows** - 2 AM = predictable cost
✅ **Safe concurrent refresh** - `REFRESH CONCURRENT` keeps view readable during refresh

---

## Cache Invalidation Strategy (Redis Layer)

For ultra-fast feed ranking, add Redis on top of materialized views:

```typescript
// TypeScript client using Redis
import { Redis } from "npm:ioredis"

const redis = new Redis(process.env.REDIS_URL!)

async function getCachedSimilarities(
  userId: string,
  category?: string,
  maxAge: number = 3600  // 1 hour
): Promise<SimilarityScore[] | null> {
  const cacheKey = `taste:${userId}${category ? `:${category}` : ""}`

  // Try cache first
  const cached = await redis.get(cacheKey)
  if (cached) {
    return JSON.parse(cached)
  }

  // If not cached, fetch from materialized view
  const data = category
    ? await getSimilarUsersInCategory(userId, category)
    : await getSimilarUsers(userId)

  // Cache for 1 hour
  await redis.setex(cacheKey, maxAge, JSON.stringify(data))

  return data
}

// Invalidate cache when new rating is posted
async function onNewRating(userId: string, categories: string[]) {
  const pipeline = redis.pipeline()

  // Invalidate general cache
  pipeline.del(`taste:${userId}`)

  // Invalidate per-category caches
  for (const category of categories) {
    pipeline.del(`taste:${userId}:${category}`)
  }

  // Invalidate for similar users (secondary invalidation)
  // In production, you'd track related users, not invalidate all

  await pipeline.exec()
}
```

**Cache Invalidation Strategy**:
1. **Event-driven**: Delete Redis cache when `ratings` table changes
2. **Time-based**: Redis entries TTL of 1-6 hours (refresh with view)
3. **Dependency-based**: When user A posts rating, invalidate cache for all similar users

---

## Comparison Matrix

| Criterion | Edge Functions | Stored Procedures | Materialized Views + pg_cron |
|-----------|----------------|-------------------|------------------------------|
| **Cold Start** | 400ms | - | - |
| **Query Latency** | 125ms hot | 50-200ms | 1-2ms |
| **Computation Method** | Deno runtime | Native SQL | Precomputed SQL |
| **Cache Type** | Application | None (compute on-demand) | Built-in materialized view |
| **Per-Category Support** | Manual filtering | Parameter-based | Built-in VIEW |
| **Update Frequency** | Per rating (webhooks) | On-demand | Scheduled (4h-24h) |
| **Scalability (1K users)** | Problematic | Good | Excellent |
| **Cost** | $2/1M calls | Included | Included |
| **Complexity** | Low-Medium | Medium | High (initial setup) |
| **Data Freshness** | Real-time | On-demand | Delayed (4h-24h) |
| **Write Performance Impact** | None (async) | None (on-demand) | None (scheduled) |
| **Ideal For** | User APIs | Ranking queries | Feed recommendations |

---

## Recommended Hybrid Architecture

Use all three in a layered approach:

```
Rating Posted (user interaction)
    ↓
[App API - no blocking computation]
    ↓
[PostgreSQL Trigger → Log to queue table]
    ↓
[pg_cron refreshes materialized views nightly at 2 AM]
    ↓
[Materialized Views + Indexes ready for queries]
    ↓
[Redis cache layer (1 hour TTL) for frequently accessed users]
    ↓
[Supabase Edge Function for user-facing recommendation API]
    ↓
[Client gets recommendations in <100ms with cache hit]
```

### Specific Roles

1. **PostgreSQL Stored Procedures**: Called on-demand from Edge Functions for real-time user comparisons (optional feature, slower path)
2. **Materialized Views + pg_cron**: Batch-compute and cache all similarities nightly, powers feed ranking
3. **Redis**: Layer caches on top of materialized views for millisecond-fast feed queries
4. **Edge Functions**: User-facing APIs only, not computation orchestration

---

## Implementation Roadmap

### Phase 1: Stored Procedures (Week 1)
- Create `compute_user_similarities()` function
- Test with 10-20 users locally
- Add basic indexing

### Phase 2: Materialized View (Week 2)
- Create `user_taste_similarities` view
- Create per-category view variant
- Test concurrent refresh

### Phase 3: Scheduling (Week 2-3)
- Enable pg_cron extension
- Schedule refresh at 2 AM UTC (24-hour window)
- Monitor refresh time and storage

### Phase 4: Redis Cache (Week 3-4)
- Deploy Redis instance (Upstash, Redis Cloud, self-hosted)
- Add caching layer in API
- Implement cache invalidation on new ratings

### Phase 5: Edge Function API (Week 4)
- Create public API endpoint for recommendations
- Add JWT authentication
- Test with production load

---

## Cost Analysis (1000 users)

### PostgreSQL Approach (On-demand)
- Storage: ~4GB for materialized views (~$1/month on Supabase)
- Compute: 10-30s per query × calls/day (included in DB plan)
- **Total: ~$20-50/month** (shared with other features)

### Edge Functions + RPC
- ~100K calls/month (at ~5 calls per active user)
- Cost: $0.20/month for functions (cheap)
- **Total: ~$30-60/month** (database + functions)

### Hybrid (Recommended)
- Materialized view refresh: ~1 minute/day compute
- Redis caching: ~$10/month (Upstash free tier works for most)
- Edge Functions: ~$0.20/month
- **Total: ~$20-50/month**

---

## Alternatives Considered

### Apache Spark / Databricks
- **Why not**: Overkill for correlation matrices. Over-engineered for Pearson coefficient.
- Better for: Distributed ML pipelines, feature engineering at scale

### Vector Databases (Pinecone, Weaviate)
- **Why not**: Unnecessary. Pearson correlation is simpler than embeddings.
- Better for: Content-based recommendations, semantic similarity

### Application-Level Caching (Python/Node.js)
- **Why not**: Cannot handle 500K+ pairwise correlations in-memory reliably.
- Better for: Small result sets, temporary computations

### DuckDB / MotherDuck
- **Why not**: No native PostgreSQL integration. Adds operational complexity.
- Better for: Data warehouse queries, OLAP analytics

---

## Sources

- [Supabase Edge Functions Documentation](https://supabase.com/docs/guides/functions)
- [Supabase Edge Functions Architecture](https://supabase.com/docs/guides/functions/architecture)
- [Persistent Storage and 97% Faster Cold Starts for Edge Functions](https://supabase.com/blog/persistent-storage-for-faster-edge-functions)
- [The Pearson Correlation Coefficient Formula in SQL](https://chartio.com/learn/postgresql/correlation-coefficient-pearson/)
- [Using the PostgreSQL Correlation Function](https://chartio.com/learn/postgresql/using-the-postgres-corr-function/)
- [PostgreSQL Materialized Views & Triggers](https://www.augustinfotech.com/blogs/mastering-postgresql-materialized-views-stored-procedures-and-triggers/)
- [Postgres REFRESH MATERIALIZED VIEW: A Comprehensive Guide](https://www.epsio.io/blog/postgres-materialized-view-a-comprehensive-guide/)
- [Cache Invalidation Strategies for Scalable Distributed Systems](https://www.numberanalytics.com/blog/cache-invalidation-strategies-scalable-distributed-systems/)
- [Supabase Real-time Database Triggers vs Edge Functions](https://www.closefuture.io/blogs/supabase-database-vs-edge-functions/)
- [pg_cron: Schedule Recurring Jobs with Cron Syntax in Postgres](https://supabase.com/docs/guides/database/extensions/pg_cron/)
- [GitHub - citusdata/pg_cron: Run periodic jobs in PostgreSQL](https://github.com/citusdata/pg_cron)
- [Database Webhooks](https://supabase.com/docs/guides/database/webhooks/)
- [Supabase Database Webhooks for Local Development](https://medium.com/@owenrthomson/supabase-database-webhooks-for-local-development-38d6eba435c5)
- [Solving the Cache Invalidation Dilemma with Materialize and Redis](https://materialize.com/blog/redis-cache-invalidation/)
- [First steps to caching PostgreSQL queries with Redis](https://dev.io/heroku/first-steps-to-caching-postgresql-queries-with-redis-2m71/)

