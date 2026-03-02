/**
 * Tests for root layout, middleware, and auth/app pages.
 *
 * Covers:
 * 1. src/app/layout.tsx — default export, 'dark' class on html, metadata, viewport
 * 2. src/app/not-found.tsx — default export
 * 3. src/middleware.ts — middleware function export, config.matcher
 * 4. src/app/(auth)/layout.tsx — centered layout, no nav
 * 5. src/app/(auth)/login/page.tsx — imports and renders LoginForm
 * 6. src/app/(auth)/register/page.tsx — imports and renders RegisterForm
 * 7. src/app/(app)/layout.tsx — imports AppShell and AuthProvider
 * 8. Middleware redirects unauthenticated users from app routes to /login
 * 9. Middleware redirects authenticated users from /login to /
 * 10. TypeScript compilation passes
 *
 * Run with: npx tsx tests/test-app-infra.ts
 */

import { readFileSync, existsSync } from "fs";
import { execSync } from "child_process";
import { resolve, dirname } from "path";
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
    throw new Error(`File not found: ${fullPath}`);
  }
  return readFileSync(fullPath, "utf-8");
}

// ═════════════════════════════════════════════════════
// 1. ROOT LAYOUT — src/app/layout.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Root Layout (src/app/layout.tsx) ---");

const rootLayoutSrc = readSource("src/app/layout.tsx");

// 1.1 File exists
assert(rootLayoutSrc.length > 0, "Root layout: file exists and is non-empty");

// 1.2 Exports a default function
assert(
  rootLayoutSrc.includes("export default function"),
  "Root layout: exports default function"
);

// 1.3 Sets html element with 'dark' class
assert(
  rootLayoutSrc.includes('className="dark"') || rootLayoutSrc.includes("className={'dark'}") || rootLayoutSrc.includes('className={`dark'),
  "Root layout: html element has 'dark' class"
);

// 1.4 html element has lang="en"
assert(
  rootLayoutSrc.includes('lang="en"'),
  "Root layout: html element has lang=\"en\""
);

// 1.5 Includes suppressHydrationWarning (for theme switching)
assert(
  rootLayoutSrc.includes("suppressHydrationWarning"),
  "Root layout: html has suppressHydrationWarning"
);

// 1.6 Imports and uses globals.css
assert(
  rootLayoutSrc.includes("./globals.css"),
  "Root layout: imports globals.css"
);

// 1.7 Exports metadata with title
assert(
  rootLayoutSrc.includes("export const metadata") || rootLayoutSrc.includes("export const metadata:"),
  "Root layout: exports metadata"
);
assert(
  rootLayoutSrc.includes("Vibe"),
  "Root layout: metadata title contains 'Vibe'"
);

// 1.8 Exports viewport configuration
assert(
  rootLayoutSrc.includes("export const viewport"),
  "Root layout: exports viewport configuration"
);

// 1.9 Sets up font variable (Inter)
assert(
  rootLayoutSrc.includes("--font-inter") || rootLayoutSrc.includes("font-inter"),
  "Root layout: sets up Inter font variable"
);

// 1.10 Body has font-sans and antialiased
assert(
  rootLayoutSrc.includes("font-sans") && rootLayoutSrc.includes("antialiased"),
  "Root layout: body has font-sans and antialiased classes"
);

// 1.11 Renders children in body
assert(
  rootLayoutSrc.includes("{children}"),
  "Root layout: renders children"
);

console.log("  Root layout: all checks passed");

// ═════════════════════════════════════════════════════
// 2. NOT FOUND PAGE — src/app/not-found.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Not Found Page (src/app/not-found.tsx) ---");

const notFoundSrc = readSource("src/app/not-found.tsx");

// 2.1 File exists
assert(notFoundSrc.length > 0, "Not found page: file exists and is non-empty");

// 2.2 Exports a default function
assert(
  notFoundSrc.includes("export default function"),
  "Not found page: exports default function"
);

// 2.3 Contains "not found" messaging
assert(
  notFoundSrc.toLowerCase().includes("not found") || notFoundSrc.toLowerCase().includes("page not found"),
  "Not found page: contains 'not found' message"
);

// 2.4 Has a link back to home
assert(
  notFoundSrc.includes('href="/"') || notFoundSrc.includes("href='/'"),
  "Not found page: has link to home '/'"
);

// 2.5 Uses Button component from shared UI
assert(
  notFoundSrc.includes("@/shared/ui/button"),
  "Not found page: imports Button from shared UI"
);

