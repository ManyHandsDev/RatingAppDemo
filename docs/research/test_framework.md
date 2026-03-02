# Test Framework Research: Next.js 14 Project (2025)

**Research Date**: March 2026
**Project**: Vibe (Next.js 14, React 18.3, TypeScript 5.4)
**Current State**: 16 custom test files using `npx tsx` with custom test harness

---

## RECOMMENDATION

**Use Vitest with native TypeScript + custom test harness integration approach.**

### Why Vitest?

1. **10x faster test execution** — 1.8s vs 18.7s (React projects); ~3.8s vs 15.5s for medium suites
2. **Zero complex configuration** — Vitest uses Vite's native ESBuild for TypeScript/JSX (no ts-jest or Babel)
3. **Best Next.js 14 compatibility** — Official Next.js docs recommend Vitest for modern projects
4. **Minimal migration effort** — Keep existing test files, add Vitest runner (95% compatible)
5. **TypeScript-first** — No separate types, configs, or tsconfig complexity
6. **Growing ecosystem** — 400% adoption increase 2023-2024, now 3.8M+ downloads

### Why Not Jest?

- ❌ Requires 10+ packages (jest, ts-jest, babel-jest, etc.) vs Vitest's 3-4
- ❌ ts-jest adds ~10.36ms overhead per test vs Vitest's 4.9ms
- ❌ 5-10x slower startup/teardown in TypeScript projects
- ❌ Complex configuration for Next.js App Router features
- ❌ Limited async Server Component support

### Why Not Keep Custom Harness Alone?

- ⚠️ Current `npx tsx` approach works but lacks:
  - Parallel test execution (runs sequentially)
  - Test discovery/filtering
  - Watch mode with smart caching
  - Reporter formatting
  - CI/CD integration helpers
  - Community plugins/extensions

**Recommendation**: Adopt Vitest as the primary runner while keeping custom test utilities where they add value.

---

## INSTALLATION

### Step 1: Install Vitest and Dependencies

```bash
npm install --save-dev \
  vitest@^1.2.0 \
  @vitejs/plugin-react@^4.2.0 \
  jsdom@^23.0.0 \
  vite-tsconfig-paths@^4.2.0
```

**Versions (Mar 2026 latest)**:
- `vitest@^1.2.0` — Latest Vitest with full TypeScript/JSX support
- `@vitejs/plugin-react@^4.2.0` — React Fast Refresh integration
- `jsdom@^23.0.0` — DOM environment for component testing
- `vite-tsconfig-paths@^4.2.0` — Path alias support (@/features, @/shared)

**Optional (for advanced features)**:
```bash
npm install --save-dev \
  @vitest/coverage-v8@^1.2.0 \
  @vitest/ui@^1.2.0
```

### Step 2: Add Test Scripts to package.json

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest",
    "test:run": "vitest run",
    "test:ui": "vitest --ui",
    "test:coverage": "vitest run --coverage"
  }
}
```

---

## USAGE EXAMPLE

### Configuration File: vitest.config.ts

Create at project root:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: 'jsdom',
    globals: true, // Makes describe, it, expect global (optional)
    setupFiles: [], // Runs before test files (for global mocks)
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx', 'tests/**/*.spec.ts'],
    exclude: ['node_modules', 'dist', '.next'],
  },
});
```

### Converting Existing Test File

**Before (custom harness with npx tsx)**:

```typescript
// tests/test-stores.ts
let passed = 0;
let failed = 0;

function assert(condition: boolean, name: string) {
  if (condition) {
    passed++;
  } else {
    failed++;
    console.error(`FAIL: ${name}`);
  }
}

assert(true, "test name");
console.log(`Results: ${passed}/${passed + failed} passed`);
```

**After (Vitest - minimal changes)**:

```typescript
// tests/test-stores.test.ts (rename file)
import { describe, it, expect } from 'vitest';

describe('Stores', () => {
  it('should pass basic test', () => {
    expect(true).toBe(true);
  });
});
```

### Hybrid Approach: Keep Custom Utilities

If your custom harness has useful utilities (like `assertEqual`, `assertIncludes`), wrap them in Vitest:

```typescript
// tests/harness.ts — Custom test utilities
import { expect } from 'vitest';

export function assertEqual<T>(actual: T, expected: T, name: string) {
  try {
    expect(actual).toEqual(expected);
    console.log(`✓ ${name}`);
  } catch (e) {
    console.error(`✗ ${name}`);
    throw e;
  }
}

export function assertIncludes(str: string, substring: string, name: string) {
  expect(str).toContain(substring);
}
```

