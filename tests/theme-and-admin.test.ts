/**
 * Tests for themeColor safety and admin client extraction.
 *
 * Covers:
 * 1. DEFAULT_THEME_COLOR matches /^#[0-9A-Fa-f]{6}$/
 * 2. No Tailwind class interpolation with themeColor in any .tsx file
 * 3. Admin client module exists and exports createAdminClient
 * 4. Admin client uses env vars from @/shared/config/env
 * 5. auth-actions.ts imports admin client and does NOT inline createClient with service role key
 *
 * Run with: npx tsx tests/theme-and-admin.test.ts
 */

import { readFileSync, existsSync, readdirSync, statSync } from "fs";
import { resolve, dirname, join, extname } from "path";
import { fileURLToPath } from "url";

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

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");

function readSource(relativePath: string): string {
  const fullPath = resolve(ROOT, relativePath);
  if (!existsSync(fullPath)) {
    throw new Error(`File not found: ${relativePath}`);
  }
  return readFileSync(fullPath, "utf-8");
}

/** Recursively collect all .tsx files under a directory */
function collectTsxFiles(dir: string): string[] {
  const results: string[] = [];
  if (!existsSync(dir)) return results;

  const entries = readdirSync(dir);
  for (const entry of entries) {
    const fullPath = join(dir, entry);
    const stat = statSync(fullPath);
    if (stat.isDirectory()) {
      // Skip node_modules and .next
      if (entry !== "node_modules" && entry !== ".next") {
        results.push(...collectTsxFiles(fullPath));
      }
    } else if (extname(entry) === ".tsx") {
      results.push(fullPath);
    }
  }
  return results;
}

// ═════════════════════════════════════════════════════
// 1. ThemeColor is valid hex
// ═════════════════════════════════════════════════════
console.log("\n--- 1. ThemeColor is valid hex ---");

{
  const src = readSource("src/shared/types/common.ts");

  // Extract DEFAULT_THEME_COLOR value
  const match = src.match(/DEFAULT_THEME_COLOR\s*=\s*"([^"]+)"/);
  assert(match !== null, "DEFAULT_THEME_COLOR is defined in common.ts");

  if (match) {
    const color = match[1];
    const hexPattern = /^#[0-9A-Fa-f]{6}$/;
    assert(
      hexPattern.test(color),
      `DEFAULT_THEME_COLOR "${color}" matches /^#[0-9A-Fa-f]{6}$/`
    );

    // Verify it's specifically the expected indigo value
    assertEqual(color, "#6366F1", "DEFAULT_THEME_COLOR is #6366F1 (indigo)");
  }

  // Verify the constant is exported
  assert(
    src.includes("export const DEFAULT_THEME_COLOR"),
    "DEFAULT_THEME_COLOR is exported"
  );

  // Verify ProfileWithStats references themeColor with the fallback comment
  assert(
    src.includes("themeColor: string; // Fallback to DEFAULT_THEME_COLOR"),
    "ProfileWithStats.themeColor documents fallback to DEFAULT_THEME_COLOR"
  );
}

// ═════════════════════════════════════════════════════
// 2. No Tailwind class interpolation with themeColor
// ═════════════════════════════════════════════════════
console.log("\n--- 2. No Tailwind class interpolation with themeColor ---");

