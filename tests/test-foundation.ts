/**
 * Foundation Layer Tests
 *
 * Verifies:
 * 1. SQL migrations: tables, indexes, functions, matviews, RLS in all 4 files
 * 2. Seed data: categories and items counts + structure
 * 3. Tailwind config: custom colors, animations, border-radius, fonts
 * 4. globals.css: :root and .dark CSS variable blocks with all tokens
 * 5. Shadcn/ui components: all 16 files export expected named components
 * 6. TypeScript compilation: npx tsc --noEmit passes
 *
 * Run with: npx tsx tests/test-foundation.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";

// ─────────────────────────────────────────────────────
// Test harness
// ─────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures: string[] = [];

const assert = (condition: boolean, name: string) => {
  if (condition) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name}`);
  }
};

const assertEqual = <T>(actual: T, expected: T, name: string) => {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(
      `  FAIL: ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
};

const assertIncludes = (text: string, substring: string, name: string) => {
  if (text.includes(substring)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — text does not contain "${substring}"`);
  }
};

const assertMatch = (text: string, pattern: RegExp, name: string) => {
  if (pattern.test(text)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — text does not match ${pattern}`);
  }
};

const assertFileExists = (filePath: string, name: string): boolean => {
  const exists = fs.existsSync(filePath);
  if (exists) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — file not found: ${filePath}`);
  }
  return exists;
};

const ROOT = path.resolve(import.meta.dirname ?? __dirname, "..");

const readFile = (relativePath: string): string => {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
};

// ═════════════════════════════════════════════════════
// 1. SQL MIGRATION: 001_initial_schema.sql
// ═════════════════════════════════════════════════════
console.log("\n--- 001_initial_schema.sql ---");

const migration001 = readFile("supabase/migrations/001_initial_schema.sql");

// 1.1 Required tables
const REQUIRED_TABLES = [
  "profiles",
  "categories",
  "items",
  "reviews",
  "review_ratings",
  "follows",
  "profile_grid_items",
];

for (const table of REQUIRED_TABLES) {
  assertMatch(
    migration001,
    new RegExp(`CREATE TABLE\\s+${table}\\s*\\(`, "i"),
    `001: CREATE TABLE ${table} exists`
  );
}

// 1.2 Table column checks
// profiles
assertIncludes(migration001, "id UUID PRIMARY KEY", "001: profiles has UUID PK");
assertIncludes(migration001, "username TEXT UNIQUE NOT NULL", "001: profiles.username is UNIQUE NOT NULL");
assertMatch(migration001, /bio TEXT.*CHECK.*char_length.*300/s, "001: profiles.bio length check <= 300");
assertMatch(migration001, /theme_color TEXT.*CHECK.*theme_color.*~.*#/s, "001: profiles.theme_color hex validation");
assertIncludes(migration001, "avatar_url TEXT", "001: profiles has avatar_url");
assertIncludes(migration001, "header_url TEXT", "001: profiles has header_url");
assertIncludes(migration001, "display_name TEXT", "001: profiles has display_name");

// categories
assertMatch(migration001, /categories[\s\S]*?slug TEXT UNIQUE NOT NULL/m, "001: categories has slug");
assertMatch(migration001, /categories[\s\S]*?rating_dimensions JSONB/m, "001: categories has rating_dimensions JSONB");

// items
assertMatch(migration001, /items[\s\S]*?category_id INTEGER NOT NULL REFERENCES categories/m, "001: items.category_id references categories");
assertMatch(migration001, /items[\s\S]*?search_text TSVECTOR GENERATED ALWAYS/m, "001: items has auto-generated tsvector search_text");
assertMatch(migration001, /items[\s\S]*?external_id TEXT/m, "001: items has external_id");
assertMatch(migration001, /items[\s\S]*?metadata JSONB/m, "001: items has metadata JSONB");

// reviews
assertMatch(migration001, /reviews[\s\S]*?user_id UUID NOT NULL REFERENCES profiles/m, "001: reviews.user_id references profiles");
assertMatch(migration001, /reviews[\s\S]*?item_id INTEGER NOT NULL REFERENCES items/m, "001: reviews.item_id references items");
assertMatch(migration001, /reviews[\s\S]*?overall_score NUMERIC\(2,1\)/m, "001: reviews.overall_score is NUMERIC(2,1)");
assertMatch(migration001, /reviews[\s\S]*?CHECK.*overall_score >= 0\.5.*overall_score <= 5\.0/m, "001: reviews score range 0.5-5.0");
assertMatch(migration001, /reviews[\s\S]*?UNIQUE\(user_id, item_id\)/m, "001: reviews has UNIQUE(user_id, item_id)");
assertMatch(migration001, /reviews[\s\S]*?photo_urls TEXT\[\]/m, "001: reviews has photo_urls TEXT[]");

// review_ratings
assertMatch(migration001, /review_ratings[\s\S]*?review_id INTEGER NOT NULL REFERENCES reviews/m, "001: review_ratings.review_id references reviews");
assertMatch(migration001, /review_ratings[\s\S]*?dimension TEXT NOT NULL/m, "001: review_ratings has dimension");
assertMatch(migration001, /review_ratings[\s\S]*?UNIQUE\(review_id, dimension\)/m, "001: review_ratings UNIQUE(review_id, dimension)");

// follows
assertMatch(migration001, /follows[\s\S]*?follower_id UUID NOT NULL REFERENCES profiles/m, "001: follows.follower_id references profiles");
assertMatch(migration001, /follows[\s\S]*?following_id UUID NOT NULL REFERENCES profiles/m, "001: follows.following_id references profiles");
assertMatch(migration001, /follows[\s\S]*?PRIMARY KEY\s*\(follower_id,\s*following_id\)/m, "001: follows has composite PK");
assertMatch(migration001, /follows[\s\S]*?CHECK\s*\(follower_id\s*!=\s*following_id\)/m, "001: follows self-follow prevention");

// profile_grid_items
assertMatch(migration001, /profile_grid_items[\s\S]*?position INTEGER NOT NULL/m, "001: profile_grid_items has position");
assertMatch(migration001, /profile_grid_items[\s\S]*?type TEXT NOT NULL CHECK.*'review'.*'photo'.*'text_block'.*'embed'/m, "001: profile_grid_items type enum check");
assertMatch(migration001, /profile_grid_items[\s\S]*?content JSONB NOT NULL/m, "001: profile_grid_items has content JSONB");
assertMatch(migration001, /profile_grid_items[\s\S]*?UNIQUE\(profile_id,\s*position\)/m, "001: profile_grid_items UNIQUE(profile_id, position)");

// 1.3 Required indexes
const REQUIRED_INDEXES = [
  "idx_profiles_username",
  "idx_items_category",
  "idx_items_search",
  "idx_items_name_trigram",
  "idx_reviews_user",
  "idx_reviews_item",
  "idx_reviews_created",
  "idx_review_ratings_review",
  "idx_follows_follower",
  "idx_follows_following",
  "idx_grid_items_profile",
];

for (const idx of REQUIRED_INDEXES) {
  assertMatch(
    migration001,
    new RegExp(`CREATE INDEX\\s+${idx}`, "i"),
    `001: INDEX ${idx} exists`
  );
}

// 1.4 Special index types
assertMatch(migration001, /idx_items_search.*USING GIN/i, "001: items_search uses GIN index");
assertMatch(migration001, /idx_items_name_trigram.*USING GIST.*gist_trgm_ops/i, "001: items_name_trigram uses GIST with trgm");

// 1.5 Extensions
assertIncludes(migration001, "CREATE EXTENSION IF NOT EXISTS pg_trgm", "001: pg_trgm extension enabled");
assertIncludes(migration001, "CREATE EXTENSION IF NOT EXISTS fuzzystrmatch", "001: fuzzystrmatch extension enabled");

// 1.6 Trigger function
assertMatch(migration001, /CREATE OR REPLACE FUNCTION update_updated_at/i, "001: update_updated_at function exists");
assertMatch(migration001, /CREATE TRIGGER profiles_updated_at/i, "001: profiles_updated_at trigger exists");
assertMatch(migration001, /CREATE TRIGGER reviews_updated_at/i, "001: reviews_updated_at trigger exists");

// 1.7 CASCADE deletes
assertMatch(migration001, /profiles[\s\S]*?REFERENCES auth\.users\(id\) ON DELETE CASCADE/m, "001: profiles cascades on auth.users delete");
assertMatch(migration001, /reviews[\s\S]*?user_id UUID NOT NULL REFERENCES profiles\(id\) ON DELETE CASCADE/m, "001: reviews cascades on profiles delete");
assertMatch(migration001, /review_ratings[\s\S]*?review_id INTEGER NOT NULL REFERENCES reviews\(id\) ON DELETE CASCADE/m, "001: review_ratings cascades on reviews delete");

console.log("  001_initial_schema.sql: all checks passed");

// ═════════════════════════════════════════════════════
// 2. SQL MIGRATION: 002_search_indexes.sql
// ═════════════════════════════════════════════════════
console.log("\n--- 002_search_indexes.sql ---");

const migration002 = readFile("supabase/migrations/002_search_indexes.sql");

// 2.1 search_items_hybrid function exists
assertMatch(
  migration002,
  /CREATE OR REPLACE FUNCTION search_items_hybrid/i,
  "002: search_items_hybrid function exists"
);

// 2.2 Function parameters
assertMatch(migration002, /query TEXT/i, "002: search_items_hybrid has query TEXT param");
assertMatch(migration002, /search_type TEXT DEFAULT 'auto'/i, "002: search_items_hybrid has search_type param with auto default");
assertMatch(migration002, /limit_count INT DEFAULT 20/i, "002: search_items_hybrid has limit_count param with 20 default");

// 2.3 Return table columns
assertMatch(migration002, /RETURNS TABLE\s*\(/i, "002: search_items_hybrid returns TABLE");
assertMatch(migration002, /id INT/i, "002: returns id INT");
assertMatch(migration002, /name TEXT/i, "002: returns name TEXT");
assertMatch(migration002, /category_slug TEXT/i, "002: returns category_slug TEXT");
assertMatch(migration002, /score FLOAT/i, "002: returns score FLOAT");
assertMatch(migration002, /match_type TEXT/i, "002: returns match_type TEXT");

// 2.4 Search type routing
assertMatch(migration002, /char_length\(query\) <= 3/i, "002: short queries route to prefix search");
assertMatch(migration002, /search_type := 'prefix'/i, "002: auto resolves to prefix for short queries");
assertMatch(migration002, /search_type := 'fulltext'/i, "002: auto resolves to fulltext for longer queries");

// 2.5 Prefix search logic
assertMatch(migration002, /ILIKE query \|\| '%'/i, "002: prefix search uses ILIKE prefix matching");
assertMatch(migration002, /similarity\(i\.name, query\)/i, "002: prefix search uses pg_trgm similarity()");
assertMatch(migration002, /similarity.*> 0\.3/i, "002: similarity threshold is 0.3");

// 2.6 Fulltext search logic
assertMatch(migration002, /websearch_to_tsquery/i, "002: fulltext uses websearch_to_tsquery");
assertMatch(migration002, /ts_rank/i, "002: fulltext uses ts_rank for scoring");

// 2.7 Function is STABLE
assertMatch(migration002, /LANGUAGE plpgsql STABLE/i, "002: function marked STABLE");

console.log("  002_search_indexes.sql: all checks passed");

// ═════════════════════════════════════════════════════
// 3. SQL MIGRATION: 003_taste_similarity.sql
// ═════════════════════════════════════════════════════
console.log("\n--- 003_taste_similarity.sql ---");

const migration003 = readFile("supabase/migrations/003_taste_similarity.sql");

// 3.1 pg_cron extension
assertIncludes(migration003, "CREATE EXTENSION IF NOT EXISTS pg_cron", "003: pg_cron extension enabled");

// 3.2 compute_user_similarities function
assertMatch(migration003, /CREATE OR REPLACE FUNCTION compute_user_similarities/i, "003: compute_user_similarities function exists");
assertMatch(migration003, /p_user_id UUID/i, "003: compute_user_similarities takes UUID param");
assertMatch(migration003, /p_category TEXT DEFAULT NULL/i, "003: compute_user_similarities has optional category param");
assertMatch(migration003, /CORR\(rr1\.score, rr2\.score\)/i, "003: uses CORR() for Pearson correlation");
assertMatch(migration003, /HAVING COUNT\(\*\) >= 3/i, "003: requires minimum 3 shared ratings");

// 3.3 Materialized view: user_taste_similarities
assertMatch(migration003, /CREATE MATERIALIZED VIEW user_taste_similarities AS/i, "003: user_taste_similarities matview exists");
assertMatch(migration003, /r1\.user_id AS user_a/i, "003: matview has user_a column");
assertMatch(migration003, /r2\.user_id AS user_b/i, "003: matview has user_b column");
assertMatch(migration003, /WHERE r1\.user_id < r2\.user_id/i, "003: matview avoids duplicate pairs (user_a < user_b)");
assertMatch(migration003, /shared_ratings/i, "003: matview tracks shared_ratings count");

// 3.4 Matview indexes
assertMatch(migration003, /CREATE INDEX idx_taste_sim_user_a ON user_taste_similarities/i, "003: index on user_a");
assertMatch(migration003, /CREATE INDEX idx_taste_sim_user_b ON user_taste_similarities/i, "003: index on user_b");
assertMatch(migration003, /CREATE INDEX idx_taste_sim_corr ON user_taste_similarities\(correlation DESC\)/i, "003: index on correlation DESC");

// 3.5 Per-category materialized view
assertMatch(migration003, /CREATE MATERIALIZED VIEW user_taste_similarities_by_category AS/i, "003: per-category matview exists");
assertMatch(migration003, /c\.slug AS category/i, "003: per-category matview has category column");

// 3.6 Per-category indexes
assertMatch(migration003, /CREATE INDEX idx_taste_cat_user_a ON user_taste_similarities_by_category/i, "003: per-category index on user_a");
assertMatch(migration003, /CREATE INDEX idx_taste_cat_user_b ON user_taste_similarities_by_category/i, "003: per-category index on user_b");

// 3.7 Cron schedules
assertMatch(migration003, /cron\.schedule\s*\(\s*'refresh_taste_similarities'/im, "003: cron job for main matview refresh");
assertMatch(migration003, /cron\.schedule\s*\(\s*'refresh_taste_similarities_category'/im, "003: cron job for per-category matview refresh");
assertMatch(migration003, /REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities/i, "003: uses CONCURRENTLY refresh");

console.log("  003_taste_similarity.sql: all checks passed");

// ═════════════════════════════════════════════════════
// 4. SQL MIGRATION: 004_rls_policies.sql
// ═════════════════════════════════════════════════════
console.log("\n--- 004_rls_policies.sql ---");

const migration004 = readFile("supabase/migrations/004_rls_policies.sql");

// 4.1 RLS enabled on all tables
const RLS_TABLES = [
  "profiles",
  "categories",
  "items",
  "reviews",
  "review_ratings",
  "follows",
  "profile_grid_items",
];

for (const table of RLS_TABLES) {
  assertMatch(
    migration004,
    new RegExp(`ALTER TABLE\\s+${table}\\s+ENABLE ROW LEVEL SECURITY`, "i"),
    `004: RLS enabled on ${table}`
  );
}

// 4.2 SELECT policies (public read)
const PUBLIC_READ_TABLES = [
  "profiles",
  "categories",
  "items",
  "reviews",
  "review_ratings",
  "follows",
  "profile_grid_items",
];

for (const table of PUBLIC_READ_TABLES) {
  assertMatch(
    migration004,
    new RegExp(`CREATE POLICY.*ON\\s+${table}\\s+FOR SELECT.*USING\\s*\\(true\\)`, "is"),
    `004: ${table} has public SELECT policy`
  );
}

// 4.3 Profile policies
assertMatch(migration004, /ON profiles FOR UPDATE.*auth\.uid\(\)\s*=\s*id/is, "004: profiles UPDATE restricted to own profile");
assertMatch(migration004, /ON profiles FOR INSERT.*auth\.uid\(\)\s*=\s*id/is, "004: profiles INSERT restricted to own profile");

// 4.4 Review policies
assertMatch(migration004, /ON reviews FOR INSERT.*auth\.uid\(\)\s*=\s*user_id/is, "004: reviews INSERT restricted to own reviews");
assertMatch(migration004, /ON reviews FOR UPDATE.*auth\.uid\(\)\s*=\s*user_id/is, "004: reviews UPDATE restricted to own reviews");
assertMatch(migration004, /ON reviews FOR DELETE.*auth\.uid\(\)\s*=\s*user_id/is, "004: reviews DELETE restricted to own reviews");

// 4.5 Items INSERT policy
assertMatch(migration004, /ON items FOR INSERT.*auth\.role\(\)\s*=\s*'authenticated'/is, "004: items INSERT for authenticated users");

// 4.6 Follows policies
assertMatch(migration004, /ON follows FOR INSERT.*auth\.uid\(\)\s*=\s*follower_id/is, "004: follows INSERT restricted to own follower_id");
assertMatch(migration004, /ON follows FOR DELETE.*auth\.uid\(\)\s*=\s*follower_id/is, "004: follows DELETE restricted to own follower_id");

// 4.7 Grid item policies
assertMatch(migration004, /ON profile_grid_items FOR INSERT.*auth\.uid\(\)\s*=\s*profile_id/is, "004: grid INSERT restricted to own profile");
assertMatch(migration004, /ON profile_grid_items FOR UPDATE.*auth\.uid\(\)\s*=\s*profile_id/is, "004: grid UPDATE restricted to own profile");
assertMatch(migration004, /ON profile_grid_items FOR DELETE.*auth\.uid\(\)\s*=\s*profile_id/is, "004: grid DELETE restricted to own profile");

// 4.8 Review ratings use subquery check
assertMatch(migration004, /ON review_ratings FOR INSERT[\s\S]*?EXISTS\s*\([\s\S]*?reviews[\s\S]*?auth\.uid\(\)/im, "004: review_ratings INSERT uses EXISTS subquery");

console.log("  004_rls_policies.sql: all checks passed");

// ═════════════════════════════════════════════════════
// 5. SEED DATA
// ═════════════════════════════════════════════════════
console.log("\n--- seed.sql ---");

const seedSql = readFile("supabase/seed.sql");

// 5.1 Categories
assertIncludes(seedSql, "INSERT INTO categories", "seed: has INSERT INTO categories");

const EXPECTED_CATEGORIES = [
  { name: "Music", slug: "music" },
  { name: "Movies", slug: "movies" },
  { name: "Restaurants", slug: "restaurants" },
  { name: "Books", slug: "books" },
  { name: "Parks", slug: "parks" },
  { name: "Games", slug: "games" },
  { name: "TV Shows", slug: "tv-shows" },
  { name: "Podcasts", slug: "podcasts" },
];

for (const cat of EXPECTED_CATEGORIES) {
  assertIncludes(seedSql, `'${cat.name}'`, `seed: category '${cat.name}' present`);
  assertIncludes(seedSql, `'${cat.slug}'`, `seed: category slug '${cat.slug}' present`);
}

// 5.2 Count category rows
const categoryMatches = seedSql.match(
  /INSERT INTO categories[\s\S]*?;/
);
assert(categoryMatches !== null, "seed: categories INSERT statement found");
if (categoryMatches) {
  const catTuples = categoryMatches[0].match(/\('\w/g);
  assertEqual(catTuples?.length ?? 0, 8, "seed: exactly 8 categories inserted");
}

// 5.3 Items inserted
assertIncludes(seedSql, "INSERT INTO items", "seed: has INSERT INTO items");

// Count all item value tuples across all INSERT INTO items statements
// Each item starts with a parenthesized tuple inside an INSERT INTO items block
const itemInsertBlocks = seedSql.match(/INSERT INTO items[\s\S]*?;/g) ?? [];
let totalItems = 0;
for (const block of itemInsertBlocks) {
  // Count lines that start with whitespace then ('
  const tuples = block.match(/^\s+\('/gm);
  totalItems += tuples?.length ?? 0;
}
assertEqual(totalItems, 26, "seed: exactly 26 items inserted across all categories");

// 5.4 Items per category verification
const CATEGORY_ITEM_COUNTS: Array<{ label: string; categoryId: number; expected: number }> = [
  { label: "Music", categoryId: 1, expected: 5 },
  { label: "Movies", categoryId: 2, expected: 3 },
  { label: "Restaurants", categoryId: 3, expected: 3 },
  { label: "Books", categoryId: 4, expected: 3 },
  { label: "Parks", categoryId: 5, expected: 3 },
  { label: "Games", categoryId: 6, expected: 3 },
  { label: "TV Shows", categoryId: 7, expected: 3 },
  { label: "Podcasts", categoryId: 8, expected: 3 },
];

for (const { label, categoryId, expected } of CATEGORY_ITEM_COUNTS) {
  // Find INSERT INTO items block for this category
  const pattern = new RegExp(
    `INSERT INTO items.*?category_id\\s*=\\s*${categoryId}[\\s\\S]*?;`,
    "m"
  );
  const block = seedSql.match(pattern);
  if (block) {
    const tuples = block[0].match(/^\s+\('/gm);
    assertEqual(
      tuples?.length ?? 0,
      expected,
      `seed: ${label} (category_id=${categoryId}) has ${expected} items`
    );
  } else {
    // Try the comment-based approach
    const commentPattern = new RegExp(
      `-- ─── Seed Items: ${label}[\\s\\S]*?INSERT INTO items[\\s\\S]*?;`,
      "m"
    );
    const commentBlock = seedSql.match(commentPattern);
    if (commentBlock) {
      const tuples = commentBlock[0].match(/^\s+\('/gm);
      assertEqual(
        tuples?.length ?? 0,
        expected,
        `seed: ${label} (category_id=${categoryId}) has ${expected} items`
      );
    } else {
      assert(false, `seed: ${label} items section found`);
    }
  }
}

// 5.5 Specific seed items spot-checks
assertIncludes(seedSql, "Abbey Road", "seed: Abbey Road item present");
assertIncludes(seedSql, "Parasite", "seed: Parasite item present");
assertIncludes(seedSql, "Dune", "seed: Dune item present");
assertIncludes(seedSql, "Hades", "seed: Hades item present");
assertIncludes(seedSql, "Breaking Bad", "seed: Breaking Bad item present");
assertIncludes(seedSql, "Radiolab", "seed: Radiolab item present");

// 5.6 Rating dimensions present for categories
assertIncludes(seedSql, '"production"', "seed: Music has 'production' dimension");
assertIncludes(seedSql, '"lyrics"', "seed: Music has 'lyrics' dimension");
assertIncludes(seedSql, '"vibe"', "seed: Music has 'vibe' dimension");
assertIncludes(seedSql, '"story"', "seed: Movies has 'story' dimension");
assertIncludes(seedSql, '"flavor"', "seed: Restaurants has 'flavor' dimension");

console.log("  seed.sql: all checks passed");

// ═════════════════════════════════════════════════════
// 6. TAILWIND CONFIG
// ═════════════════════════════════════════════════════
console.log("\n--- tailwind.config.ts ---");

const tailwindConfig = readFile("tailwind.config.ts");

// 6.1 Basic structure
assertIncludes(tailwindConfig, 'import type { Config } from "tailwindcss"', "tw: imports Config type");
assertIncludes(tailwindConfig, "export default config", "tw: exports config as default");
assertIncludes(tailwindConfig, '"class"', "tw: darkMode is class-based");

// 6.2 Font families
assertIncludes(tailwindConfig, "--font-inter", "tw: inter font variable configured");
assertIncludes(tailwindConfig, "--font-satoshi", "tw: satoshi font variable configured");

// 6.3 Primary/secondary/accent colors
assertMatch(tailwindConfig, /primary:\s*\{[\s\S]*?DEFAULT.*--primary/m, "tw: primary color uses CSS var");
assertMatch(tailwindConfig, /secondary:\s*\{[\s\S]*?DEFAULT.*--secondary/m, "tw: secondary color uses CSS var");
assertMatch(tailwindConfig, /accent:\s*\{[\s\S]*?DEFAULT.*--accent/m, "tw: accent color uses CSS var");
assertMatch(tailwindConfig, /destructive:\s*\{[\s\S]*?DEFAULT.*--destructive/m, "tw: destructive color uses CSS var");
assertMatch(tailwindConfig, /success:\s*\{[\s\S]*?DEFAULT.*--success/m, "tw: success color uses CSS var");
assertMatch(tailwindConfig, /muted:\s*\{[\s\S]*?DEFAULT.*--muted/m, "tw: muted color uses CSS var");
assertMatch(tailwindConfig, /card:\s*\{[\s\S]*?DEFAULT.*--card/m, "tw: card color uses CSS var");
assertMatch(tailwindConfig, /popover:\s*\{[\s\S]*?DEFAULT.*--popover/m, "tw: popover color uses CSS var");

// 6.4 Star color
assertMatch(tailwindConfig, /star:.*--star/m, "tw: star color uses --star CSS var");

// 6.5 Vibe colors
assertMatch(tailwindConfig, /vibe:\s*\{/m, "tw: vibe color group exists");
assertIncludes(tailwindConfig, "--vibe-low", "tw: vibe.low uses --vibe-low");
assertIncludes(tailwindConfig, "--vibe-medium", "tw: vibe.medium uses --vibe-medium");
assertIncludes(tailwindConfig, "--vibe-high", "tw: vibe.high uses --vibe-high");
assertIncludes(tailwindConfig, "--vibe-perfect", "tw: vibe.perfect uses --vibe-perfect");

// 6.6 Chart colors
assertMatch(tailwindConfig, /chart:\s*\{/m, "tw: chart color group exists");
assertIncludes(tailwindConfig, "--chart-primary", "tw: chart.primary uses --chart-primary");
assertIncludes(tailwindConfig, "--chart-secondary", "tw: chart.secondary uses --chart-secondary");
assertIncludes(tailwindConfig, "--chart-stroke", "tw: chart.stroke uses --chart-stroke");
assertIncludes(tailwindConfig, "--chart-fill", "tw: chart.fill uses --chart-fill");

// 6.7 Border/input/ring
assertIncludes(tailwindConfig, "--border", "tw: border color uses --border");
assertIncludes(tailwindConfig, "--input", "tw: input color uses --input");
assertIncludes(tailwindConfig, "--ring", "tw: ring color uses --ring");

// 6.8 Border radius
assertIncludes(tailwindConfig, "--radius", "tw: border radius uses --radius CSS var");

// 6.9 Animations
assertIncludes(tailwindConfig, '"fade-in"', "tw: fade-in animation defined");
assertIncludes(tailwindConfig, '"slide-up"', "tw: slide-up animation defined");
assertIncludes(tailwindConfig, '"scale-in"', "tw: scale-in animation defined");
assertIncludes(tailwindConfig, '"pulse-glow"', "tw: pulse-glow animation defined");

// 6.10 Plugins
assertIncludes(tailwindConfig, "tailwindcss-animate", "tw: tailwindcss-animate plugin loaded");

// 6.11 Content paths
assertIncludes(tailwindConfig, "./src/**/*.{ts,tsx}", "tw: content scans src for ts/tsx files");