```typescript
// tests/test-stores.test.ts
import { describe, it } from 'vitest';
import { assertEqual, assertIncludes } from './harness';

describe('Stores', () => {
  it('should handle auth store', () => {
    assertEqual(42, 42, 'Math works');
    assertIncludes('hello world', 'world', 'String contains');
  });
});
```

### Running Tests

```bash
# Watch mode (runs on file changes)
npm run test

# Run once (CI mode)
npm run test:run

# With UI dashboard
npm run test:ui

# With coverage report
npm run test:coverage

# Filter tests
npx vitest run --include tests/test-stores.test.ts
```

---

## INTEGRATION NOTES

### Path Aliases

Vitest automatically respects `tsconfig.json` via `vite-tsconfig-paths` plugin. Existing imports work:

```typescript
import { useAuthStore } from '@/shared/stores/auth-store';
import { getFeedForUser } from '@/features/feed/lib/feed-queries';
```

### Next.js Server Components

**Limitation**: Vitest can test **synchronous** Server Components but not async ones.

```typescript
// ✅ Can test
export function SyncServerComponent({ data }: { data: string }) {
  return <div>{data}</div>;
}

// ❌ Cannot test (async)
export async function AsyncServerComponent() {
  const data = await fetchData();
  return <div>{data}</div>;
}

// Solution: Use E2E tests (Playwright/Cypress) for async components
```

### Mocking Strategy

**Supabase Client**: Mock using Vitest's `vi.mock()`:

```typescript
import { vi, describe, it, expect, beforeEach } from 'vitest';

vi.mock('@/shared/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(() => ({
    from: vi.fn(),
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null } }),
    },
  })),
}));

describe('Feed queries', () => {
  it('should fetch feed', async () => {
    const result = await getFeedForUser('user123');
    expect(result).toBeDefined();
  });
});
```

### TypeScript Configuration

No additional `tsconfig` changes needed. Vitest uses your existing config. Add this for better IDE support:

```json
{
  "compilerOptions": {
    "types": ["vitest/globals", "node"]
  }
}
```

### CI Integration

**.github/workflows/test.yml**:

```yaml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - run: npm ci
      - run: npm run test:run
      - run: npm run test:coverage

      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/coverage-final.json
```

---

## ALTERNATIVES CONSIDERED

### Alternative 1: Jest with next/jest

**Setup**: Install jest, @types/jest, ts-jest, jest-environment-jsdom, @testing-library/react

**Pros**:
- ✅ Most mature test framework (44k+ GitHub stars)
- ✅ Largest ecosystem (35M+ downloads/week)
- ✅ Better async/await handling
- ✅ Official Next.js Pages Router support

**Cons**:
- ❌ 5-10x slower than Vitest in TypeScript projects
- ❌ Requires ts-jest configuration (adds ~10ms overhead)
- ❌ Complex setup with Babel/ts-jest interop
- ❌ Limited async Server Component support in App Router

**When to choose Jest**:
- If your team has deep Jest expertise
- If you need bleeding-edge async Server Component testing
- If you must support older browsers (Jest has better polyfills)

**Migration from Jest to Vitest later**: 95% API compatible — mostly just import path changes.

### Alternative 2: Keep Custom npx tsx Harness

**Current approach**: All 16 tests run via `npx tsx test-file.ts`

**Pros**:
- ✅ Zero configuration needed
- ✅ Full control over test utilities
- ✅ Lightweight (no dependencies)
- ✅ Direct Node.js execution

**Cons**:
- ❌ No parallel execution (tests run sequentially, slower)
- ❌ No test discovery/filtering
- ❌ No watch mode with caching
- ❌ No structured reporting
- ❌ Hard to integrate with CI/CD
- ❌ No community plugins/extensions
- ❌ Manual test runner script needed

**Migration effort from custom harness to Vitest**: ~2 hours
- Rename files (test-X.ts → test-X.test.ts)
- Add `import { describe, it, expect } from 'vitest'`
- Wrap test functions in `describe/it` blocks
- Replace `console.log` assertions with `expect()`

### Comparison Table