{
  const srcDir = resolve(ROOT, "src");
  const tsxFiles = collectTsxFiles(srcDir);

  assert(tsxFiles.length > 0, "Found .tsx files to scan under src/");

  // Dangerous patterns: Tailwind utility classes interpolating themeColor
  // e.g., `bg-[${themeColor}]`, `text-[${themeColor}]`, `border-[${themeColor}]`
  const dangerousPatterns = [
    /bg-\[\$\{.*theme[Cc]olor.*\}\]/,
    /text-\[\$\{.*theme[Cc]olor.*\}\]/,
    /border-\[\$\{.*theme[Cc]olor.*\}\]/,
    /ring-\[\$\{.*theme[Cc]olor.*\}\]/,
    /from-\[\$\{.*theme[Cc]olor.*\}\]/,
    /to-\[\$\{.*theme[Cc]olor.*\}\]/,
    /via-\[\$\{.*theme[Cc]olor.*\}\]/,
    /outline-\[\$\{.*theme[Cc]olor.*\}\]/,
    /shadow-\[\$\{.*theme[Cc]olor.*\}\]/,
    /fill-\[\$\{.*theme[Cc]olor.*\}\]/,
    /stroke-\[\$\{.*theme[Cc]olor.*\}\]/,
  ];

  let totalViolations = 0;
  const violationFiles: string[] = [];

  for (const filePath of tsxFiles) {
    const content = readFileSync(filePath, "utf-8");
    const relativePath = filePath.replace(ROOT + "/", "");

    for (const pattern of dangerousPatterns) {
      if (pattern.test(content)) {
        totalViolations++;
        violationFiles.push(`${relativePath} matches ${pattern.source}`);
      }
    }
  }

  assert(
    totalViolations === 0,
    `No Tailwind class interpolation with themeColor in any .tsx file (found ${totalViolations} violations)`
  );

  if (violationFiles.length > 0) {
    for (const v of violationFiles) {
      console.error(`    Violation: ${v}`);
    }
  }

  // Verify that themeColor IS used safely via style={{}} (positive check)
  const profileHeaderSrc = readSource(
    "src/features/profile/components/profile-header.tsx"
  );
  assert(
    profileHeaderSrc.includes("style={{") &&
      profileHeaderSrc.includes("themeColor"),
    "profile-header.tsx uses themeColor via inline style (safe pattern)"
  );

  // Verify the profile edit page uses style={{backgroundColor}} not Tailwind interpolation
  const editPageSrc = readSource("src/app/(app)/profile/edit/page.tsx");
  assert(
    editPageSrc.includes("style={{ backgroundColor:"),
    "Profile edit page uses style={{ backgroundColor }} for theme colors (safe)"
  );
  assert(
    !(/bg-\[\$\{/.test(editPageSrc)),
    "Profile edit page does not use bg-[${...}] interpolation"
  );

  // Count total .tsx files scanned to verify thoroughness
  assert(
    tsxFiles.length >= 5,
    `Scanned ${tsxFiles.length} .tsx files (sufficient coverage)`
  );
}

// ═════════════════════════════════════════════════════
// 3. Admin client module exists
// ═════════════════════════════════════════════════════
console.log("\n--- 3. Admin client module exists ---");

{
  const adminPath = "src/shared/lib/supabase/admin.ts";
  assert(
    existsSync(resolve(ROOT, adminPath)),
    `${adminPath} exists`
  );

  const src = readSource(adminPath);

  // Verify it exports createAdminClient
  assert(
    src.includes("export function createAdminClient"),
    "admin.ts exports createAdminClient as a named function"
  );

  // Verify it returns a Supabase client
  assert(
    src.includes("createClient("),
    "createAdminClient calls createClient()"
  );

  // Verify it has a JSDoc comment explaining server-only usage
  assert(
    src.includes("Service Role") || src.includes("service role") || src.includes("service-role"),
    "admin.ts documents service role usage"
  );

  // Verify it warns about server-only usage
  assert(
    src.includes("NEVER") || src.includes("server-side") || src.includes("server only"),
    "admin.ts warns about server-only restriction"
  );
}

// ═════════════════════════════════════════════════════
// 4. Admin client uses env vars
// ═════════════════════════════════════════════════════
console.log("\n--- 4. Admin client uses env vars ---");

{
  const src = readSource("src/shared/lib/supabase/admin.ts");

  // Verify it imports from @/shared/config/env
  assert(
    src.includes('@/shared/config/env') || src.includes("@/shared/config/env"),
    "admin.ts imports from @/shared/config/env"
  );

  // Verify it uses env.SUPABASE_SERVICE_ROLE_KEY
  assert(
    src.includes("env.SUPABASE_SERVICE_ROLE_KEY"),
    "admin.ts uses env.SUPABASE_SERVICE_ROLE_KEY"
  );

  // Verify it uses env.NEXT_PUBLIC_SUPABASE_URL for the URL
  assert(
    src.includes("env.NEXT_PUBLIC_SUPABASE_URL"),
    "admin.ts uses env.NEXT_PUBLIC_SUPABASE_URL for the Supabase URL"
  );

  // Verify it does NOT use process.env directly
  assert(
    !src.includes("process.env"),
    "admin.ts does NOT use process.env directly (uses env module instead)"
  );

  // Verify it imports createClient from @supabase/supabase-js
  assert(
    src.includes("@supabase/supabase-js"),
    "admin.ts imports createClient from @supabase/supabase-js"
  );
}

// ═════════════════════════════════════════════════════
// 5. auth-actions.ts uses admin client correctly
// ═════════════════════════════════════════════════════
console.log("\n--- 5. auth-actions.ts uses admin client ---");

{
  const src = readSource("src/features/auth/actions/auth-actions.ts");

  // Verify it imports createAdminClient from the admin module
  assert(
    src.includes('from "@/shared/lib/supabase/admin"') ||
      src.includes("from '@/shared/lib/supabase/admin'"),
    "auth-actions.ts imports from @/shared/lib/supabase/admin"
  );

  assert(
    src.includes("createAdminClient"),
    "auth-actions.ts uses createAdminClient"
  );

  // Verify it does NOT have an inline createClient with service role key
  // The old pattern was: createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY)
  const hasInlineServiceRole =
    src.includes("env.SUPABASE_SERVICE_ROLE_KEY") ||
    src.includes("SUPABASE_SERVICE_ROLE_KEY");
  assert(
    !hasInlineServiceRole,
    "auth-actions.ts does NOT reference SUPABASE_SERVICE_ROLE_KEY directly"
  );

  // Verify it does NOT import createClient from @supabase/supabase-js
  assert(
    !src.includes('from "@supabase/supabase-js"') &&
      !src.includes("from '@supabase/supabase-js'"),
    "auth-actions.ts does NOT import from @supabase/supabase-js (uses admin module instead)"
  );

  // Verify it still imports createServerClient for normal operations
  assert(
    src.includes("createServerClient"),
    "auth-actions.ts still imports createServerClient for normal auth operations"
  );

  // Verify it uses createAdminClient() for the admin operation (deleteUser)
  assert(
    src.includes("createAdminClient()"),
    "auth-actions.ts calls createAdminClient() (not createClient directly)"
  );

  // Verify the deleteUser call still exists
  assert(
    src.includes("auth.admin.deleteUser"),
    "auth-actions.ts still calls auth.admin.deleteUser for orphan cleanup"
  );

  // Verify it has 'use server' directive
  assert(
    src.trimStart().startsWith('"use server"'),
    "auth-actions.ts has 'use server' directive"
  );

  // Verify it does NOT import env directly (no longer needed after admin extraction)
  assert(
    !src.includes('from "@/shared/config/env"') &&
      !src.includes("from '@/shared/config/env'"),
    "auth-actions.ts does NOT import env directly (admin module handles it)"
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
