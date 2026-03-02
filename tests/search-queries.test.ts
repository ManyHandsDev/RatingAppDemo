/**
 * Tests for searchProfiles and searchItems in search-queries.ts.
 *
 * Covers:
 * 1. searchProfiles calls correct RPC with default limit
 * 2. searchProfiles transforms results with proper fallbacks
 * 3. searchProfiles with custom limit
 * 4. searchProfiles error handling (throws on RPC error)
 * 5. searchItems passes filter_category when provided
 * 6. searchItems without category passes null (not undefined)
 *
 * Run with: npx tsx tests/search-queries.test.ts
 */

// Make this file a module to avoid global scope conflicts with other test files
export {};

// ──── Test Harness ─────────────────────────────────────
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
    console.error(`  FAIL: ${name}\n    expected: ${e}\n    actual:   ${a}`);
  }
}

// ──── Environment Setup ────────────────────────────────
// Must be set before any module that imports env.ts
process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-anon-key";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

// ──── Mock Infrastructure ──────────────────────────────
interface RpcCall {
  fn: string;
  params: Record<string, unknown>;
}

let rpcCalls: RpcCall[] = [];
let mockRpcData: unknown = null;
let mockRpcError: { message: string } | null = null;

const mockClient = {
  rpc: (fn: string, params: Record<string, unknown>) => {
    rpcCalls.push({ fn, params });
    return { data: mockRpcData, error: mockRpcError };
  },
};

function resetMock(
  data: unknown = null,
  error: { message: string } | null = null
) {
  rpcCalls = [];
  mockRpcData = data;
  mockRpcError = error;
}

// ──── Install Module Mocks ─────────────────────────────
// Mock @supabase/ssr in require.cache so both createServerClient
// and createBrowserClient return our mock client.
const supabaseSsrPath = require.resolve("@supabase/ssr");
(require as NodeJS.Require).cache[supabaseSsrPath] = {
  id: supabaseSsrPath,
  filename: supabaseSsrPath,
  loaded: true,
  parent: null,
  children: [],
  paths: [],
  exports: {
    createBrowserClient: () => mockClient,
    createServerClient: () => mockClient,
  },
} as unknown as NodeJS.Module;

// Mock next/headers to prevent cookies() from throwing
// outside a Next.js request context.
const nextHeadersPath = require.resolve("next/headers");
(require as NodeJS.Require).cache[nextHeadersPath] = {
  id: nextHeadersPath,
  filename: nextHeadersPath,
  loaded: true,
  parent: null,
  children: [],
  paths: [],
  exports: {
    cookies: () => ({ getAll: () => [], set: () => {} }),
  },
} as unknown as NodeJS.Module;

// ──── Import Functions Under Test ──────────────────────
// eslint-disable-next-line @typescript-eslint/no-var-requires
const {
  searchItems,
  searchProfiles,
}: {
  searchItems: (
    query: string,
    options?: { searchType?: string; category?: string; limit?: number }
  ) => Promise<unknown[]>;
  searchProfiles: (query: string, limit?: number) => Promise<unknown[]>;
} = require("../src/features/search/lib/search-queries");

// ──── Tests ────────────────────────────────────────────
async function runTests() {
  // ═══════════════════════════════════════════════════════
  // 1. searchProfiles calls correct RPC
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchProfiles calls correct RPC ---");
  {
    resetMock([
      {
        id: "uuid",
        username: "john",
        display_name: null,
        avatar_url: null,
        bio: null,
        score: 80,
      },
    ]);

    await searchProfiles("john");

    assertEqual(rpcCalls.length, 1, "searchProfiles: exactly one RPC call made");
    assertEqual(
      rpcCalls[0].fn,
      "search_profiles",
      "searchProfiles: calls 'search_profiles' RPC"
    );
    assertDeepEqual(
      rpcCalls[0].params,
      { query: "john", limit_count: 20 },
      "searchProfiles: passes { query: 'john', limit_count: 20 }"
    );
  }
  console.log("  searchProfiles calls correct RPC: done");

  // ═══════════════════════════════════════════════════════
  // 2. searchProfiles transforms results
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchProfiles transforms results ---");
  {
    resetMock([
      {
        id: "uuid",
        username: "john",
        display_name: null,
        avatar_url: null,
        bio: null,
        score: 80,
      },
    ]);

    const results = await searchProfiles("john");

    assertEqual(results.length, 1, "searchProfiles transform: returns 1 result");
    assertDeepEqual(
      results[0],
      {
        id: "uuid",
        username: "john",
        displayName: "john", // Falls back to username when display_name is null
        avatarUrl: null,
        bio: "", // Falls back to "" when bio is null
        score: 80,
      },
      "searchProfiles transform: correct fallbacks applied"
    );
  }
  console.log("  searchProfiles transforms results: done");

  // ═══════════════════════════════════════════════════════
  // 3. searchProfiles with custom limit
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchProfiles with custom limit ---");
  {
    resetMock([]);

    await searchProfiles("john", 10);

    assertEqual(
      rpcCalls.length,
      1,
      "searchProfiles custom limit: one RPC call"
    );
    assertEqual(
      rpcCalls[0].params.limit_count as number,
      10,
      "searchProfiles custom limit: limit_count is 10"
    );
  }
  console.log("  searchProfiles with custom limit: done");

  // ═══════════════════════════════════════════════════════
  // 4. searchProfiles error handling
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchProfiles error handling ---");
  {
    resetMock(null, { message: "RPC function not found" });

    let threw = false;
    let errorMessage = "";
    try {
      await searchProfiles("john");
    } catch (err) {
      threw = true;
      errorMessage = (err as Error).message;
    }

    assert(threw, "searchProfiles error: throws on RPC error");
    assert(
      errorMessage.includes("RPC function not found"),
      "searchProfiles error: error message contains RPC error"
    );
  }
  console.log("  searchProfiles error handling: done");

  // ═══════════════════════════════════════════════════════
  // 5. searchItems passes filter_category
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchItems passes filter_category ---");
  {
    resetMock([]);

    await searchItems("pizza", { category: "restaurants" });

    assertEqual(
      rpcCalls.length,
      1,
      "searchItems with category: one RPC call"
    );
    assertEqual(
      rpcCalls[0].fn,
      "search_items_hybrid",
      "searchItems: calls 'search_items_hybrid' RPC"
    );
    assertEqual(
      rpcCalls[0].params.filter_category as string,
      "restaurants",
      "searchItems: filter_category is 'restaurants'"
    );
  }
  console.log("  searchItems passes filter_category: done");

  // ═══════════════════════════════════════════════════════
  // 6. searchItems without category
  // ═══════════════════════════════════════════════════════
  console.log("\n--- searchItems without category ---");
  {
    resetMock([]);

    await searchItems("pizza");

    assertEqual(
      rpcCalls.length,
      1,
      "searchItems no category: one RPC call"
    );
    assertEqual(
      rpcCalls[0].params.filter_category as null,
      null,
      "searchItems no category: filter_category is null (not undefined)"
    );
    assert(
      "filter_category" in rpcCalls[0].params,
      "searchItems no category: filter_category key is present in params"
    );
  }
  console.log("  searchItems without category: done");
}

// ──── Run & Report ─────────────────────────────────────
runTests()
  .then(() => {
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
  })
  .catch((err) => {
    console.error("Test runner failed:", err);
    process.exit(1);
  });