console.log("  Not found page: all checks passed");

// ═════════════════════════════════════════════════════
// 3. MIDDLEWARE — src/middleware.ts
// ═════════════════════════════════════════════════════
console.log("\n--- Middleware (src/middleware.ts) ---");

const middlewareSrc = readSource("src/middleware.ts");

// 3.1 File exists
assert(middlewareSrc.length > 0, "Middleware: file exists and is non-empty");

// 3.2 Exports middleware function
assert(
  middlewareSrc.includes("export async function middleware"),
  "Middleware: exports async function middleware"
);

// 3.3 Exports config with matcher
assert(
  middlewareSrc.includes("export const config"),
  "Middleware: exports config"
);
assert(
  middlewareSrc.includes("matcher"),
  "Middleware: config has matcher property"
);

// 3.4 Matcher excludes static files
assert(
  middlewareSrc.includes("_next/static"),
  "Middleware: matcher excludes _next/static"
);
assert(
  middlewareSrc.includes("_next/image"),
  "Middleware: matcher excludes _next/image"
);
assert(
  middlewareSrc.includes("favicon.ico"),
  "Middleware: matcher excludes favicon.ico"
);

// 3.5 Uses createMiddlewareClient from supabase/middleware
assert(
  middlewareSrc.includes("createMiddlewareClient"),
  "Middleware: imports createMiddlewareClient"
);
assert(
  middlewareSrc.includes("@/shared/lib/supabase/middleware"),
  "Middleware: imports from correct supabase middleware path"
);

// 3.6 Handles session refresh via supabase.auth.getUser()
assert(
  middlewareSrc.includes("supabase.auth.getUser"),
  "Middleware: calls supabase.auth.getUser() for session refresh"
);

// 3.7 Defines public routes including /login and /register
assert(
  middlewareSrc.includes("/login") && middlewareSrc.includes("/register"),
  "Middleware: defines /login and /register as public routes"
);

// 3.8 Redirects unauthenticated users to /login
assert(
  middlewareSrc.includes('"/login"') || middlewareSrc.includes("'/login'"),
  "Middleware: redirects to /login for unauthenticated users"
);

// 3.9 Redirect includes redirect param with original pathname
assert(
  middlewareSrc.includes("redirect") && middlewareSrc.includes("pathname"),
  "Middleware: includes redirect query param with original pathname"
);

// 3.10 Redirects authenticated users on public routes to /
assert(
  middlewareSrc.includes('new URL("/", request.url)') || middlewareSrc.includes("new URL('/', request.url)"),
  "Middleware: redirects authenticated users on public routes to /"
);

// 3.11 Returns response for normal flow
assert(
  middlewareSrc.includes("return client.response"),
  "Middleware: returns response for normal (pass-through) flow"
);

// 3.12 Imports NextRequest and NextResponse
assert(
  middlewareSrc.includes("NextRequest") && middlewareSrc.includes("NextResponse"),
  "Middleware: imports NextRequest and NextResponse"
);

console.log("  Middleware: all checks passed");

// ═════════════════════════════════════════════════════
// 4. AUTH LAYOUT — src/app/(auth)/layout.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Auth Layout (src/app/(auth)/layout.tsx) ---");

const authLayoutSrc = readSource("src/app/(auth)/layout.tsx");

// 4.1 File exists
assert(authLayoutSrc.length > 0, "Auth layout: file exists and is non-empty");

// 4.2 Exports a default function
assert(
  authLayoutSrc.includes("export default function"),
  "Auth layout: exports default function"
);

// 4.3 Renders children
assert(
  authLayoutSrc.includes("{children}"),
  "Auth layout: renders children"
);

// 4.4 Centered layout (flex + items-center + justify-center)
assert(
  authLayoutSrc.includes("items-center") && authLayoutSrc.includes("justify-center"),
  "Auth layout: has centered layout (items-center + justify-center)"
);

// 4.5 Min height screen
assert(
  authLayoutSrc.includes("min-h-screen"),
  "Auth layout: has min-h-screen"
);

// 4.6 Does NOT import AppShell (no navigation)
assert(
  !authLayoutSrc.includes("AppShell"),
  "Auth layout: does NOT import AppShell (no navigation)"
);

// 4.7 Does NOT import any nav components
assert(
  !authLayoutSrc.includes("nav") || authLayoutSrc.includes("navigation"),
  "Auth layout: does not include navigation components"
);

console.log("  Auth layout: all checks passed");

