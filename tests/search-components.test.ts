/**
 * Search Components Tests
 *
 * Verifies the search UI correctly displays real profiles, real categories,
 * and passes category filters through the proper data flow.
 *
 * Tests use source code analysis (reading and pattern-matching the component
 * source files) since React Testing Library is not configured. This follows
 * the same pattern used in test-search-item-discovery-ui.ts.
 *
 * Run with: npx tsx tests/search-components.test.ts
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

function assertIncludes(text: string, substring: string, name: string) {
  if (text.includes(substring)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — text does not include "${substring}"`);
  }
}

function assertMatch(text: string, pattern: RegExp, name: string) {
  if (pattern.test(text)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — text does not match ${pattern}`);
  }
}

function assertNotMatch(text: string, pattern: RegExp, name: string) {
  if (!pattern.test(text)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — text should NOT match ${pattern}`);
  }
}

// ─────────────────────────────────────────────────────
// Read source files
// ─────────────────────────────────────────────────────

const ROOT = path.resolve(__dirname, "..");

function readSource(relPath: string): string {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    console.error(`  FILE NOT FOUND: ${relPath}`);
    return "";
  }
  return fs.readFileSync(fullPath, "utf-8");
}

const searchResultsSrc = readSource("src/features/search/components/search-results.tsx");
const searchBarSrc = readSource("src/features/search/components/search-bar.tsx");
const searchEmptySrc = readSource("src/features/search/components/search-empty.tsx");
const searchPageSrc = readSource("src/app/(app)/search/page.tsx");
const searchTypesSrc = readSource("src/features/search/types.ts");
const searchQueriesSrc = readSource("src/features/search/lib/search-queries.ts");
const constantsSrc = readSource("src/shared/lib/constants.ts");

// ═════════════════════════════════════════════════════
// 1. People tab renders real profiles
// ═════════════════════════════════════════════════════
console.log("\n--- People tab renders real profiles ---");

{
  // Verify SearchResults accepts profileResults prop (the real profile data)
  assertMatch(
    searchResultsSrc,
    /profileResults:\s*ProfileSearchResult\[\]/,
    "SearchResults accepts profileResults: ProfileSearchResult[] prop"
  );

  // Verify ProfileSearchResult type has the real profile fields
  assertIncludes(searchTypesSrc, "username: string", "ProfileSearchResult has username field");
  assertIncludes(searchTypesSrc, "displayName: string", "ProfileSearchResult has displayName field");
  assertIncludes(searchTypesSrc, "bio: string", "ProfileSearchResult has bio field");
  assertIncludes(searchTypesSrc, "avatarUrl: string | null", "ProfileSearchResult has avatarUrl field");
  assertIncludes(searchTypesSrc, "id: string", "ProfileSearchResult has id field");
  assertIncludes(searchTypesSrc, "score: number", "ProfileSearchResult has score field");

  // Verify People tab renders profile.displayName
  assertMatch(
    searchResultsSrc,
    /profile\.displayName/,
    "People tab renders profile.displayName"
  );

  // Verify People tab renders profile.username
  assertMatch(
    searchResultsSrc,
    /profile\.username/,
    "People tab renders profile.username"
  );

  // Verify People tab renders bio
  assertMatch(
    searchResultsSrc,
    /profile\.bio/,
    "People tab renders profile.bio"
  );

  // Verify PeopleResultRow renders UserAvatar with profile data
  assertMatch(
    searchResultsSrc,
    /UserAvatar/,
    "People tab uses UserAvatar component"
  );
  assertMatch(
    searchResultsSrc,
    /profile\.avatarUrl/,
    "People tab passes avatarUrl to UserAvatar"
  );

  // Verify People tab iterates over profileResults (not results/items)
  assertMatch(
    searchResultsSrc,
    /profileResults\.map/,
    "People tab iterates over profileResults array"
  );

  // Verify PeopleResultRow component exists and handles the profile rendering
  assertMatch(
    searchResultsSrc,
    /function\s+PeopleResultRow/,
    "PeopleResultRow component is defined"
  );
}

// ═════════════════════════════════════════════════════
// 2. People tab links to profile pages
// ═════════════════════════════════════════════════════
console.log("\n--- People tab links to profile pages ---");

{
  // Verify People tab links to /profile/${username}
  assertMatch(
    searchResultsSrc,
    /href=\{`\/profile\/\$\{profile\.username\}`\}/,
    "People tab links to /profile/${profile.username}"
  );

  // Verify People tab does NOT link to /item/ paths
  // Extract PeopleResultRow by finding text between its definition and the next function
  const peopleStart = searchResultsSrc.indexOf("function PeopleResultRow");
  const nextFuncAfterPeople = searchResultsSrc.indexOf("\nexport function", peopleStart);
  const peopleRowSrc = nextFuncAfterPeople > 0
    ? searchResultsSrc.slice(peopleStart, nextFuncAfterPeople)
    : searchResultsSrc.slice(peopleStart);

  if (peopleStart >= 0) {
    assert(
      !peopleRowSrc.includes("/item/"),
      "PeopleResultRow does NOT contain /item/ links"
    );
    assert(
      peopleRowSrc.includes("/profile/"),
      "PeopleResultRow contains /profile/ links"
    );
  } else {
    assert(false, "PeopleResultRow function not found in search-results.tsx");
  }

  // Verify ItemResultRow uses /item/ links (for contrast)
  assertMatch(
    searchResultsSrc,
    /href=\{`\/item\/\$\{result\.id\}`\}/,
    "ItemResultRow correctly links to /item/${result.id}"
  );
}

// ═════════════════════════════════════════════════════
// 3. People tab empty state
// ═════════════════════════════════════════════════════
console.log("\n--- People tab empty state ---");

{
  // Verify People tab shows SearchEmpty when profileResults is empty
  assertMatch(
    searchResultsSrc,
    /activeTab\s*===\s*"people"/,
    "SearchResults checks for 'people' activeTab"
  );

  // Verify the empty state check: profileResults.length === 0 → SearchEmpty
  assertMatch(
    searchResultsSrc,
    /profileResults\.length\s*===\s*0/,
    "People tab checks if profileResults is empty"
  );

  // Verify SearchEmpty is rendered in the people tab when empty
  assertIncludes(
    searchResultsSrc,
    "SearchEmpty",
    "SearchResults imports/uses SearchEmpty component"
  );

  // Verify SearchEmpty component exists and displays the query
  assertMatch(
    searchEmptySrc,
    /export\s+function\s+SearchEmpty/,
    "SearchEmpty is exported as a named function"
  );
  assertMatch(
    searchEmptySrc,
    /query:\s*string/,
    "SearchEmpty accepts query prop"
  );
  assertIncludes(
    searchEmptySrc,
    "No results",
    "SearchEmpty displays 'No results' message"
  );
}

// ═════════════════════════════════════════════════════
// 4. Categories tab shows real categories
// ═════════════════════════════════════════════════════
console.log("\n--- Categories tab shows real categories ---");

{
  // Verify there IS a "Categories" tab (not "Tags")
  assertIncludes(
    searchResultsSrc,
    '"categories"',
    "SearchResults handles 'categories' activeTab"
  );

  // Verify the search page renders a "Categories" tab trigger
  assertMatch(
    searchPageSrc,
    /TabsTrigger\s+value="categories"/,
    "Search page has a TabsTrigger with value='categories'"
  );

  // Check the tab label is "Categories" (not "Tags")
  assertMatch(
    searchPageSrc,
    /Categories\s*<\/TabsTrigger>/,
    "Tab is labeled 'Categories' (not 'Tags')"
  );

  // Verify search-bar.tsx also has "Categories" tab
  assertMatch(
    searchBarSrc,
    /Categories\s*<\/TabsTrigger>/,
    "SearchBar also has 'Categories' tab label"
  );

  // Verify SearchResults imports SEED_CATEGORIES from constants
  assertMatch(
    searchResultsSrc,
    /SEED_CATEGORIES/,
    "SearchResults imports SEED_CATEGORIES"
  );

  // Verify SearchResults renders SEED_CATEGORIES items
  assertMatch(
    searchResultsSrc,
    /SEED_CATEGORIES\.map/,
    "Categories tab iterates over SEED_CATEGORIES"
  );

  // Verify category names are rendered (cat.name)
  assertMatch(
    searchResultsSrc,
    /cat\.name/,
    "Categories tab renders cat.name from SEED_CATEGORIES"
  );

  // Verify all 8 category slugs are in SEED_CATEGORIES
  const expectedSlugs = [
    "music", "movies", "restaurants", "books",
    "parks", "games", "tv-shows", "podcasts",
  ];
  for (const slug of expectedSlugs) {
    assertIncludes(
      constantsSrc,
      `slug: "${slug}"`,
      `SEED_CATEGORIES includes '${slug}' category`
    );
  }

  // Verify category icons are used (icons map exists in search-results)
  assertMatch(
    searchResultsSrc,
    /CATEGORY_ICON_MAP/,
    "SearchResults uses CATEGORY_ICON_MAP for category icons"
  );
}

// ═════════════════════════════════════════════════════
// 5. Category click filters results
// ═════════════════════════════════════════════════════
console.log("\n--- Category click filters results ---");

{
  // Verify category buttons call onCategorySelect
  assertMatch(
    searchResultsSrc,
    /onCategorySelect/,
    "SearchResults uses onCategorySelect callback"
  );

  // Verify category button onClick calls onCategorySelect with slug
  assertMatch(
    searchResultsSrc,
    /onClick=\{.*onCategorySelect.*cat\.slug/s,
    "Category button onClick invokes onCategorySelect with cat.slug"
  );

  // Verify the toggle behavior: clicking selected category deselects it
  assertMatch(
    searchResultsSrc,
    /isSelected\s*\?\s*null\s*:\s*cat\.slug/,
    "Category click toggles: selected → null, unselected → slug"
  );

  // Verify selectedCategory is part of the props
  assertMatch(
    searchResultsSrc,
    /selectedCategory:\s*string\s*\|\s*null/,
    "SearchResults accepts selectedCategory: string | null prop"
  );

  // Verify visual selection state
  assertMatch(
    searchResultsSrc,
    /selectedCategory\s*===\s*cat\.slug/,
    "Categories tab tracks which category is selected"
  );
}

// ═════════════════════════════════════════════════════
// 6. Search bar passes category filter
// ═════════════════════════════════════════════════════
console.log("\n--- Search bar passes category filter ---");

{
  // Verify search page passes filter_category to the RPC
  assertMatch(
    searchPageSrc,
    /filter_category:\s*selectedCategory/,
    "Search page passes selectedCategory as filter_category to RPC"
  );

  // Verify search-bar.tsx also passes filter_category
  assertMatch(
    searchBarSrc,
    /filter_category:\s*selectedCategory/,
    "SearchBar passes selectedCategory as filter_category to RPC"
  );

  // Verify selectedCategory state exists in search page
  assertMatch(
    searchPageSrc,
    /useState<string\s*\|\s*null>\(null\)/,
    "Search page initializes selectedCategory as null"
  );

  // Verify selectedCategory is in the useEffect dependency array
  assertMatch(
    searchPageSrc,
    /\[debouncedQuery,\s*selectedCategory\]/,
    "Search page re-searches when selectedCategory changes"
  );

  // Verify search-bar.tsx also re-searches on category change
  assertMatch(
    searchBarSrc,
    /\[debouncedQuery,\s*selectedCategory\]/,
    "SearchBar re-searches when selectedCategory changes"
  );

  // Verify searchItems server function also accepts category parameter
  assertMatch(
    searchQueriesSrc,
    /filter_category:\s*options\?\.category/,
    "searchItems RPC passes options.category as filter_category"
  );

  // Verify SearchResults passes selectedCategory and onCategorySelect down
  assertMatch(
    searchPageSrc,
    /selectedCategory=\{selectedCategory\}/,
    "Search page passes selectedCategory to SearchResults"
  );
  assertMatch(
    searchPageSrc,
    /onCategorySelect=\{handleCategorySelect\}/,
    "Search page passes onCategorySelect handler to SearchResults"
  );
}

// ═════════════════════════════════════════════════════
// 7. No fake data rendering
// ═════════════════════════════════════════════════════
console.log("\n--- No fake data rendering ---");

{
  // Verify search-results.tsx does NOT re-use item results as people results.
  // The People tab should iterate over profileResults, NOT results.

  // Extract the people tab rendering section
  const peopleTabMatch = searchResultsSrc.match(
    /if\s*\(\s*activeTab\s*===\s*"people"\s*\)[\s\S]*?(?=if\s*\(\s*activeTab\s*===|return\s+null)/
  );

  if (peopleTabMatch) {
    const peopleSection = peopleTabMatch[0];

    // People tab should use profileResults, NOT results
    assertIncludes(
      peopleSection,
      "profileResults",
      "People tab section references profileResults"
    );

    // People tab should NOT map over `results` (which are item search results)
    assert(
      !peopleSection.includes("results.map"),
      "People tab does NOT iterate over item results"
    );

    // People tab should NOT contain /item/ links
    assert(
      !peopleSection.includes("/item/"),
      "People tab section does NOT contain /item/ links"
    );
  } else {
    // Fallback: check general patterns
    assert(false, "Could not extract People tab section — check regex");
  }

  // Verify the data flow: search page calls search_profiles RPC separately from search_items_hybrid
  assertMatch(
    searchPageSrc,
    /search_profiles/,
    "Search page calls search_profiles RPC for people results"
  );
  assertMatch(
    searchPageSrc,
    /search_items_hybrid/,
    "Search page calls search_items_hybrid RPC for item results"
  );

  // Verify these are separate calls (both in a Promise.all)
  assertMatch(
    searchPageSrc,
    /Promise\.all\(\[[\s\S]*?search_items_hybrid[\s\S]*?search_profiles[\s\S]*?\]\)/,
    "Search page runs item and profile searches in parallel via Promise.all"
  );

  // Verify profileResults state is separate from results state
  assertMatch(
    searchPageSrc,
    /setProfileResults/,
    "Search page has separate setProfileResults state setter"
  );
  assertMatch(
    searchPageSrc,
    /setResults/,
    "Search page has separate setResults state setter for items"
  );

  // Verify PeopleResultRow uses ProfileSearchResult (not SearchResult)
  assertIncludes(
    searchResultsSrc,
    "ProfileSearchResult",
    "search-results.tsx imports ProfileSearchResult type"
  );

  // Verify ItemResultRow uses SearchResult (not ProfileSearchResult)
  assertIncludes(
    searchResultsSrc,
    "SearchResult",
    "search-results.tsx imports SearchResult type for items"
  );

  // Verify PeopleResultRow prop type is ProfileSearchResult
  assertMatch(
    searchResultsSrc,
    /profile:\s*ProfileSearchResult/,
    "PeopleResultRow accepts ProfileSearchResult (not SearchResult)"
  );

  // Verify ItemResultRow prop type is SearchResult
  assertMatch(
    searchResultsSrc,
    /result:\s*SearchResult/,
    "ItemResultRow accepts SearchResult (not ProfileSearchResult)"
  );
}

// ═════════════════════════════════════════════════════
// 8. Additional structural checks
// ═════════════════════════════════════════════════════
console.log("\n--- Additional structural checks ---");

{
  // Verify search-results.tsx is a client component
  assert(
    searchResultsSrc.includes('"use client"') || searchResultsSrc.includes("'use client'"),
    "SearchResults is a client component"
  );

  // Verify search-results.tsx exports SearchResults
  assertMatch(
    searchResultsSrc,
    /export\s+function\s+SearchResults/,
    "SearchResults is exported as a named function"
  );

  // Verify search page uses Tabs with correct tab values
  const tabValues = ["items", "people", "categories"];
  for (const value of tabValues) {
    assertMatch(
      searchPageSrc,
      new RegExp(`TabsTrigger\\s+value="${value}"`),
      `Search page has '${value}' tab trigger`
    );
    assertMatch(
      searchPageSrc,
      new RegExp(`TabsContent\\s+value="${value}"`),
      `Search page has '${value}' tab content`
    );
  }

  // Verify search page passes activeTab to SearchResults
  assertMatch(
    searchPageSrc,
    /activeTab="items"/,
    "Items tab content passes activeTab='items' to SearchResults"
  );
  assertMatch(
    searchPageSrc,
    /activeTab="people"/,
    "People tab content passes activeTab='people' to SearchResults"
  );
  assertMatch(
    searchPageSrc,
    /activeTab="categories"/,
    "Categories tab content passes activeTab='categories' to SearchResults"
  );

  // Verify the SearchResults component handles all three tabs
  assertMatch(searchResultsSrc, /activeTab\s*===\s*"items"/, "SearchResults handles items tab");
  assertMatch(searchResultsSrc, /activeTab\s*===\s*"people"/, "SearchResults handles people tab");
  assertMatch(searchResultsSrc, /activeTab\s*===\s*"categories"/, "SearchResults handles categories tab");

  // Verify category filter indicator shows selected category
  assertMatch(
    searchResultsSrc,
    /selectedCategory\.replace\("-",\s*" "\)/,
    "Categories tab displays selected category with dash-to-space formatting"
  );

  // Verify clear category filter button exists
  assertMatch(
    searchResultsSrc,
    /onCategorySelect\(null\)/,
    "Categories tab has a button to clear the category filter"
  );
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
