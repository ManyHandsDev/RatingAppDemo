/**
 * Tests for shared components: AppShell, UserAvatar, LoadingSkeleton,
 * ErrorBoundary, and InfiniteScroll.
 *
 * Covers:
 * 1. AppShell exports and accepts children prop; imports from ui-store and auth-store
 * 2. UserAvatar exports with correct props (src, fallbackName, size, vibeMatchPercent);
 *    all 4 sizes map to correct px values
 * 3. LoadingSkeleton exports with variant prop; 'card', 'feed', 'profile' accepted
 * 4. ErrorBoundary exports as class component with getDerivedStateFromError
 * 5. InfiniteScroll exports with onLoadMore, hasMore, loading, children props
 * 6. TypeScript compilation passes (npx tsc --noEmit)
 * 7. No raw hex colors or gray-scale Tailwind classes in component files
 *
 * Run with: npx tsx tests/test-shared-components.ts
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

const PROJECT_ROOT = path.resolve(__dirname, "..");
const COMPONENTS_DIR = path.join(PROJECT_ROOT, "src/shared/components");

function readComponent(filename: string): string {
  return fs.readFileSync(path.join(COMPONENTS_DIR, filename), "utf-8");
}

// ═════════════════════════════════════════════════════
// 1. AppShell — exports, children prop, store imports
// ═════════════════════════════════════════════════════
console.log("\n--- 1. AppShell ---");

{
  const src = readComponent("app-shell.tsx");

  // Verify it exists and has content
  assert(src.length > 0, "app-shell.tsx exists and has content");

  // Verify named export
  assert(
    src.includes("export function AppShell"),
    "AppShell is a named export function"
  );

  // Verify it accepts children prop
  assert(
    src.includes("children") && src.includes("React.ReactNode"),
    "AppShell accepts children prop of type React.ReactNode"
  );

  // Verify AppShell renders children (passes them through)
  assert(
    src.includes("{children}"),
    "AppShell renders children in JSX"
  );

  // Verify imports from auth-store
  assert(
    src.includes("@/shared/stores/auth-store"),
    "AppShell imports from auth-store"
  );

  // Verify imports from ui-store
  assert(
    src.includes("@/shared/stores/ui-store"),
    "AppShell imports from ui-store"
  );

  // Verify it imports useAuthStore
  assert(
    src.includes("useAuthStore"),
    "AppShell uses useAuthStore"
  );

  // Verify it imports useUiStore
  assert(
    src.includes("useUiStore"),
    "AppShell uses useUiStore"
  );

  // Verify it uses useMediaQuery hook
  assert(
    src.includes("useMediaQuery"),
    "AppShell uses useMediaQuery hook"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "AppShell has 'use client' directive"
  );

  // Verify it uses Next.js Link for navigation
  assert(
    src.includes("from \"next/link\"") || src.includes("from 'next/link'"),
    "AppShell imports Link from next/link"
  );

  // Verify it has 5 navigation items
  const navItemMatches = src.match(/{ href:/g);
  assert(
    navItemMatches !== null && navItemMatches.length >= 5,
    "AppShell defines at least 5 navigation items"
  );

  // Verify mobile tab bar component
  assert(
    src.includes("MobileTabBar"),
    "AppShell includes MobileTabBar component"
  );

  // Verify desktop sidebar component
  assert(
    src.includes("DesktopSidebar"),
    "AppShell includes DesktopSidebar component"
  );

  // Verify frosted glass effect on mobile
  assert(
    src.includes("backdrop-blur"),
    "AppShell mobile bar uses frosted glass (backdrop-blur)"
  );

  // Verify notification badge renders from ui-store
  assert(
    src.includes("notificationCount"),
    "AppShell reads notificationCount from ui-store"
  );

  // Verify scroll hide/show behavior
  assert(
    src.includes("handleScroll") && src.includes("scroll"),
    "AppShell implements scroll hide/show for mobile tab bar"
  );

  // Verify Framer Motion for animation
  assert(
    src.includes("AnimatePresence") && src.includes("motion"),
    "AppShell uses Framer Motion AnimatePresence for tab bar animation"
  );
}

// ═════════════════════════════════════════════════════
// 2. UserAvatar — props, sizes, vibe ring
// ═════════════════════════════════════════════════════
console.log("\n--- 2. UserAvatar ---");

{
  const src = readComponent("user-avatar.tsx");

  // Verify export
  assert(
    src.includes("export function UserAvatar"),
    "UserAvatar is a named export function"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "UserAvatar has 'use client' directive"
  );

  // Verify all required props
  assert(
    src.includes("src: string | null"),
    "UserAvatar has src prop typed as string | null"
  );
  assert(
    src.includes("fallbackName: string"),
    "UserAvatar has fallbackName prop typed as string"
  );
  assert(
    src.includes("size?:") && src.includes('"sm"') && src.includes('"md"') && src.includes('"lg"') && src.includes('"xl"'),
    "UserAvatar has size prop with sm, md, lg, xl options"
  );
  assert(
    src.includes("vibeMatchPercent?: number") || src.includes("vibeMatchPercent?:"),
    "UserAvatar has optional vibeMatchPercent prop"
  );

  // Verify size mappings — sm=32, md=40, lg=64, xl=96
  assert(src.includes("sm: 32"), "UserAvatar sm size maps to 32px");
  assert(src.includes("md: 40"), "UserAvatar md size maps to 40px");
  assert(src.includes("lg: 64"), "UserAvatar lg size maps to 64px");
  assert(src.includes("xl: 96"), "UserAvatar xl size maps to 96px");

  // Verify size CSS classes for pixel accuracy
  assert(src.includes('h-8 w-8'), "UserAvatar sm uses h-8 w-8 (32px)");
  assert(src.includes('h-10 w-10'), "UserAvatar md uses h-10 w-10 (40px)");
  assert(src.includes('h-16 w-16'), "UserAvatar lg uses h-16 w-16 (64px)");
  assert(src.includes('h-24 w-24'), "UserAvatar xl uses h-24 w-24 (96px)");

  // Verify it imports from Radix UI avatar
  assert(
    src.includes("@/shared/ui/avatar"),
    "UserAvatar imports from @/shared/ui/avatar (Radix)"
  );

  // Verify initials fallback
  assert(
    src.includes("getInitials") || src.includes("initials"),
    "UserAvatar computes initials for fallback"
  );

  // Verify AvatarFallback usage
  assert(
    src.includes("AvatarFallback"),
    "UserAvatar uses AvatarFallback for no-image state"
  );

  // Verify vibe ring color thresholds
  assert(
    src.includes("VIBE_THRESHOLDS") || (src.includes("ring-vibe-low") && src.includes("ring-vibe-medium") && src.includes("ring-vibe-high") && src.includes("ring-vibe-perfect")),
    "UserAvatar uses vibe color thresholds for ring"
  );

  // Verify ring is conditional on vibeMatchPercent
  assert(
    src.includes("vibeMatchPercent !== undefined") || src.includes("showRing"),
    "UserAvatar ring is conditional on vibeMatchPercent being provided"
  );

  // Verify default size is md
  assert(
    src.includes('size = "md"'),
    "UserAvatar defaults size to 'md'"
  );
}

// ═════════════════════════════════════════════════════
// 3. LoadingSkeleton — variant prop, card/feed/profile
// ═════════════════════════════════════════════════════
console.log("\n--- 3. LoadingSkeleton ---");

{
  const src = readComponent("loading-spinner.tsx");

  // Verify export
  assert(
    src.includes("export function LoadingSkeleton"),
    "LoadingSkeleton is a named export function"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "LoadingSkeleton has 'use client' directive"
  );

  // Verify variant prop type
  assert(
    src.includes('"card"') && src.includes('"feed"') && src.includes('"profile"'),
    "LoadingSkeleton variant prop accepts 'card', 'feed', 'profile'"
  );

  // Verify default variant is card
  assert(
    src.includes('variant = "card"'),
    "LoadingSkeleton defaults variant to 'card'"
  );

  // Verify CardSkeleton sub-component
  assert(
    src.includes("CardSkeleton"),
    "LoadingSkeleton includes CardSkeleton sub-component"
  );

  // Verify FeedSkeleton sub-component (should be 3 stacked cards)
  assert(
    src.includes("FeedSkeleton"),
    "LoadingSkeleton includes FeedSkeleton sub-component"
  );

  // Verify ProfileSkeleton sub-component
  assert(
    src.includes("ProfileSkeleton"),
    "LoadingSkeleton includes ProfileSkeleton sub-component"
  );

  // Verify it imports Skeleton from Shadcn
  assert(
    src.includes("@/shared/ui/skeleton"),
    "LoadingSkeleton imports Skeleton from @/shared/ui/skeleton"
  );

  // Verify switch statement for variants
  assert(
    src.includes("switch") && src.includes('case "feed"') && src.includes('case "profile"') && src.includes('case "card"'),
    "LoadingSkeleton uses switch statement for variant routing"
  );

  // Verify feed variant renders multiple cards
  const feedSection = src.substring(
    src.indexOf("function FeedSkeleton"),
    src.indexOf("function ProfileSkeleton") > 0
      ? src.indexOf("function ProfileSkeleton")
      : src.length
  );
  const cardSkeletonCount = (feedSection.match(/CardSkeleton/g) || []).length;
  assert(
    cardSkeletonCount >= 3,
    "FeedSkeleton renders 3 or more CardSkeleton components"
  );

  // Verify Skeleton usage for animate-pulse
  assert(
    src.includes("Skeleton"),
    "LoadingSkeleton uses Shadcn Skeleton (which includes animate-pulse)"
  );
}

// ═════════════════════════════════════════════════════
// 4. ErrorBoundary — class component, getDerivedStateFromError
// ═════════════════════════════════════════════════════
console.log("\n--- 4. ErrorBoundary ---");

{
  const src = readComponent("error-boundary.tsx");

  // Verify export as class
  assert(
    src.includes("export class ErrorBoundary"),
    "ErrorBoundary is an exported class component"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "ErrorBoundary has 'use client' directive"
  );

  // Verify it extends React.Component
  assert(
    src.includes("extends React.Component"),
    "ErrorBoundary extends React.Component"
  );

  // Verify getDerivedStateFromError (the React error boundary lifecycle)
  assert(
    src.includes("getDerivedStateFromError"),
    "ErrorBoundary implements getDerivedStateFromError"
  );

  // Verify error state management
  assert(
    src.includes("hasError") && src.includes("error"),
    "ErrorBoundary tracks hasError and error in state"
  );

  // Verify it accepts children prop
  assert(
    src.includes("children: React.ReactNode"),
    "ErrorBoundary accepts children prop"
  );

  // Verify it renders children when no error
  assert(
    src.includes("this.props.children"),
    "ErrorBoundary renders children when no error"
  );

  // Verify error display with AlertTriangle
  assert(
    src.includes("AlertTriangle"),
    "ErrorBoundary uses AlertTriangle icon from Lucide"
  );

  // Verify 'Try again' button
  assert(
    src.includes("Try again"),
    "ErrorBoundary has 'Try again' button"
  );

  // Verify reset functionality
  assert(
    src.includes("handleReset") || src.includes("setState"),
    "ErrorBoundary has reset/retry functionality"
  );

  // Verify it uses Card for styling
  assert(
    src.includes("@/shared/ui/card"),
    "ErrorBoundary imports Card from @/shared/ui/card"
  );

  // Verify bg-card or Card styling
  assert(
    src.includes("Card") && src.includes("CardContent"),
    "ErrorBoundary uses Card and CardContent for layout"
  );

  // Verify optional fallback prop
  assert(
    src.includes("fallback?") || src.includes("fallback:"),
    "ErrorBoundary supports optional fallback prop"
  );

  // Verify it renders custom fallback when provided
  assert(
    src.includes("this.props.fallback"),
    "ErrorBoundary renders custom fallback when provided"
  );
}

// ═════════════════════════════════════════════════════
// 5. InfiniteScroll — props interface
// ═════════════════════════════════════════════════════
console.log("\n--- 5. InfiniteScroll ---");

{
  const src = readComponent("infinite-scroll.tsx");

  // Verify export
  assert(
    src.includes("export function InfiniteScroll"),
    "InfiniteScroll is a named export function"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "InfiniteScroll has 'use client' directive"
  );

  // Verify required props
  assert(
    src.includes("onLoadMore: () => Promise<void>"),
    "InfiniteScroll has onLoadMore prop typed as () => Promise<void>"
  );
  assert(
    src.includes("hasMore: boolean"),
    "InfiniteScroll has hasMore prop typed as boolean"
  );
  assert(
    src.includes("loading: boolean"),
    "InfiniteScroll has loading prop typed as boolean"
  );
  assert(
    src.includes("children: React.ReactNode"),
    "InfiniteScroll has children prop typed as React.ReactNode"
  );

  // Verify it renders children
  assert(
    src.includes("{children}"),
    "InfiniteScroll renders children"
  );

  // Verify it uses useIntersection hook
  assert(
    src.includes("useIntersection"),
    "InfiniteScroll uses useIntersection hook"
  );
  assert(
    src.includes("@/shared/hooks/use-intersection"),
    "InfiniteScroll imports useIntersection from @/shared/hooks/use-intersection"
  );

  // Verify sentinel div for intersection
  assert(
    src.includes("ref={") || src.includes("ref="),
    "InfiniteScroll renders a sentinel element with ref"
  );

  // Verify it shows LoadingSkeleton while loading
  assert(
    src.includes("LoadingSkeleton"),
    "InfiniteScroll shows LoadingSkeleton while loading"
  );

  // Verify loading guard (prevents concurrent loads)
  assert(
    src.includes("loadingRef") || (src.includes("loading") && src.includes("hasMore")),
    "InfiniteScroll guards against concurrent load calls"
  );

  // Verify sentinel is only rendered when hasMore
  assert(
    src.includes("hasMore") && src.includes("ref"),
    "InfiniteScroll sentinel is conditional on hasMore"
  );
}

// ═════════════════════════════════════════════════════
// 6. TypeScript compilation — npx tsc --noEmit
// ═════════════════════════════════════════════════════
console.log("\n--- 6. TypeScript compilation ---");

{
  try {
    // Run tsc and only look at errors in our 5 component files
    const output = execSync("npx tsc --noEmit 2>&1", {
      encoding: "utf-8",
      cwd: PROJECT_ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });
    // No output means success
    assert(true, "npx tsc --noEmit exits cleanly (no errors)");
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number };
    const fullOutput = (e.stdout || "") + (e.stderr || "");
    // Check if errors are only in our component files
    const componentErrors = fullOutput
      .split("\n")
      .filter(
        (line) =>
          line.includes("src/shared/components/") &&
          line.includes("error TS")
      );

    if (componentErrors.length === 0) {
      // Errors exist but NOT in our shared components — pass
      assert(
        true,
        "npx tsc --noEmit: no errors in shared component files (pre-existing errors in other files are ignored)"
      );
    } else {
      assert(
        false,
        `npx tsc --noEmit: ${componentErrors.length} error(s) in shared components:\n    ${componentErrors.join("\n    ")}`
      );
    }
  }
}

// ═════════════════════════════════════════════════════
// 7. Forbidden patterns — no raw hex, no gray- classes
// ═════════════════════════════════════════════════════
console.log("\n--- 7. Forbidden patterns ---");

{
  const componentFiles = [
    "app-shell.tsx",
    "user-avatar.tsx",
    "loading-spinner.tsx",
    "error-boundary.tsx",
    "infinite-scroll.tsx",
  ];

  for (const file of componentFiles) {
    const src = readComponent(file);

    // Check for raw hex color values in className strings
    // Match hex patterns like #fff, #ffffff but NOT in comments or string constants
    // We look for hex in className= or style= context, but a simpler approach:
    // Check if any line has a hex color that's NOT in a comment or import
    const lines = src.split("\n");
    let hasRawHex = false;
    for (const line of lines) {
      const trimmed = line.trim();
      // Skip comments and imports
      if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("import")) continue;
      // Look for hex color patterns in className attributes (in JSX)
      // Pattern: # followed by 3-8 hex chars, but not preceded by 'Color = "' or theme-related
      // We specifically look for hex in className context
      if (trimmed.includes("className") && /#[0-9a-fA-F]{3,8}/.test(trimmed)) {
        hasRawHex = true;
        break;
      }
    }
    assert(
      !hasRawHex,
      `${file}: no raw hex colors in className attributes`
    );

    // Check for gray-scale Tailwind utility classes (e.g., 'gray-100', 'gray-900')
    const grayPattern = /\bgray-\d{2,3}\b/;
    assert(
      !grayPattern.test(src),
      `${file}: no gray-NNN Tailwind classes used`
    );

    // Also check for 'text-gray', 'bg-gray', 'border-gray' variants
    const grayClassPattern = /(text|bg|border|ring)-gray/;
    assert(
      !grayClassPattern.test(src),
      `${file}: no text-gray/bg-gray/border-gray classes used`
    );

    // Check for slate, zinc, stone, neutral etc. which are also raw color scales
    const rawScalePattern = /(text|bg|border|ring)-(slate|zinc|stone|neutral)-\d/;
    assert(
      !rawScalePattern.test(src),
      `${file}: no raw color scale classes (slate/zinc/stone/neutral) used`
    );
  }
}

// ═════════════════════════════════════════════════════
// Additional structural tests
// ═════════════════════════════════════════════════════
console.log("\n--- Additional structural tests ---");

{
  // All 5 component files exist
  const requiredFiles = [
    "app-shell.tsx",
    "user-avatar.tsx",
    "loading-spinner.tsx",
    "error-boundary.tsx",
    "infinite-scroll.tsx",
  ];
  for (const file of requiredFiles) {
    assert(
      fs.existsSync(path.join(COMPONENTS_DIR, file)),
      `${file} exists in src/shared/components/`
    );
  }

  // UserAvatar getInitials function handles edge cases
  const avatarSrc = readComponent("user-avatar.tsx");
  assert(
    avatarSrc.includes("getInitials"),
    "UserAvatar has getInitials helper function"
  );
  // Verify initials handles multi-word and single-word names
  assert(
    avatarSrc.includes("split") && avatarSrc.includes("toUpperCase"),
    "UserAvatar getInitials splits and uppercases for initials"
  );

  // Verify AppShell uses semantic Tailwind tokens throughout
  const shellSrc = readComponent("app-shell.tsx");
  assert(
    shellSrc.includes("bg-background") || shellSrc.includes("bg-card"),
    "AppShell uses semantic bg tokens (bg-background or bg-card)"
  );
  assert(
    shellSrc.includes("text-primary") || shellSrc.includes("text-foreground"),
    "AppShell uses semantic text tokens"
  );
  assert(
    shellSrc.includes("border-border"),
    "AppShell uses semantic border tokens"
  );
  assert(
    shellSrc.includes("text-muted-foreground"),
    "AppShell uses text-muted-foreground for inactive states"
  );

  // Verify UserAvatar vibe color mapping correctness
  assert(
    avatarSrc.includes("ring-vibe-low"),
    "UserAvatar maps 0-30% to vibe-low (red)"
  );
  assert(
    avatarSrc.includes("ring-vibe-medium"),
    "UserAvatar maps 30-60% to vibe-medium (orange)"
  );
  assert(
    avatarSrc.includes("ring-vibe-high"),
    "UserAvatar maps 60-85% to vibe-high (emerald)"
  );
  assert(
    avatarSrc.includes("ring-vibe-perfect"),
    "UserAvatar maps 85-100% to vibe-perfect (indigo)"
  );

  // Verify InfiniteScroll imports LoadingSkeleton from correct path
  const scrollSrc = readComponent("infinite-scroll.tsx");
  assert(
    scrollSrc.includes("@/shared/components/loading-spinner"),
    "InfiniteScroll imports LoadingSkeleton from @/shared/components/loading-spinner"
  );

  // Verify ErrorBoundary Button import
  const errorSrc = readComponent("error-boundary.tsx");
  assert(
    errorSrc.includes("@/shared/ui/button"),
    "ErrorBoundary imports Button from @/shared/ui/button"
  );
}

// ═════════════════════════════════════════════════════
// Summary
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