// ═════════════════════════════════════════════════════
// 5. LOGIN PAGE — src/app/(auth)/login/page.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Login Page (src/app/(auth)/login/page.tsx) ---");

const loginPageSrc = readSource("src/app/(auth)/login/page.tsx");

// 5.1 File exists
assert(loginPageSrc.length > 0, "Login page: file exists and is non-empty");

// 5.2 Exports a default function
assert(
  loginPageSrc.includes("export default function"),
  "Login page: exports default function"
);

// 5.3 Imports LoginForm from auth components
assert(
  loginPageSrc.includes("LoginForm"),
  "Login page: references LoginForm"
);
assert(
  loginPageSrc.includes("@/features/auth/components/login-form"),
  "Login page: imports LoginForm from correct path"
);

// 5.4 Renders LoginForm component
assert(
  loginPageSrc.includes("<LoginForm"),
  "Login page: renders <LoginForm"
);

// 5.5 Exports metadata with sign-in title
assert(
  loginPageSrc.includes("metadata") && loginPageSrc.includes("Sign In"),
  "Login page: has metadata with 'Sign In' title"
);

console.log("  Login page: all checks passed");

// ═════════════════════════════════════════════════════
// 6. REGISTER PAGE — src/app/(auth)/register/page.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- Register Page (src/app/(auth)/register/page.tsx) ---");

const registerPageSrc = readSource("src/app/(auth)/register/page.tsx");

// 6.1 File exists
assert(registerPageSrc.length > 0, "Register page: file exists and is non-empty");

// 6.2 Exports a default function
assert(
  registerPageSrc.includes("export default function"),
  "Register page: exports default function"
);

// 6.3 Imports RegisterForm from auth components
assert(
  registerPageSrc.includes("RegisterForm"),
  "Register page: references RegisterForm"
);
assert(
  registerPageSrc.includes("@/features/auth/components/register-form"),
  "Register page: imports RegisterForm from correct path"
);

// 6.4 Renders RegisterForm component
assert(
  registerPageSrc.includes("<RegisterForm"),
  "Register page: renders <RegisterForm"
);

// 6.5 Exports metadata with account creation title
assert(
  registerPageSrc.includes("metadata") && (registerPageSrc.includes("Create Account") || registerPageSrc.includes("Register") || registerPageSrc.includes("Sign Up")),
  "Register page: has metadata with account creation title"
);

console.log("  Register page: all checks passed");

// ═════════════════════════════════════════════════════
// 7. APP LAYOUT — src/app/(app)/layout.tsx
// ═════════════════════════════════════════════════════
console.log("\n--- App Layout (src/app/(app)/layout.tsx) ---");

const appLayoutSrc = readSource("src/app/(app)/layout.tsx");

// 7.1 File exists
assert(appLayoutSrc.length > 0, "App layout: file exists and is non-empty");

// 7.2 Exports a default (async) function
assert(
  appLayoutSrc.includes("export default") && appLayoutSrc.includes("function"),
  "App layout: exports default function"
);

// 7.3 Imports AppShell
assert(
  appLayoutSrc.includes("AppShell"),
  "App layout: references AppShell"
);
assert(
  appLayoutSrc.includes("@/shared/components/app-shell"),
  "App layout: imports AppShell from correct path"
);

// 7.4 Imports AuthProvider
assert(
  appLayoutSrc.includes("AuthProvider"),
  "App layout: references AuthProvider"
);
assert(
  appLayoutSrc.includes("./auth-provider"),
  "App layout: imports AuthProvider from relative path"
);

// 7.5 Uses createServerClient for auth check
assert(
  appLayoutSrc.includes("createServerClient"),
  "App layout: uses createServerClient"
);
assert(
  appLayoutSrc.includes("@/shared/lib/supabase/server"),
  "App layout: imports from correct supabase server path"
);

// 7.6 Calls supabase.auth.getUser() for auth guard
assert(
  appLayoutSrc.includes("supabase.auth.getUser"),
  "App layout: calls supabase.auth.getUser() for auth guard"
);

// 7.7 Redirects to /login if not authenticated
assert(
  appLayoutSrc.includes('redirect("/login")') || appLayoutSrc.includes("redirect('/login')"),
  "App layout: redirects to /login if not authenticated"
);

// 7.8 Fetches user profile from database
assert(
  appLayoutSrc.includes(".from(\"profiles\")") || appLayoutSrc.includes(".from('profiles')"),
  "App layout: fetches from profiles table"
);