| Aspect | Vitest | Jest | Custom tsx |
|--------|--------|------|-----------|
| Setup complexity | ⭐⭐ (minimal) | ⭐⭐⭐⭐ (moderate) | ⭐ (none) |
| Test execution speed | ⭐⭐⭐⭐⭐ (10x faster) | ⭐⭐⭐ (baseline) | ⭐⭐⭐ (baseline) |
| TypeScript support | ⭐⭐⭐⭐⭐ (native) | ⭐⭐⭐⭐ (ts-jest) | ⭐⭐⭐⭐ (tsx handles it) |
| Parallel execution | ⭐⭐⭐⭐⭐ (yes) | ⭐⭐⭐⭐⭐ (yes) | ❌ (no) |
| Watch mode | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ❌ (manual) |
| CI/CD integration | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐ (basic) |
| Community plugins | ⭐⭐⭐⭐ (growing) | ⭐⭐⭐⭐⭐ (mature) | ❌ (none) |
| Next.js 14 compatibility | ⭐⭐⭐⭐⭐ (best) | ⭐⭐⭐⭐ (good) | ⭐⭐⭐ (works) |
| Async Server Components | ⭐⭐ (unit only) | ⭐⭐ (unit only) | ⭐⭐ (unit only) |
| Ecosystem maturity | ⭐⭐⭐⭐ (2024+) | ⭐⭐⭐⭐⭐ (since 2014) | N/A |

---

## MIGRATION PLAN: Custom Harness → Vitest

### Phase 1: Setup (30 min)
1. Install Vitest dependencies: `npm install --save-dev vitest @vitejs/plugin-react jsdom vite-tsconfig-paths`
2. Create `vitest.config.ts` at root
3. Update `package.json` with test scripts

### Phase 2: Convert Tests (2-3 hours)
For each of 16 test files:
1. Rename: `tests/test-X.ts` → `tests/test-X.test.ts`
2. Add imports: `import { describe, it, expect } from 'vitest'`
3. Replace top-level assertions:
   - Custom `assert()` → `expect().toBe(true)`
   - Custom `assertEqual()` → `expect().toEqual()`
   - Custom `assertIncludes()` → `expect().toContain()`
4. Wrap tests in `describe()` blocks
5. Run `npm run test:run` to verify

### Phase 3: Validation (1 hour)
1. Run full test suite: `npm run test:run` (all 16 files)
2. Verify coverage: `npm run test:coverage`
3. Test in watch mode: `npm run test` (check auto-reload)
4. Update CI/CD pipeline (.github/workflows)

### Phase 4: Cleanup (30 min)
1. Remove old test-startup.sh if using only Vitest
2. Delete custom harness from test files (if using Vitest's expect)
3. Document in README.md: "Run tests with `npm run test:run`"

**Total Migration Time**: ~4 hours (can be done incrementally)

---

## DECISION MATRIX

Choose **Vitest** if:
- ✅ Want fastest possible test execution (10x faster)
- ✅ Next.js 14 App Router is primary routing
- ✅ Team comfortable with modern tooling (Vite ecosystem)
- ✅ Want simpler configuration
- ✅ Planning to scale test suite (parallel execution)

Choose **Jest** if:
- ✅ Team has deep Jest expertise
- ✅ Need mature ecosystem with more plugins
- ✅ Testing async Server Components heavily
- ✅ Must support older test infrastructure

Keep **Custom harness** only if:
- ✅ Team explicitly prefers minimal dependencies
- ✅ 16 test files are all that will ever exist
- ❌ NOT recommended for growing projects

---

## SOURCES

- [Jest vs Vitest: Which Test Runner Should You Use in 2025?](https://medium.com/@ruverd/jest-vs-vitest-which-test-runner-should-you-use-in-2025-5c85e4f2bda9)
- [Vitest vs Jest - Which Should I Use for My Next.js App?](https://www.wisp.blog/blog/vitest-vs-jest-which-should-i-use-for-my-nextjs-app)
- [Testing: Vitest | Next.js Official Docs](https://nextjs.org/docs/app/guides/testing/vitest)
- [Testing: Jest | Next.js Official Docs](https://nextjs.org/docs/pages/guides/testing/jest)
- [Setting up Vitest for React and Next.js Applications](https://typescript.tv/react/setting-up-vitest-for-react-and-nextjs-applications/)
- [Efficiently Migrate From Jest to Vitest in a Next.js Project](https://dzone.com/articles/migrating-jest-to-vitest-nextjs)
- [Why I migrated from Jest to Vitest | Blog](https://www.maartenhus.nl/blog/why-i-migrated-from-jest-to-vitest/)
- [Vitest Guide: Next generation testing framework](https://generalistprogrammer.com/tutorials/vitest-npm-package-guide)
- [Choosing a TypeScript Testing Framework (2026)](https://dev.to/agent-tools-dev/choosing-a-typescript-testing-framework-jest-vs-vitest-vs-playwright-vs-cypress-2026-7j9)