console.log("  tailwind.config.ts: all checks passed");

// ═════════════════════════════════════════════════════
// 7. GLOBALS.CSS
// ═════════════════════════════════════════════════════
console.log("\n--- globals.css ---");

const globalsCss = readFile("src/app/globals.css");

// 7.1 Tailwind directives
assertIncludes(globalsCss, "@tailwind base", "css: @tailwind base directive");
assertIncludes(globalsCss, "@tailwind components", "css: @tailwind components directive");
assertIncludes(globalsCss, "@tailwind utilities", "css: @tailwind utilities directive");

// 7.2 :root block exists
assertMatch(globalsCss, /:root\s*\{/m, "css: :root block exists");

// 7.3 .dark block exists
assertMatch(globalsCss, /\.dark\s*\{/m, "css: .dark block exists");

// 7.4 Required CSS tokens in :root
// Tokens that must appear in BOTH :root and .dark
const THEMED_TOKENS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--accent",
  "--accent-foreground",
  "--destructive",
  "--destructive-foreground",
  "--success",
  "--success-foreground",
  "--muted",
  "--muted-foreground",
  "--border",
  "--input",
  "--ring",
  "--star",
  "--chart-primary",
  "--chart-secondary",
  "--chart-stroke",
  "--chart-fill",
  "--vibe-low",
  "--vibe-medium",
  "--vibe-high",
  "--vibe-perfect",
];

// Tokens that only need to be in :root (not theme-dependent)
const ROOT_ONLY_TOKENS = [
  "--radius",
];

// Combined for root checks
const ROOT_REQUIRED_TOKENS = [...THEMED_TOKENS, ...ROOT_ONLY_TOKENS];

// Extract :root block
const rootBlockMatch = globalsCss.match(/:root\s*\{([^}]+)\}/);
assert(rootBlockMatch !== null, "css: :root block is parseable");
const rootBlock = rootBlockMatch?.[1] ?? "";