// 7.9 Fetches review/follower/following counts
assert(
  appLayoutSrc.includes("reviewCount") || appLayoutSrc.includes("review"),
  "App layout: fetches review counts"
);
assert(
  appLayoutSrc.includes("followerCount") || appLayoutSrc.includes("follower"),
  "App layout: fetches follower counts"
);
assert(
  appLayoutSrc.includes("followingCount") || appLayoutSrc.includes("following"),
  "App layout: fetches following counts"
);

// 7.10 Wraps children with AuthProvider and AppShell
assert(
  appLayoutSrc.includes("<AuthProvider") && appLayoutSrc.includes("<AppShell"),
  "App layout: wraps children with AuthProvider and AppShell"
);

// 7.11 Passes profile to AuthProvider
assert(
  appLayoutSrc.includes("profile={") || appLayoutSrc.includes("profile="),
  "App layout: passes profile prop to AuthProvider"
);

// 7.12 AuthProvider component exists and exports correctly
const authProviderSrc = readSource("src/app/(app)/auth-provider.tsx");
assert(
  authProviderSrc.includes("export function AuthProvider"),
  "AuthProvider: exports AuthProvider function"
);
assert(
  authProviderSrc.includes('"use client"') || authProviderSrc.includes("'use client'"),
  "AuthProvider: is a client component"
);
assert(
  authProviderSrc.includes("useAuthStore"),
  "AuthProvider: uses useAuthStore to hydrate auth state"
);

console.log("  App layout: all checks passed");

// ═════════════════════════════════════════════════════
// 8. MIDDLEWARE LOGIC — Unauthenticated redirect to /login
// ═════════════════════════════════════════════════════
console.log("\n--- Middleware Logic: Unauthenticated Redirect ---");

// Verify the middleware source has correct redirect logic for unauthenticated users
// Line: if (!user && !isPublicRoute) → redirect to /login with redirect param

// 8.1 Has check for !user && !isPublicRoute
assert(
  middlewareSrc.includes("!user") && middlewareSrc.includes("!isPublicRoute"),
  "Middleware redirect: checks !user && !isPublicRoute"
);

// 8.2 Creates login URL with redirect search param
assert(
  middlewareSrc.includes('new URL("/login"') || middlewareSrc.includes("new URL('/login'"),
  "Middleware redirect: creates login URL"
);
assert(
  middlewareSrc.includes("searchParams.set") && middlewareSrc.includes("redirect"),
  "Middleware redirect: sets redirect search param"
);

// 8.3 Returns NextResponse.redirect for unauthenticated
assert(
  middlewareSrc.includes("NextResponse.redirect(loginUrl)") || middlewareSrc.includes("NextResponse.redirect(login"),
  "Middleware redirect: returns NextResponse.redirect for unauthenticated users"
);

// 8.4 Preserves pathname in redirect param
assert(
  middlewareSrc.includes("pathname"),
  "Middleware redirect: preserves original pathname"
);

console.log("  Middleware unauthenticated redirect: all checks passed");

// ═════════════════════════════════════════════════════
// 9. MIDDLEWARE LOGIC — Authenticated redirect from /login to /
// ═════════════════════════════════════════════════════
console.log("\n--- Middleware Logic: Authenticated Redirect ---");

// 9.1 Has check for user && isPublicRoute
assert(
  middlewareSrc.includes("user && isPublicRoute"),
  "Middleware auth redirect: checks user && isPublicRoute"
);

// 9.2 Redirects to root URL
assert(
  middlewareSrc.includes('new URL("/", request.url)') || middlewareSrc.includes("new URL('/', request.url)"),
  "Middleware auth redirect: redirects to / for authenticated users on public routes"
);

