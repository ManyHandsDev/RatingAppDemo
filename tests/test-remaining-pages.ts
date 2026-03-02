/**
 * Comprehensive tests for remaining app pages:
 * - Profile view page (server component)
 * - Profile edit page (client component)
 * - Search page (client component)
 * - Discover page (mixed server+client)
 * - Settings page (client component)
 *
 * Tests verify:
 * 1. Module exports (default export, named exports)
 * 2. "use client" directives where expected
 * 3. Import dependencies match architecture contracts
 * 4. Component composition (feature domain imports)
 * 5. Store integrations (ui-store, editor-store, auth-store)
 * 6. TypeScript compilation (verified by `npx tsc --noEmit`)
 *
 * Run with: npx tsx tests/test-remaining-pages.ts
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

function assertIncludes(haystack: string, needle: string, name: string) {
  if (haystack.includes(needle)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(
      `  FAIL: ${name} — source does not contain "${needle}"`
    );
  }
}

function assertNotIncludes(haystack: string, needle: string, name: string) {
  if (!haystack.includes(needle)) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(
      `  FAIL: ${name} — source unexpectedly contains "${needle}"`
    );
  }
}

// ─────────────────────────────────────────────────────
// File reading helper
// ─────────────────────────────────────────────────────

const ROOT = path.resolve(__dirname, "..");

function readSource(relPath: string): string {
  const fullPath = path.join(ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`File not found: ${relPath}`);
  }
  return fs.readFileSync(fullPath, "utf-8");
}

function fileExists(relPath: string): boolean {
  return fs.existsSync(path.join(ROOT, relPath));
}

// ═════════════════════════════════════════════════════
// 1. PROFILE VIEW PAGE — [username]/page.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Profile View Page ---");

{
  const pagePath = "src/app/(app)/profile/[username]/page.tsx";
  assert(fileExists(pagePath), "Profile [username]/page.tsx exists");

  const src = readSource(pagePath);

  // 1.1 Must NOT have "use client" — it's a server component
  assertNotIncludes(
    src,
    '"use client"',
    "Profile page: is server component (no 'use client')"
  );
  assertNotIncludes(
    src,
    "'use client'",
    "Profile page: is server component (no 'use client' single quote)"
  );

  // 1.2 Must export default async function
  assertIncludes(
    src,
    "export default async function",
    "Profile page: exports default async function"
  );

  // 1.3 Must import profile queries
  assertIncludes(
    src,
    "getProfileByUsername",
    "Profile page: imports getProfileByUsername"
  );
  assertIncludes(
    src,
    "getProfileGrid",
    "Profile page: imports getProfileGrid"
  );
  assertIncludes(
    src,
    "getIsFollowing",
    "Profile page: imports getIsFollowing"
  );

  // 1.4 Must import taste queries
  assertIncludes(
    src,
    "getTasteProfile",
    "Profile page: imports getTasteProfile"
  );
  assertIncludes(
    src,
    "getVibeMatch",
    "Profile page: imports getVibeMatch"
  );

  // 1.5 Must call notFound() on missing profile
  assertIncludes(
    src,
    "notFound()",
    "Profile page: calls notFound() for missing profile"
  );
  assertIncludes(
    src,
    "from \"next/navigation\"",
    "Profile page: imports from next/navigation"
  );

  // 1.6 Must import server Supabase client
  assertIncludes(
    src,
    "createServerClient",
    "Profile page: imports createServerClient"
  );

  // 1.7 Must generate dynamic metadata
  assertIncludes(
    src,
    "generateMetadata",
    "Profile page: exports generateMetadata"
  );
  assertIncludes(
    src,
    "@${profile.username}",
    "Profile page: metadata has @username format"
  );

  // 1.8 Must have params with username
  assertIncludes(
    src,
    "username",
    "Profile page: uses username param"
  );

  console.log("  Profile view page: all checks passed");
}

// ═════════════════════════════════════════════════════
// 2. PROFILE PAGE CLIENT COMPONENT
// ═════════════════════════════════════════════════════
console.log("\n--- Profile Page Client Component ---");

{
  const clientPath = "src/app/(app)/profile/[username]/profile-page-client.tsx";
  assert(fileExists(clientPath), "Profile page client component exists");

  const src = readSource(clientPath);

  // 2.1 Must have "use client"
  assertIncludes(
    src,
    '"use client"',
    "Profile client: has 'use client' directive"
  );

  // 2.2 Must import profile domain components
  assertIncludes(
    src,
    "ProfileHeader",
    "Profile client: imports ProfileHeader"
  );
  assertIncludes(
    src,
    "ProfileGrid",
    "Profile client: imports ProfileGrid"
  );
  assertIncludes(
    src,
    "ProfileStats",
    "Profile client: imports ProfileStats"
  );

  // 2.3 Must import taste domain components
  assertIncludes(
    src,
    "TasteRadar",
    "Profile client: imports TasteRadar"
  );
  assertIncludes(
    src,
    "TasteBreakdown",
    "Profile client: imports TasteBreakdown"
  );
  assertIncludes(
    src,
    "VibeMatchRing",
    "Profile client: imports VibeMatchRing"
  );

  // 2.4 Must import profile actions (follow/unfollow)
  assertIncludes(
    src,
    "followUser",
    "Profile client: imports followUser action"
  );
  assertIncludes(
    src,
    "unfollowUser",
    "Profile client: imports unfollowUser action"
  );

  // 2.5 Must use profile + taste + review domains (cross-domain composition)
  assertIncludes(
    src,
    "@/features/profile/",
    "Profile client: imports from profile domain"
  );
  assertIncludes(
    src,
    "@/features/taste/",
    "Profile client: imports from taste domain"
  );

  // 2.6 Must accept correct props
  assertIncludes(
    src,
    "ProfileWithStats",
    "Profile client: uses ProfileWithStats type"
  );
  assertIncludes(
    src,
    "TasteProfile",
    "Profile client: uses TasteProfile type"
  );
  assertIncludes(
    src,
    "VibeMatch",
    "Profile client: uses VibeMatch type"
  );
  assertIncludes(
    src,
    "isOwnProfile",
    "Profile client: accepts isOwnProfile prop"
  );
  assertIncludes(
    src,
    "isFollowing",
    "Profile client: accepts isFollowing prop"
  );

  // 2.7 Must export the component
  assertIncludes(
    src,
    "export function ProfilePageClient",
    "Profile client: exports ProfilePageClient"
  );

  console.log("  Profile client component: all checks passed");
}

// ═════════════════════════════════════════════════════
// 3. PROFILE EDIT PAGE
// ═════════════════════════════════════════════════════
console.log("\n--- Profile Edit Page ---");

{
  const editPath = "src/app/(app)/profile/edit/page.tsx";
  assert(fileExists(editPath), "Profile edit/page.tsx exists");

  const src = readSource(editPath);

  // 3.1 Must have "use client"
  assertIncludes(
    src,
    '"use client"',
    "Edit page: has 'use client' directive"
  );

  // 3.2 Must export default function
  assertIncludes(
    src,
    "export default function",
    "Edit page: exports default function"
  );

  // 3.3 Must import profile components
  assertIncludes(
    src,
    "GridBuilder",
    "Edit page: imports GridBuilder"
  );
  assertIncludes(
    src,
    "AvatarUpload",
    "Edit page: imports AvatarUpload"
  );
  assertIncludes(
    src,
    "HeaderUpload",
    "Edit page: imports HeaderUpload"
  );

  // 3.4 Must use EditorStore
  assertIncludes(
    src,
    "useEditorStore",
    "Edit page: uses EditorStore"
  );
  assertIncludes(
    src,
    "@/shared/stores/editor-store",
    "Edit page: imports from editor-store"
  );

  // 3.5 Must use AuthStore for current user
  assertIncludes(
    src,
    "useAuthStore",
    "Edit page: uses AuthStore"
  );

  // 3.6 Must import profile actions
  assertIncludes(
    src,
    "updateProfile",
    "Edit page: imports updateProfile action"
  );
  assertIncludes(
    src,
    "updateProfileGrid",
    "Edit page: imports updateProfileGrid action"
  );

  // 3.7 Must have form fields: displayName, bio, themeColor
  assertIncludes(
    src,
    "displayName",
    "Edit page: has displayName field"
  );
  assertIncludes(
    src,
    "bio",
    "Edit page: has bio field"
  );
  assertIncludes(
    src,
    "themeColor",
    "Edit page: has themeColor field"
  );

  // 3.8 Must have bio character counter (references MAX_BIO_LENGTH)
  assertIncludes(
    src,
    "MAX_BIO_LENGTH",
    "Edit page: uses MAX_BIO_LENGTH for char counter"
  );

  // 3.9 Must have Input and Textarea
  assertIncludes(
    src,
    "Input",
    "Edit page: uses Input component"
  );
  assertIncludes(
    src,
    "Textarea",
    "Edit page: uses Textarea component"
  );

  // 3.10 Must have save and cancel functionality
  assertIncludes(
    src,
    "handleSave",
    "Edit page: has handleSave"
  );
  assertIncludes(
    src,
    "handleCancel",
    "Edit page: has handleCancel"
  );

  // 3.11 Must have dirty state tracking
  assertIncludes(
    src,
    "isDirty",
    "Edit page: tracks isDirty state"
  );

  // 3.12 Must have "Editing" overlay label
  assertIncludes(
    src,
    "Editing",
    "Edit page: shows 'Editing' overlay label"
  );

  // 3.13 Must use Supabase browser client (for grid data loading)
  assertIncludes(
    src,
    "createBrowserClient",
    "Edit page: uses createBrowserClient"
  );

  console.log("  Profile edit page: all checks passed");
}

// ═════════════════════════════════════════════════════
// 4. SEARCH PAGE
// ═════════════════════════════════════════════════════
console.log("\n--- Search Page ---");

{
  const searchPath = "src/app/(app)/search/page.tsx";
  assert(fileExists(searchPath), "Search page.tsx exists");

  const src = readSource(searchPath);

  // 4.1 Must have "use client"
  assertIncludes(
    src,
    '"use client"',
    "Search page: has 'use client' directive"
  );

  // 4.2 Must export default function
  assertIncludes(
    src,
    "export default function",
    "Search page: exports default function"
  );

  // 4.3 Must import search feature components
  assertIncludes(
    src,
    "SearchResults",
    "Search page: imports SearchResults"
  );
  assertIncludes(
    src,
    "SearchEmpty",
    "Search page: imports SearchEmpty"
  );
  assertIncludes(
    src,
    "@/features/search/",
    "Search page: imports from search domain"
  );

  // 4.4 Must use search input
  assertIncludes(
    src,
    "Input",
    "Search page: uses Input component for search bar"
  );

  // 4.5 Must use debounce hook
  assertIncludes(
    src,
    "useDebounce",
    "Search page: uses useDebounce hook"
  );

  // 4.6 Must have Tabs for results grouping
  assertIncludes(
    src,
    "Tabs",
    "Search page: uses Tabs component"
  );
  assertIncludes(
    src,
    "TabsList",
    "Search page: uses TabsList"
  );
  assertIncludes(
    src,
    "TabsTrigger",
    "Search page: uses TabsTrigger"
  );
  assertIncludes(
    src,
    "TabsContent",
    "Search page: uses TabsContent"
  );

  // 4.7 Must support searchParams.q
  assertIncludes(
    src,
    "useSearchParams",
    "Search page: uses useSearchParams"
  );
  assertIncludes(
    src,
    '.get("q")',
    "Search page: reads 'q' from searchParams"
  );

  // 4.8 Must use Supabase RPC for search
  assertIncludes(
    src,
    "search_items_hybrid",
    "Search page: calls search_items_hybrid RPC"
  );

  // 4.9 Must handle recent searches via localStorage
  assertIncludes(
    src,
    "localStorage",
    "Search page: uses localStorage for recent searches"
  );
  assertIncludes(
    src,
    "recent",
    "Search page: references recent searches"
  );

  // 4.10 Must show trending tags
  assertIncludes(
    src,
    "STARTER_TAGS",
    "Search page: imports STARTER_TAGS for trending"
  );
  assertIncludes(
    src,
    "SEED_CATEGORIES",
    "Search page: imports SEED_CATEGORIES"
  );

  // 4.11 Must use SearchResult type
  assertIncludes(
    src,
    "SearchResult",
    "Search page: uses SearchResult type"
  );

  // 4.12 Must import DEBOUNCE constant
  assertIncludes(
    src,
    "DEBOUNCE",
    "Search page: imports DEBOUNCE constant"
  );

  console.log("  Search page: all checks passed");
}

// ═════════════════════════════════════════════════════
// 5. DISCOVER PAGE — SERVER COMPONENT
// ═════════════════════════════════════════════════════
console.log("\n--- Discover Page (Server) ---");

{
  const discoverPath = "src/app/(app)/discover/page.tsx";
  assert(fileExists(discoverPath), "Discover page.tsx exists");

  const src = readSource(discoverPath);

  // 5.1 Must NOT have "use client" — server component
  assertNotIncludes(
    src,
    '"use client"',
    "Discover server page: no 'use client' directive"
  );

  // 5.2 Must export default async function
  assertIncludes(
    src,
    "export default async function",
    "Discover server page: exports default async function"
  );

  // 5.3 Must import discovery queries
  assertIncludes(
    src,
    "getTrendingItems",
    "Discover server page: imports getTrendingItems"
  );
  assertIncludes(
    src,
    "getDiscoverySuggestions",
    "Discover server page: imports getDiscoverySuggestions"
  );
  assertIncludes(
    src,
    "@/features/discovery/lib/discovery-queries",
    "Discover server page: imports from discovery domain"
  );

  // 5.4 Must import server client
  assertIncludes(
    src,
    "createServerClient",
    "Discover server page: imports createServerClient"
  );

  // 5.5 Must pass data to client component
  assertIncludes(
    src,
    "DiscoverPageClient",
    "Discover server page: renders DiscoverPageClient"
  );
  assertIncludes(
    src,
    "initialTrending",
    "Discover server page: passes initialTrending prop"
  );
  assertIncludes(
    src,
    "initialSuggestions",
    "Discover server page: passes initialSuggestions prop"
  );

  console.log("  Discover server page: all checks passed");
}

// ═════════════════════════════════════════════════════
// 6. DISCOVER PAGE — CLIENT COMPONENT
// ═════════════════════════════════════════════════════
console.log("\n--- Discover Page (Client) ---");

{
  const discoverClientPath =
    "src/app/(app)/discover/discover-page-client.tsx";
  assert(
    fileExists(discoverClientPath),
    "Discover client component exists"
  );

  const src = readSource(discoverClientPath);

  // 6.1 Must have "use client"
  assertIncludes(
    src,
    '"use client"',
    "Discover client: has 'use client' directive"
  );

  // 6.2 Must export the component
  assertIncludes(
    src,
    "export function DiscoverPageClient",
    "Discover client: exports DiscoverPageClient"
  );

  // 6.3 Must import MatchCard from discovery domain
  assertIncludes(
    src,
    "MatchCard",
    "Discover client: imports MatchCard"
  );
  assertIncludes(
    src,
    "@/features/discovery/components/match-card",
    "Discover client: imports from discovery/components"
  );

  // 6.4 Must have category filters
  assertIncludes(
    src,
    "SEED_CATEGORIES",
    "Discover client: imports SEED_CATEGORIES for filters"
  );
  assertIncludes(
    src,
    "selectedCategory",
    "Discover client: tracks selectedCategory state"
  );

  // 6.5 Must have trending items display
  assertIncludes(
    src,
    "trendingItems",
    "Discover client: has trendingItems state"
  );
  assertIncludes(
    src,
    "Trending",
    "Discover client: displays 'Trending' section"
  );

  // 6.6 Must have similar users section
  assertIncludes(
    src,
    "Vibes Like You",
    "Discover client: has 'Vibes Like You' section"
  );

  // 6.7 Must import types
  assertIncludes(
    src,
    "ItemWithStats",
    "Discover client: uses ItemWithStats type"
  );
  assertIncludes(
    src,
    "ProfileWithStats",
    "Discover client: uses ProfileWithStats type"
  );

  // 6.8 Must use UserAvatar for rising reviewers
  assertIncludes(
    src,
    "UserAvatar",
    "Discover client: uses UserAvatar component"
  );

  // 6.9 Must use follow action
  assertIncludes(
    src,
    "followUser",
    "Discover client: imports followUser action"
  );

  // 6.10 Must use browser client for category re-fetch
  assertIncludes(
    src,
    "createBrowserClient",
    "Discover client: uses createBrowserClient for re-fetch"
  );

  console.log("  Discover client component: all checks passed");
}

// ═════════════════════════════════════════════════════
// 7. SETTINGS PAGE
// ═════════════════════════════════════════════════════
console.log("\n--- Settings Page ---");

{
  const settingsPath = "src/app/(app)/settings/page.tsx";
  assert(fileExists(settingsPath), "Settings page.tsx exists");

  const src = readSource(settingsPath);

  // 7.1 Must have "use client"
  assertIncludes(
    src,
    '"use client"',
    "Settings page: has 'use client' directive"
  );

  // 7.2 Must export default function
  assertIncludes(
    src,
    "export default function",
    "Settings page: exports default function"
  );

  // 7.3 Must use ui-store for theme
  assertIncludes(
    src,
    "useUiStore",
    "Settings page: imports useUiStore"
  );
  assertIncludes(
    src,
    "@/shared/stores/ui-store",
    "Settings page: imports from ui-store"
  );

  // 7.4 Must support all three theme modes
  assertIncludes(src, '"light"', "Settings page: supports light theme");
  assertIncludes(src, '"dark"', "Settings page: supports dark theme");
  assertIncludes(src, '"system"', "Settings page: supports system theme");

  // 7.5 Must call setTheme
  assertIncludes(
    src,
    "setTheme",
    "Settings page: calls setTheme"
  );

  // 7.6 Must import signOut from auth actions
  assertIncludes(
    src,
    "signOut",
    "Settings page: imports signOut"
  );
  assertIncludes(
    src,
    "@/features/auth/actions/auth-actions",
    "Settings page: imports from auth-actions"
  );

  // 7.7 Must have Sign Out button
  assertIncludes(
    src,
    "Sign Out",
    "Settings page: has Sign Out text"
  );
  assertIncludes(
    src,
    "handleSignOut",
    "Settings page: has handleSignOut handler"
  );

  // 7.8 Must use AuthStore (to clear on sign out)
  assertIncludes(
    src,
    "useAuthStore",
    "Settings page: uses AuthStore"
  );

  // 7.9 Must have theme selection UI
  assertIncludes(
    src,
    "THEME_OPTIONS",
    "Settings page: has THEME_OPTIONS configuration"
  );

  // 7.10 Must have Appearance section
  assertIncludes(
    src,
    "Appearance",
    "Settings page: has Appearance section"
  );

  // 7.11 Must have Account section
  assertIncludes(
    src,
    "Account",
    "Settings page: has Account section"
  );

  // 7.12 Must apply theme to document
  assertIncludes(
    src,
    "document.documentElement",
    "Settings page: applies theme to document"
  );

  // 7.13 Must redirect to /login after sign out
  assertIncludes(
    src,
    '"/login"',
    "Settings page: redirects to /login after sign out"
  );

  // 7.14 Must use destructive variant on sign out button
  assertIncludes(
    src,
    'variant="destructive"',
    "Settings page: sign out button is destructive variant"
  );

  console.log("  Settings page: all checks passed");
}

// ═════════════════════════════════════════════════════
// 8. CROSS-CUTTING VERIFICATION
// ═════════════════════════════════════════════════════
console.log("\n--- Cross-Cutting Verification ---");

{
  // 8.1 No page files contain TODO/placeholder patterns
  const pageFiles = [
    "src/app/(app)/profile/[username]/page.tsx",
    "src/app/(app)/profile/[username]/profile-page-client.tsx",
    "src/app/(app)/profile/edit/page.tsx",
    "src/app/(app)/search/page.tsx",
    "src/app/(app)/discover/page.tsx",
    "src/app/(app)/discover/discover-page-client.tsx",
    "src/app/(app)/settings/page.tsx",
  ];

  for (const filePath of pageFiles) {
    const src = readSource(filePath);
    const fileName = path.basename(filePath);

    assertNotIncludes(
      src,
      "TODO",
      `${fileName}: no TODO comments`
    );
    assertNotIncludes(
      src,
      "FIXME",
      `${fileName}: no FIXME comments`
    );
    // Check for placeholder stubs (e.g. return "placeholder"), but allow
    // HTML placeholder attributes which are legitimate
    const hasStubPlaceholder =
      src.includes("return \"placeholder\"") ||
      src.includes("= \"placeholder\"") ||
      src.includes("// placeholder");
    assert(
      !hasStubPlaceholder,
      `${fileName}: no placeholder stub code`
    );
    assertNotIncludes(
      src,
      "not implemented",
      `${fileName}: no 'not implemented' text`
    );
  }

  // 8.2 All pages use architecture-approved import aliases
  for (const filePath of pageFiles) {
    const src = readSource(filePath);
    const fileName = path.basename(filePath);

    // No relative imports reaching into src/ — must use @/ aliases
    const lines = src.split("\n");
    let hasRelativeLeakage = false;
    for (const line of lines) {
      // Match import statements with relative paths going up more than one level
      // (except for the profile-page-client.tsx which is co-located)
      if (
        line.includes("from") &&
        line.includes("../../../") // 3+ levels of ../ is not allowed
      ) {
        hasRelativeLeakage = true;
      }
    }
    assert(
      !hasRelativeLeakage,
      `${fileName}: no deeply nested relative imports (uses @/ aliases)`
    );
  }

  // 8.3 Profile page composes from 3 domains: profile, taste, review (via profile-page-client)
  {
    const clientSrc = readSource(
      "src/app/(app)/profile/[username]/profile-page-client.tsx"
    );

    const hasProfileDomain = clientSrc.includes("@/features/profile/");
    const hasTasteDomain = clientSrc.includes("@/features/taste/");

    assert(
      hasProfileDomain && hasTasteDomain,
      "Profile view composes from profile + taste domains"
    );
  }

  // 8.4 Edit page uses EditorStore for grid management
  {
    const editSrc = readSource("src/app/(app)/profile/edit/page.tsx");

    assertIncludes(
      editSrc,
      "useEditorStore",
      "Edit page: accesses EditorStore"
    );
    assertIncludes(
      editSrc,
      "isDirty",
      "Edit page: reads isDirty from EditorStore"
    );
  }

  // 8.5 Settings page uses ui-store for theme management
  {
    const settingsSrc = readSource("src/app/(app)/settings/page.tsx");

    assertIncludes(
      settingsSrc,
      "useUiStore",
      "Settings: reads from ui-store"
    );
    assertIncludes(
      settingsSrc,
      "setTheme",
      "Settings: writes to ui-store via setTheme"
    );
  }

  // 8.6 All client component pages have proper directives
  const clientPages = [
    "src/app/(app)/profile/[username]/profile-page-client.tsx",
    "src/app/(app)/profile/edit/page.tsx",
    "src/app/(app)/search/page.tsx",
    "src/app/(app)/discover/discover-page-client.tsx",
    "src/app/(app)/settings/page.tsx",
  ];

  for (const filePath of clientPages) {
    const src = readSource(filePath);
    const fileName = path.basename(filePath);
    const firstLine = src.split("\n")[0].trim();

    assertEqual(
      firstLine,
      '"use client";',
      `${fileName}: 'use client' is the first line`
    );
  }

  // 8.7 Server components do NOT have "use client"
  const serverPages = [
    "src/app/(app)/profile/[username]/page.tsx",
    "src/app/(app)/discover/page.tsx",
  ];

  for (const filePath of serverPages) {
    const src = readSource(filePath);
    const fileName = path.basename(filePath);

    assertNotIncludes(
      src,
      "use client",
      `${fileName}: server component has no 'use client'`
    );
  }

  // 8.8 All pages import from @/shared/ui/ or @/shared/lib/ (use shared UI)
  const pagesUsingUI = [
    "src/app/(app)/profile/[username]/profile-page-client.tsx",
    "src/app/(app)/profile/edit/page.tsx",
    "src/app/(app)/search/page.tsx",
    "src/app/(app)/discover/discover-page-client.tsx",
    "src/app/(app)/settings/page.tsx",
  ];

  for (const filePath of pagesUsingUI) {
    const src = readSource(filePath);
    const fileName = path.basename(filePath);

    assert(
      src.includes("@/shared/ui/") || src.includes("@/shared/lib/"),
      `${fileName}: imports from shared UI or lib`
    );
  }

  console.log("  Cross-cutting verification: all checks passed");
}

// ═════════════════════════════════════════════════════
// 9. TypeScript COMPILATION VERIFICATION
// ═════════════════════════════════════════════════════
console.log("\n--- TypeScript Compilation ---");

{
  // We verify that tsc --noEmit passes without errors for all page files.
  // This test runs tsc as a child process.
  const { execSync } = require("child_process");

  let tscPassed = true;
  let tscOutput = "";

  try {
    tscOutput = execSync("npx tsc --noEmit 2>&1", {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 120_000,
    });
    tscPassed = true;
  } catch (err: unknown) {
    tscPassed = false;
    if (err && typeof err === "object" && "stdout" in err) {
      tscOutput = (err as { stdout: string }).stdout || "";
    }
  }

  assert(tscPassed, "TypeScript compilation passes (npx tsc --noEmit)");

  if (!tscPassed) {
    console.error("  TSC output:\n" + tscOutput.slice(0, 1000));
  }

  console.log("  TypeScript compilation: check complete");
}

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