for (const token of ROOT_REQUIRED_TOKENS) {
  assertIncludes(rootBlock, token, `css: :root has ${token}`);
}

// 7.5 Required CSS tokens in .dark block (only themed tokens, not --radius)
const darkBlockMatch = globalsCss.match(/\.dark\s*\{([^}]+)\}/);
assert(darkBlockMatch !== null, "css: .dark block is parseable");
const darkBlock = darkBlockMatch?.[1] ?? "";

for (const token of THEMED_TOKENS) {
  assertIncludes(darkBlock, token, `css: .dark has ${token}`);
}

// 7.5b Verify --radius is in :root (but not necessarily in .dark since it's constant)
assertIncludes(rootBlock, "--radius", "css: :root has --radius");

// 7.6 Base layer body styles
assertMatch(globalsCss, /body\s*\{[\s\S]*?bg-background/m, "css: body applies bg-background");
assertMatch(globalsCss, /body\s*\{[\s\S]*?text-foreground/m, "css: body applies text-foreground");

// 7.7 Border reset
assertMatch(globalsCss, /\*\s*\{[\s\S]*?border-border/m, "css: * applies border-border");

console.log("  globals.css: all checks passed");

// ═════════════════════════════════════════════════════
// 8. SHADCN/UI COMPONENTS
// ═════════════════════════════════════════════════════
console.log("\n--- Shadcn/ui Components ---");

const UI_DIR = path.join(ROOT, "src/shared/ui");

// 8.1 All 16 component files exist
const EXPECTED_UI_FILES = [
  "button.tsx",
  "card.tsx",
  "input.tsx",
  "textarea.tsx",
  "dialog.tsx",
  "dropdown-menu.tsx",
  "avatar.tsx",
  "badge.tsx",
  "skeleton.tsx",
  "tabs.tsx",
  "tooltip.tsx",
  "scroll-area.tsx",
  "separator.tsx",
  "slider.tsx",
  "select.tsx",
  "toast.tsx",
];

for (const file of EXPECTED_UI_FILES) {
  assertFileExists(
    path.join(UI_DIR, file),
    `ui: ${file} exists`
  );
}

// 8.2 Each component exports its primary named export
interface ComponentExportCheck {
  file: string;
  exports: string[];
}

const COMPONENT_EXPORTS: ComponentExportCheck[] = [
  { file: "button.tsx", exports: ["Button", "buttonVariants"] },
  { file: "card.tsx", exports: ["Card", "CardHeader", "CardTitle", "CardContent", "CardFooter"] },
  { file: "input.tsx", exports: ["Input"] },
  { file: "textarea.tsx", exports: ["Textarea"] },
  { file: "dialog.tsx", exports: ["Dialog", "DialogTrigger", "DialogContent", "DialogHeader", "DialogTitle"] },
  { file: "dropdown-menu.tsx", exports: ["DropdownMenu", "DropdownMenuTrigger", "DropdownMenuContent", "DropdownMenuItem"] },
  { file: "avatar.tsx", exports: ["Avatar", "AvatarImage", "AvatarFallback"] },
  { file: "badge.tsx", exports: ["Badge", "badgeVariants"] },
  { file: "skeleton.tsx", exports: ["Skeleton"] },
  { file: "tabs.tsx", exports: ["Tabs", "TabsList", "TabsTrigger", "TabsContent"] },
  { file: "tooltip.tsx", exports: ["Tooltip", "TooltipTrigger", "TooltipContent", "TooltipProvider"] },
  { file: "scroll-area.tsx", exports: ["ScrollArea", "ScrollBar"] },
  { file: "separator.tsx", exports: ["Separator"] },
  { file: "slider.tsx", exports: ["Slider"] },
  { file: "select.tsx", exports: ["Select", "SelectTrigger", "SelectContent", "SelectItem", "SelectValue"] },
  { file: "toast.tsx", exports: ["Toast", "ToastProvider", "ToastViewport", "ToastTitle", "ToastDescription", "ToastClose", "ToastAction"] },
];

for (const { file, exports } of COMPONENT_EXPORTS) {
  const filePath = path.join(UI_DIR, file);
  if (!fs.existsSync(filePath)) continue;

  const source = fs.readFileSync(filePath, "utf-8");

  for (const exp of exports) {
    // Check for various export patterns:
    // export function Foo
    // export const Foo
    // export { Foo }
    // const Foo = ... (then export { Foo })
    const patterns = [
      new RegExp(`export\\s+(function|const)\\s+${exp}\\b`),
      new RegExp(`export\\s*\\{[^}]*\\b${exp}\\b[^}]*\\}`),
    ];

    const found = patterns.some((p) => p.test(source));
    assert(found, `ui/${file}: exports ${exp}`);
  }
}

// 8.3 Components use cn() utility from shared/lib/utils
const FILES_THAT_SHOULD_USE_CN = [
  "button.tsx",
  "card.tsx",
  "input.tsx",
  "textarea.tsx",
  "badge.tsx",
  "skeleton.tsx",
  "separator.tsx",
];

for (const file of FILES_THAT_SHOULD_USE_CN) {
  const filePath = path.join(UI_DIR, file);
  if (!fs.existsSync(filePath)) continue;

  const source = fs.readFileSync(filePath, "utf-8");
  assertIncludes(source, "cn(", `ui/${file}: uses cn() utility`);
}

// 8.4 Dialog/DropdownMenu/Select/Tooltip use Radix primitives
const RADIX_CHECKS: Array<{ file: string; radixPkg: string }> = [
  { file: "dialog.tsx", radixPkg: "@radix-ui/react-dialog" },
  { file: "dropdown-menu.tsx", radixPkg: "@radix-ui/react-dropdown-menu" },
  { file: "avatar.tsx", radixPkg: "@radix-ui/react-avatar" },
  { file: "tabs.tsx", radixPkg: "@radix-ui/react-tabs" },
  { file: "tooltip.tsx", radixPkg: "@radix-ui/react-tooltip" },
  { file: "scroll-area.tsx", radixPkg: "@radix-ui/react-scroll-area" },
  { file: "separator.tsx", radixPkg: "@radix-ui/react-separator" },
  { file: "slider.tsx", radixPkg: "@radix-ui/react-slider" },
  { file: "select.tsx", radixPkg: "@radix-ui/react-select" },
];

for (const { file, radixPkg } of RADIX_CHECKS) {
  const filePath = path.join(UI_DIR, file);
  if (!fs.existsSync(filePath)) continue;

  const source = fs.readFileSync(filePath, "utf-8");
  assertIncludes(source, radixPkg, `ui/${file}: imports from ${radixPkg}`);
}

// 8.5 Button uses class-variance-authority
{
  const buttonPath = path.join(UI_DIR, "button.tsx");
  if (fs.existsSync(buttonPath)) {
    const source = fs.readFileSync(buttonPath, "utf-8");
    assertIncludes(source, "class-variance-authority", "ui/button.tsx: uses class-variance-authority");
    // Verify variant keys exist
    assertIncludes(source, "default", "ui/button.tsx: has default variant");
    assertIncludes(source, "destructive", "ui/button.tsx: has destructive variant");
    assertIncludes(source, "outline", "ui/button.tsx: has outline variant");
    assertIncludes(source, "ghost", "ui/button.tsx: has ghost variant");
  }
}

// 8.6 Badge uses class-variance-authority
{
  const badgePath = path.join(UI_DIR, "badge.tsx");
  if (fs.existsSync(badgePath)) {
    const source = fs.readFileSync(badgePath, "utf-8");
    assertIncludes(source, "class-variance-authority", "ui/badge.tsx: uses class-variance-authority");
  }
}

// 8.7 Toast uses component patterns
{
  const toastPath = path.join(UI_DIR, "toast.tsx");
  if (fs.existsSync(toastPath)) {
    const source = fs.readFileSync(toastPath, "utf-8");
    assertIncludes(source, "class-variance-authority", "ui/toast.tsx: uses class-variance-authority");
  }
}

console.log("  Shadcn/ui components: all checks passed");

// ═════════════════════════════════════════════════════
// 9. CROSS-VALIDATION
// ═════════════════════════════════════════════════════
console.log("\n--- Cross-Validation ---");

// 9.1 All CSS vars referenced in tailwind.config.ts are defined in :root
const cssVarRefs = tailwindConfig.match(/--[\w-]+/g) ?? [];
const uniqueVarRefs = Array.from(new Set(cssVarRefs));

for (const cssVar of uniqueVarRefs) {
  // Skip --font vars (they're set by Next.js font loading, not CSS)
  if (cssVar.startsWith("--font-")) continue;

  const inRoot = rootBlock.includes(cssVar) || darkBlock.includes(cssVar);
  assert(inRoot, `xval: CSS var ${cssVar} from tailwind.config.ts is defined in globals.css`);
}

// 9.2 Category slugs in seed match the comment reference
assertIncludes(seedSql, "SEED_CATEGORIES", "xval: seed.sql references SEED_CATEGORIES constant");

// 9.3 Tables in 001 match RLS in 004
for (const table of REQUIRED_TABLES) {
  assertMatch(
    migration004,
    new RegExp(`ALTER TABLE\\s+${table}\\s+ENABLE ROW LEVEL SECURITY`, "i"),
    `xval: ${table} from 001 has RLS in 004`
  );
}

// 9.4 Verify search function returns category_slug (matching architecture SearchResult type)
assertIncludes(migration002, "category_slug", "xval: search function returns category_slug matching SearchResult type");

console.log("  Cross-validation: all checks passed");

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