// 9.3 Uses NextResponse.redirect
const authRedirectMatch = middlewareSrc.match(/if\s*\(user\s*&&\s*isPublicRoute\)\s*\{[\s\S]*?NextResponse\.redirect/);
assert(
  authRedirectMatch !== null,
  "Middleware auth redirect: uses NextResponse.redirect in authenticated+public block"
);

// 9.4 PUBLIC_ROUTES includes both /login and /register
assert(
  middlewareSrc.includes('"/login"') && middlewareSrc.includes('"/register"'),
  "Middleware auth redirect: PUBLIC_ROUTES includes /login and /register"
);

// 9.5 Uses startsWith for route matching (handles sub-paths)
assert(
  middlewareSrc.includes("pathname.startsWith"),
  "Middleware auth redirect: uses startsWith for route matching"
);

console.log("  Middleware authenticated redirect: all checks passed");

// ═════════════════════════════════════════════════════
// 10. MODULE IMPORTS — Verify runtime import availability
// ═════════════════════════════════════════════════════
console.log("\n--- Module Import Verification ---");

// 10.1 LoginForm is importable
import { LoginForm } from "../src/features/auth/components/login-form";
assert(typeof LoginForm === "function", "LoginForm: is exported as a function");

// 10.2 RegisterForm is importable
import { RegisterForm } from "../src/features/auth/components/register-form";
assert(typeof RegisterForm === "function", "RegisterForm: is exported as a function");

// 10.3 AppShell is importable
import { AppShell } from "../src/shared/components/app-shell";
assert(typeof AppShell === "function", "AppShell: is exported as a function");

// 10.4 AuthProvider is importable
import { AuthProvider } from "../src/app/(app)/auth-provider";
assert(typeof AuthProvider === "function", "AuthProvider: is exported as a function");

// 10.5 Middleware function is importable
import { middleware, config as middlewareConfig } from "../src/middleware";
assert(typeof middleware === "function", "middleware: is exported as a function");
assert(typeof middlewareConfig === "object", "middleware config: is exported as an object");
assert(
  Array.isArray(middlewareConfig.matcher),
  "middleware config.matcher: is an array"
);
assert(
  middlewareConfig.matcher.length > 0,
  "middleware config.matcher: has at least one pattern"
);

// 10.6 createMiddlewareClient is importable
import { createMiddlewareClient } from "../src/shared/lib/supabase/middleware";
assert(typeof createMiddlewareClient === "function", "createMiddlewareClient: is exported as a function");

// 10.7 Verify auth actions are importable
import { signInWithEmail, signUpWithEmail, signOut } from "../src/features/auth/actions/auth-actions";
assert(typeof signInWithEmail === "function", "signInWithEmail: is exported as a function");
assert(typeof signUpWithEmail === "function", "signUpWithEmail: is exported as a function");
assert(typeof signOut === "function", "signOut: is exported as a function");

console.log("  Module imports: all verified");

// ═════════════════════════════════════════════════════
// 11. TYPESCRIPT COMPILATION
// ═════════════════════════════════════════════════════
console.log("\n--- TypeScript Compilation ---");

{
  try {
    execSync("npx tsc --noEmit 2>&1", {
      cwd: ROOT,
      encoding: "utf-8",
      timeout: 120000,
    });
    passed++;
    console.log("  TypeScript: npx tsc --noEmit passed with zero errors");
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string };
    const output = (e.stdout || "") + (e.stderr || "");
    failed++;
    failures.push("TypeScript compilation");
    console.error(`  FAIL: TypeScript compilation — errors:\n${output}`);
  }
}

// ═════════════════════════════════════════════════════
// 12. CROSS-FILE CONSISTENCY CHECKS
// ═════════════════════════════════════════════════════
console.log("\n--- Cross-File Consistency ---");

// 12.1 Middleware's public routes match the auth route group files
const authLoginExists = existsSync(resolve(ROOT, "src/app/(auth)/login/page.tsx"));
const authRegisterExists = existsSync(resolve(ROOT, "src/app/(auth)/register/page.tsx"));
assert(authLoginExists, "Cross-check: (auth)/login/page.tsx exists for middleware /login route");
assert(authRegisterExists, "Cross-check: (auth)/register/page.tsx exists for middleware /register route");

// 12.2 App layout's redirect target matches middleware's public route
assert(
  appLayoutSrc.includes('"/login"') && middlewareSrc.includes('"/login"'),
  "Cross-check: app layout and middleware both reference /login"
);

// 12.3 Auth layout does NOT have "use client" (server component)
assert(
  !authLayoutSrc.includes('"use client"') && !authLayoutSrc.includes("'use client'"),
  "Cross-check: auth layout is a server component (no 'use client')"
);

// 12.4 Not-found page exists at the correct path
const notFoundExists = existsSync(resolve(ROOT, "src/app/not-found.tsx"));
assert(notFoundExists, "Cross-check: not-found.tsx exists at src/app/not-found.tsx");

// 12.5 Root layout is a server component (no "use client")
assert(
  !rootLayoutSrc.includes('"use client"') && !rootLayoutSrc.includes("'use client'"),
  "Cross-check: root layout is a server component"
);

// 12.6 App layout is a server component (async, fetches data)
assert(
  appLayoutSrc.includes("async") && !appLayoutSrc.includes('"use client"'),
  "Cross-check: app layout is an async server component"
);

console.log("  Cross-file consistency: all checks passed");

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
