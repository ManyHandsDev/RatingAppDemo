/**
 * Tests for auth UI components: LoginForm, RegisterForm, OAuthButtons.
 *
 * Covers:
 * 1. LoginForm exports from @/features/auth/components/login-form and is a valid React component.
 * 2. LoginForm file contains 'use client' directive.
 * 3. LoginForm imports signInWithEmail from auth-actions.
 * 4. LoginForm uses Shadcn Input and Button components.
 * 5. RegisterForm exports and contains username validation with USERNAME_PATTERN.
 * 6. RegisterForm imports signUpWithEmail from auth-actions.
 * 7. OAuthButtons exports and calls supabase.auth.signInWithOAuth.
 * 8. No raw hex colors in any auth component file (className attributes).
 * 9. TypeScript compilation passes for all auth components.
 *
 * Run with: npx tsx tests/test-auth-ui.ts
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
const AUTH_COMPONENTS_DIR = path.join(
  PROJECT_ROOT,
  "src/features/auth/components"
);

function readAuthComponent(filename: string): string {
  return fs.readFileSync(path.join(AUTH_COMPONENTS_DIR, filename), "utf-8");
}

// ═════════════════════════════════════════════════════
// 0. File existence — all three component files exist
// ═════════════════════════════════════════════════════
console.log("\n--- 0. File existence ---");

{
  const requiredFiles = [
    "login-form.tsx",
    "register-form.tsx",
    "oauth-buttons.tsx",
  ];
  for (const file of requiredFiles) {
    assert(
      fs.existsSync(path.join(AUTH_COMPONENTS_DIR, file)),
      `${file} exists in src/features/auth/components/`
    );
  }
}

// ═════════════════════════════════════════════════════
// 1. LoginForm — exports as valid React component
// ═════════════════════════════════════════════════════
console.log("\n--- 1. LoginForm exports ---");

{
  const src = readAuthComponent("login-form.tsx");

  // Verify it exports a named function component
  assert(
    src.includes("export function LoginForm"),
    "LoginForm is a named export function"
  );

  // Verify the component returns JSX (has a return with JSX)
  assert(
    src.includes("return (") && src.includes("<"),
    "LoginForm returns JSX"
  );

  // Verify it has content (not a stub)
  assert(src.length > 500, "LoginForm has substantial implementation (>500 chars)");

  // Verify it renders a form element
  assert(
    src.includes("<form") && src.includes("onSubmit"),
    "LoginForm renders a <form> with onSubmit handler"
  );

  // Verify it has email and password state
  assert(
    src.includes('useState("")') || src.includes("useState('')"),
    "LoginForm uses useState for form state"
  );

  // Verify useRouter for navigation on success
  assert(
    src.includes("useRouter") && src.includes('router.push("/")'),
    "LoginForm uses useRouter and redirects to '/' on success"
  );

  // Verify it uses useTransition for pending state
  assert(
    src.includes("useTransition"),
    "LoginForm uses useTransition for server action pending state"
  );
}

// ═════════════════════════════════════════════════════
// 2. LoginForm — 'use client' directive
// ═════════════════════════════════════════════════════
console.log("\n--- 2. LoginForm 'use client' directive ---");

{
  const src = readAuthComponent("login-form.tsx");

  // Verify 'use client' is the first directive in the file
  assert(
    src.trimStart().startsWith('"use client"'),
    "LoginForm file starts with 'use client' directive"
  );
}

// ═════════════════════════════════════════════════════
// 3. LoginForm — imports signInWithEmail from auth-actions
// ═════════════════════════════════════════════════════
console.log("\n--- 3. LoginForm imports signInWithEmail ---");

{
  const src = readAuthComponent("login-form.tsx");

  // Verify import of signInWithEmail
  assert(
    src.includes("signInWithEmail") &&
      src.includes("@/features/auth/actions/auth-actions"),
    "LoginForm imports signInWithEmail from @/features/auth/actions/auth-actions"
  );

  // Verify signInWithEmail is actually called in the component
  assert(
    src.includes("signInWithEmail(email, password)") ||
      src.includes("signInWithEmail("),
    "LoginForm calls signInWithEmail in submit handler"
  );

  // Verify it handles the ActionResult response
  assert(
    src.includes("result.success") && src.includes("result.error"),
    "LoginForm handles ActionResult success and error cases"
  );

  // Verify it imports validation helpers
  assert(
    src.includes("validateEmail") &&
      src.includes("validatePassword") &&
      src.includes("@/features/auth/lib/auth-helpers"),
    "LoginForm imports validateEmail and validatePassword from auth-helpers"
  );
}

// ═════════════════════════════════════════════════════
// 4. LoginForm — uses Shadcn Input and Button components
// ═════════════════════════════════════════════════════
console.log("\n--- 4. LoginForm uses Shadcn components ---");

{
  const src = readAuthComponent("login-form.tsx");

  // Verify Input import from @/shared/ui/input
  assert(
    src.includes("Input") && src.includes("@/shared/ui/input"),
    "LoginForm imports Input from @/shared/ui/input"
  );

  // Verify Button import from @/shared/ui/button
  assert(
    src.includes("Button") && src.includes("@/shared/ui/button"),
    "LoginForm imports Button from @/shared/ui/button"
  );

  // Verify Input is used in JSX for email
  assert(
    src.includes('<Input') && src.includes('type="email"'),
    "LoginForm renders an Input with type='email'"
  );

  // Verify Input is used in JSX for password
  assert(
    src.includes('type="password"'),
    "LoginForm renders an Input with type='password'"
  );

  // Verify Button is used for submit
  assert(
    src.includes('<Button') && src.includes('type="submit"'),
    "LoginForm renders a Button with type='submit'"
  );

  // Verify Card import from @/shared/ui/card
  assert(
    src.includes("Card") && src.includes("@/shared/ui/card"),
    "LoginForm imports Card from @/shared/ui/card"
  );

  // Verify cn utility for conditional classes
  assert(
    src.includes("cn(") && src.includes("@/shared/lib/utils"),
    "LoginForm imports and uses cn() from @/shared/lib/utils"
  );

  // Verify Framer Motion for animations
  assert(
    src.includes("motion") && src.includes("framer-motion"),
    "LoginForm imports motion from framer-motion"
  );

  // Verify whileTap scale animation on button
  assert(
    src.includes("whileTap") && src.includes("scale: 0.97"),
    "LoginForm has whileTap={{ scale: 0.97 }} press animation"
  );

  // Verify loading state with spinner
  assert(
    src.includes("Loader2") && src.includes("animate-spin"),
    "LoginForm shows Loader2 spinner during loading"
  );

  // Verify shimmer animation during loading
  assert(
    src.includes("shimmer"),
    "LoginForm has shimmer animation on button during loading"
  );

  // Verify link to /register
  assert(
    src.includes('href="/register"') && src.includes("Sign up"),
    "LoginForm has 'Sign up' link to /register"
  );

  // Verify OAuthButtons is rendered
  assert(
    src.includes("<OAuthButtons") || src.includes("<OAuthButtons/>"),
    "LoginForm renders OAuthButtons component"
  );

  // Verify inline validation (error display)
  assert(
    src.includes("border-destructive") && src.includes("text-destructive"),
    "LoginForm shows red border and error text for invalid inputs"
  );

  // Verify onBlur validation
  assert(
    src.includes("onBlur") && src.includes("validateField"),
    "LoginForm validates on blur"
  );

  // Verify Vibe logo with gradient
  assert(
    src.includes("Vibe") &&
      src.includes("font-display") &&
      src.includes("bg-gradient-to-r") &&
      src.includes("bg-clip-text") &&
      src.includes("text-transparent"),
    "LoginForm has animated Vibe logo with gradient text effect"
  );

  // Verify gradient goes from primary to accent (purple-to-pink)
  assert(
    src.includes("from-primary") && src.includes("to-accent"),
    "LoginForm Vibe logo gradient goes from primary to accent"
  );
}

// ═════════════════════════════════════════════════════
// 5. RegisterForm — exports and username validation
// ═════════════════════════════════════════════════════
console.log("\n--- 5. RegisterForm exports and username validation ---");

{
  const src = readAuthComponent("register-form.tsx");

  // Verify it exports a named function component
  assert(
    src.includes("export function RegisterForm"),
    "RegisterForm is a named export function"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "RegisterForm file starts with 'use client' directive"
  );

  // Verify it imports validateUsername
  assert(
    src.includes("validateUsername") &&
      src.includes("@/features/auth/lib/auth-helpers"),
    "RegisterForm imports validateUsername from auth-helpers"
  );

  // Verify validateUsername is called (validates username format with USERNAME_PATTERN)
  assert(
    src.includes("validateUsername(") || src.includes("validateUsername ("),
    "RegisterForm calls validateUsername for username validation"
  );

  // Verify it uses useDebounce hook for real-time validation
  assert(
    src.includes("useDebounce") && src.includes("@/shared/hooks/use-debounce"),
    "RegisterForm imports and uses useDebounce for debounced username validation"
  );

  // Verify debounce delay is 300ms
  assert(
    src.includes("useDebounce(username, 300)") ||
      src.includes("useDebounce(username,300)"),
    "RegisterForm debounces username validation with 300ms delay"
  );

  // Verify real-time username validation feedback (green check / red X)
  assert(
    src.includes("Check") && src.includes("X") && src.includes("lucide-react"),
    "RegisterForm shows Check/X icons for username validation feedback"
  );

  // Verify username status tracking (idle, valid, invalid)
  assert(
    src.includes('"idle"') && src.includes('"valid"') && src.includes('"invalid"'),
    "RegisterForm tracks usernameStatus as idle/valid/invalid"
  );

  // Verify success status shows green styling
  assert(
    src.includes("border-success") || src.includes("text-success"),
    "RegisterForm shows green border/text for valid username"
  );

  // Verify all 4 form fields exist
  assert(
    src.includes("displayName") || src.includes("display_name") || src.includes("Display Name"),
    "RegisterForm has display name field"
  );
  assert(
    src.includes("username") && src.includes("Username"),
    "RegisterForm has username field"
  );
  assert(
    src.includes('type="email"'),
    "RegisterForm has email field"
  );
  assert(
    src.includes('type="password"'),
    "RegisterForm has password field"
  );

  // Verify password strength indicator
  assert(
    src.includes("getPasswordStrength") || src.includes("passwordStrength") || src.includes("PasswordStrength"),
    "RegisterForm has password strength logic"
  );

  // Verify strength levels
  assert(
    src.includes('"weak"') && src.includes('"fair"') && src.includes('"strong"'),
    "RegisterForm has three strength levels: weak, fair, strong"
  );

  // Verify animated entrance (Framer Motion slide-up)
  assert(
    src.includes("initial") && src.includes("animate") && src.includes("motion"),
    "RegisterForm has Framer Motion animated entrance"
  );

  // Verify link to /login
  assert(
    src.includes('href="/login"') && src.includes("Sign in"),
    "RegisterForm has 'Sign in' link to /login"
  );

  // Verify OAuthButtons is rendered
  assert(
    src.includes("<OAuthButtons") || src.includes("<OAuthButtons/>"),
    "RegisterForm renders OAuthButtons component"
  );

  // Verify Vibe logo
  assert(
    src.includes("Vibe") && src.includes("font-display"),
    "RegisterForm has Vibe logo in font-display"
  );
}

// ═════════════════════════════════════════════════════
// 6. RegisterForm — imports signUpWithEmail
// ═════════════════════════════════════════════════════
console.log("\n--- 6. RegisterForm imports signUpWithEmail ---");

{
  const src = readAuthComponent("register-form.tsx");

  // Verify import of signUpWithEmail
  assert(
    src.includes("signUpWithEmail") &&
      src.includes("@/features/auth/actions/auth-actions"),
    "RegisterForm imports signUpWithEmail from @/features/auth/actions/auth-actions"
  );

  // Verify signUpWithEmail is called in the submit handler
  assert(
    src.includes("signUpWithEmail("),
    "RegisterForm calls signUpWithEmail in submit handler"
  );

  // Verify it handles ActionResult response
  assert(
    src.includes("result.success") && src.includes("result.error"),
    "RegisterForm handles ActionResult success and error cases"
  );

  // Verify it uses useTransition for pending state
  assert(
    src.includes("useTransition"),
    "RegisterForm uses useTransition for server action pending state"
  );

  // Verify router.push on success
  assert(
    src.includes("router.push") || src.includes("router.replace"),
    "RegisterForm redirects on successful registration"
  );
}

// ═════════════════════════════════════════════════════
// 7. OAuthButtons — exports and signInWithOAuth
// ═════════════════════════════════════════════════════
console.log("\n--- 7. OAuthButtons exports and OAuth ---");

{
  const src = readAuthComponent("oauth-buttons.tsx");

  // Verify it exports a named function component
  assert(
    src.includes("export function OAuthButtons"),
    "OAuthButtons is a named export function"
  );

  // Verify 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "OAuthButtons file starts with 'use client' directive"
  );

  // Verify it imports createBrowserClient (NOT server client)
  assert(
    src.includes("createBrowserClient") &&
      src.includes("@/shared/lib/supabase/client"),
    "OAuthButtons imports createBrowserClient from @/shared/lib/supabase/client"
  );

  // Verify signInWithOAuth call
  assert(
    src.includes("signInWithOAuth"),
    "OAuthButtons calls supabase.auth.signInWithOAuth"
  );

  // Verify Google provider
  assert(
    src.includes('provider: "google"') || src.includes("provider: 'google'"),
    "OAuthButtons passes provider: 'google' to signInWithOAuth"
  );

  // Verify redirectTo uses window.location.origin + /auth/callback
  assert(
    src.includes("window.location.origin") &&
      src.includes("/auth/callback"),
    "OAuthButtons sets redirectTo with window.location.origin + /auth/callback"
  );

  // Verify Google button exists
  assert(
    src.includes("Google") && src.includes("<Button"),
    "OAuthButtons renders a Button with Google text"
  );

  // Verify button variant is outline
  assert(
    src.includes('variant="outline"') || src.includes("variant='outline'"),
    "OAuthButtons Google button has outline variant"
  );

  // Verify separator with 'or continue with' text
  assert(
    src.includes("or continue with"),
    "OAuthButtons shows 'or continue with' separator text"
  );

  // Verify loading state
  assert(
    src.includes("isLoading") && src.includes("setIsLoading"),
    "OAuthButtons tracks loading state"
  );

  // Verify Loader2 spinner during loading
  assert(
    src.includes("Loader2") && src.includes("animate-spin"),
    "OAuthButtons shows spinner during loading"
  );

  // Verify disabled state during loading
  assert(
    src.includes("disabled={isLoading}"),
    "OAuthButtons disables button during loading"
  );

  // Verify it imports Button from shared UI
  assert(
    src.includes("@/shared/ui/button"),
    "OAuthButtons imports Button from @/shared/ui/button"
  );

  // Verify press animation
  assert(
    src.includes("whileTap") && src.includes("scale: 0.97"),
    "OAuthButtons has whileTap={{ scale: 0.97 }} press animation"
  );

  // Verify Google icon (SVG)
  assert(
    src.includes("GoogleIcon") || src.includes("<svg"),
    "OAuthButtons renders a Google icon SVG"
  );
}

// ═════════════════════════════════════════════════════
// 8. No raw hex colors in className attributes
// ═════════════════════════════════════════════════════
console.log("\n--- 8. No raw hex colors in className ---");

{
  const componentFiles = [
    "login-form.tsx",
    "register-form.tsx",
    "oauth-buttons.tsx",
  ];

  for (const file of componentFiles) {
    const src = readAuthComponent(file);
    const lines = src.split("\n");
    let hasRawHexInClassName = false;

    for (const line of lines) {
      const trimmed = line.trim();
      // Skip comments and imports
      if (
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("import")
      )
        continue;

      // Only check className attributes for raw hex colors
      // SVG fill attributes with brand colors (like Google icon) are acceptable
      if (trimmed.includes("className") && /#[0-9a-fA-F]{3,8}/.test(trimmed)) {
        hasRawHexInClassName = true;
        break;
      }
    }

    assert(
      !hasRawHexInClassName,
      `${file}: no raw hex colors in className attributes`
    );

    // Also verify no gray-scale Tailwind utility classes
    const grayClassPattern = /(text|bg|border|ring)-(gray|slate|zinc|stone|neutral)-\d/;
    assert(
      !grayClassPattern.test(src),
      `${file}: no raw color scale classes (gray/slate/zinc/stone/neutral) used`
    );
  }
}

// ═════════════════════════════════════════════════════
// 9. TypeScript compilation passes for auth components
// ═════════════════════════════════════════════════════
console.log("\n--- 9. TypeScript compilation ---");

{
  try {
    execSync("npx tsc --noEmit 2>&1", {
      encoding: "utf-8",
      cwd: PROJECT_ROOT,
      stdio: ["pipe", "pipe", "pipe"],
    });
    assert(true, "npx tsc --noEmit exits cleanly (no errors)");
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; status?: number };
    const fullOutput = (e.stdout || "") + (e.stderr || "");

    // Check if errors are in auth component files
    const authErrors = fullOutput
      .split("\n")
      .filter(
        (line) =>
          line.includes("src/features/auth/components/") &&
          line.includes("error TS")
      );

    if (authErrors.length === 0) {
      assert(
        true,
        "npx tsc --noEmit: no errors in auth component files (pre-existing errors in other files are ignored)"
      );
    } else {
      assert(
        false,
        `npx tsc --noEmit: ${authErrors.length} error(s) in auth components:\n    ${authErrors.join("\n    ")}`
      );
    }
  }
}

// ═════════════════════════════════════════════════════
// Additional structural & quality tests
// ═════════════════════════════════════════════════════
console.log("\n--- Additional structural tests ---");

{
  // LoginForm: email input has autoComplete="email"
  const loginSrc = readAuthComponent("login-form.tsx");
  assert(
    loginSrc.includes('autoComplete="email"'),
    "LoginForm email input has autoComplete='email'"
  );

  // LoginForm: password input has autoComplete="current-password"
  assert(
    loginSrc.includes('autoComplete="current-password"'),
    "LoginForm password input has autoComplete='current-password'"
  );

  // LoginForm: inputs are disabled during pending
  assert(
    loginSrc.includes("disabled={isPending}"),
    "LoginForm disables inputs during pending state"
  );

  // LoginForm: server error display
  assert(
    loginSrc.includes("serverError") && loginSrc.includes("setServerError"),
    "LoginForm has serverError state for displaying server errors"
  );

  // RegisterForm: password input has autoComplete="new-password"
  const registerSrc = readAuthComponent("register-form.tsx");
  assert(
    registerSrc.includes('autoComplete="new-password"'),
    "RegisterForm password input has autoComplete='new-password'"
  );

  // RegisterForm: username strips whitespace on input
  assert(
    registerSrc.includes("replace(/\\s/g") || registerSrc.includes('replace(/\\s/g, "")'),
    "RegisterForm strips whitespace from username input"
  );

  // RegisterForm: display name validation
  assert(
    registerSrc.includes("Display name is required") ||
      registerSrc.includes("displayName") && registerSrc.includes("required"),
    "RegisterForm validates display name is required"
  );

  // RegisterForm: password strength bar is animated
  assert(
    registerSrc.includes("motion.div") &&
      (registerSrc.includes("33%") || registerSrc.includes("66%") || registerSrc.includes("100%")),
    "RegisterForm password strength bar is animated with width percentages"
  );

  // RegisterForm: strength config maps colors correctly
  assert(
    registerSrc.includes("bg-destructive") &&
      registerSrc.includes("bg-success"),
    "RegisterForm strength indicator uses semantic color tokens (destructive/success)"
  );

  // OAuthButtons: separator has centered text
  const oauthSrc = readAuthComponent("oauth-buttons.tsx");
  assert(
    oauthSrc.includes("relative") &&
      oauthSrc.includes("justify-center") &&
      oauthSrc.includes("border-t"),
    "OAuthButtons separator has centered text with border line"
  );

  // OAuthButtons: Google icon has aria-hidden for accessibility
  assert(
    oauthSrc.includes('aria-hidden="true"') || oauthSrc.includes("aria-hidden"),
    "OAuthButtons Google icon SVG has aria-hidden for accessibility"
  );

  // All components use semantic Tailwind tokens
  const allFiles = [loginSrc, registerSrc, oauthSrc];
  for (const src of allFiles) {
    assert(
      src.includes("text-foreground") || src.includes("text-muted-foreground"),
      "Uses semantic text-foreground or text-muted-foreground"
    );
  }

  // Verify LoginForm and RegisterForm both render OAuthButtons
  assert(
    loginSrc.includes("OAuthButtons") && registerSrc.includes("OAuthButtons"),
    "Both LoginForm and RegisterForm render OAuthButtons"
  );

  // Verify all three files import from correct local paths (no cross-domain imports)
  assert(
    !loginSrc.includes("@/features/profile/") &&
      !loginSrc.includes("@/features/review/") &&
      !loginSrc.includes("@/features/feed/"),
    "LoginForm does not import from other feature domains"
  );
  assert(
    !registerSrc.includes("@/features/profile/") &&
      !registerSrc.includes("@/features/review/") &&
      !registerSrc.includes("@/features/feed/"),
    "RegisterForm does not import from other feature domains"
  );
  assert(
    !oauthSrc.includes("@/features/profile/") &&
      !oauthSrc.includes("@/features/review/") &&
      !oauthSrc.includes("@/features/feed/"),
    "OAuthButtons does not import from other feature domains"
  );
}

// ═════════════════════════════════════════════════════
// Summary
// ═════════════════════════════════════════════════════
console.log("\n" + "=".repeat(50));
console.log(`RESULTS: ${passed} passed, ${failed} failed`);

if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
}

console.log("=".repeat(50));

process.exit(failed > 0 ? 1 : 0);
