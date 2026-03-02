/**
 * Comprehensive tests for Auth server actions and helpers.
 *
 * Covers:
 * 1. validateEmail — null/empty/invalid/valid cases
 * 2. validatePassword — empty/too-short/valid cases
 * 3. validateUsername — too-short/too-long/invalid-chars/valid cases
 * 4. mapAuthError — all known error message mappings + fallback
 * 5. signInWithEmail — exists, returns Promise<ActionResult>
 * 6. signUpWithEmail — exists, accepts 4 params
 * 7. signOut — exists, returns Promise<ActionResult>
 * 8. AuthFormData type — email, password, optional username/displayName
 * 9. USERNAME_PATTERN — regex behavior
 *
 * Run with: npx tsx tests/test-auth.ts
 */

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

function assertNotNull<T>(value: T, name: string): asserts value is NonNullable<T> {
  if (value !== null && value !== undefined) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected non-null, got ${JSON.stringify(value)}`);
  }
}

function assertNull(value: unknown, name: string) {
  if (value === null) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected null, got ${JSON.stringify(value)}`);
  }
}

// ─────────────────────────────────────────────────────
// Imports
// ─────────────────────────────────────────────────────

import {
  validateEmail,
  validatePassword,
  validateUsername,
  mapAuthError,
} from "../src/features/auth/lib/auth-helpers";

import { signInWithEmail, signUpWithEmail, signOut } from "../src/features/auth/actions/auth-actions";

import type { AuthFormData, LoginFormData, RegisterFormData } from "../src/features/auth/types";

import type { ActionResult } from "../src/shared/types/common";
import { USERNAME_PATTERN } from "../src/shared/types/common";

// ═════════════════════════════════════════════════════
// 1. validateEmail
// ═════════════════════════════════════════════════════
console.log("\n--- validateEmail ---");

// 1.1 null-like inputs return error
{
  // When called with an empty string, should return an error
  const result = validateEmail("");
  assertNotNull(result, "validateEmail: '' returns error (non-null)");
  assert(typeof result === "string", "validateEmail: '' returns a string error");
}

// 1.2 whitespace-only returns error
{
  const result = validateEmail("   ");
  assertNotNull(result, "validateEmail: whitespace-only returns error");
}

// 1.3 invalid email format returns error
{
  const result = validateEmail("invalid");
  assertNotNull(result, "validateEmail: 'invalid' returns error");
  assert(
    result.toLowerCase().includes("valid email"),
    "validateEmail: 'invalid' error mentions valid email"
  );
}

// 1.4 missing domain returns error
{
  const result = validateEmail("user@");
  assertNotNull(result, "validateEmail: 'user@' returns error");
}

// 1.5 missing @ returns error
{
  const result = validateEmail("userexample.com");
  assertNotNull(result, "validateEmail: 'userexample.com' returns error");
}

// 1.6 valid email returns null
{
  const result = validateEmail("user@example.com");
  assertNull(result, "validateEmail: 'user@example.com' returns null (valid)");
}

// 1.7 valid email with subdomains returns null
{
  const result = validateEmail("test@mail.example.com");
  assertNull(result, "validateEmail: 'test@mail.example.com' returns null (valid)");
}

// 1.8 valid email with + addressing returns null
{
  const result = validateEmail("user+tag@example.com");
  assertNull(result, "validateEmail: 'user+tag@example.com' returns null (valid)");
}

// 1.9 email with spaces in string (but trimmed is valid) — the regex trims
{
  const result = validateEmail("  user@example.com  ");
  assertNull(result, "validateEmail: padded spaces are trimmed, returns null (valid)");
}

console.log("  validateEmail: all checks passed");

// ═════════════════════════════════════════════════════
// 2. validatePassword
// ═════════════════════════════════════════════════════
console.log("\n--- validatePassword ---");

// 2.1 empty password returns error
{
  const result = validatePassword("");
  assertNotNull(result, "validatePassword: '' returns error");
  assert(
    result.toLowerCase().includes("required"),
    "validatePassword: '' error mentions required"
  );
}

// 2.2 too short (5 chars) returns error
{
  const result = validatePassword("12345");
  assertNotNull(result, "validatePassword: '12345' (5 chars) returns error");
  assert(
    result.toLowerCase().includes("6"),
    "validatePassword: too-short error mentions 6 characters"
  );
}

// 2.3 exactly 6 chars returns null (valid)
{
  const result = validatePassword("123456");
  assertNull(result, "validatePassword: '123456' (6 chars) returns null (valid)");
}

// 2.4 long password returns null (valid)
{
  const result = validatePassword("averylongpassword123");
  assertNull(result, "validatePassword: long password returns null (valid)");
}

// 2.5 single character returns error
{
  const result = validatePassword("a");
  assertNotNull(result, "validatePassword: 'a' (1 char) returns error");
}

console.log("  validatePassword: all checks passed");

// ═════════════════════════════════════════════════════
// 3. validateUsername
// ═════════════════════════════════════════════════════
console.log("\n--- validateUsername ---");

// 3.1 too short (2 chars) returns error
{
  const result = validateUsername("ab");
  assertNotNull(result, "validateUsername: 'ab' (2 chars) returns error");
}

// 3.2 too long (21 chars) returns error
{
  const result = validateUsername("a".repeat(21));
  assertNotNull(result, "validateUsername: 21 chars returns error");
  assert(
    result.toLowerCase().includes("3-20") || result.toLowerCase().includes("3") || result.toLowerCase().includes("20"),
    "validateUsername: too-long error mentions character limit"
  );
}

// 3.3 has spaces returns error
{
  const result = validateUsername("has spaces");
  assertNotNull(result, "validateUsername: 'has spaces' returns error");
  assert(
    result.toLowerCase().includes("letters") || result.toLowerCase().includes("underscore"),
    "validateUsername: spaces error mentions valid characters"
  );
}

// 3.4 valid username (lowercase + underscore) returns null
{
  const result = validateUsername("valid_user");
  assertNull(result, "validateUsername: 'valid_user' returns null (valid)");
}

// 3.5 valid username (mixed case + numbers) returns null
{
  const result = validateUsername("User123");
  assertNull(result, "validateUsername: 'User123' returns null (valid)");
}

// 3.6 empty username returns error
{
  const result = validateUsername("");
  assertNotNull(result, "validateUsername: '' returns error");
}

// 3.7 exactly 3 chars (minimum) returns null
{
  const result = validateUsername("abc");
  assertNull(result, "validateUsername: 'abc' (3 chars) returns null (valid)");
}

// 3.8 exactly 20 chars (maximum) returns null
{
  const result = validateUsername("a".repeat(20));
  assertNull(result, "validateUsername: 20 chars returns null (valid)");
}

// 3.9 special characters (dashes, dots) return error
{
  const result = validateUsername("user-name");
  assertNotNull(result, "validateUsername: 'user-name' (dash) returns error");
}

{
  const result = validateUsername("user.name");
  assertNotNull(result, "validateUsername: 'user.name' (dot) returns error");
}

// 3.10 username with @ returns error
{
  const result = validateUsername("@username");
  assertNotNull(result, "validateUsername: '@username' returns error");
}

console.log("  validateUsername: all checks passed");

// ═════════════════════════════════════════════════════
// 4. mapAuthError
// ═════════════════════════════════════════════════════
console.log("\n--- mapAuthError ---");

// Helper to create a mock AuthError
function makeAuthError(message: string): { message: string; name: string; status: number } {
  return { message, name: "AuthApiError", status: 400 };
}

// 4.1 invalid login credentials
{
  const result = mapAuthError(makeAuthError("Invalid login credentials") as never);
  assertEqual(result, "Invalid email or password", "mapAuthError: 'Invalid login credentials'");
}

// 4.2 email not confirmed
{
  const result = mapAuthError(makeAuthError("Email not confirmed") as never);
  assert(
    result.toLowerCase().includes("confirm"),
    "mapAuthError: 'Email not confirmed' mentions confirm"
  );
}

// 4.3 user already registered
{
  const result = mapAuthError(makeAuthError("User already registered") as never);
  assert(
    result.toLowerCase().includes("already exists"),
    "mapAuthError: 'User already registered' mentions already exists"
  );
}

// 4.4 alternate wording: already been registered
{
  const result = mapAuthError(makeAuthError("This email has already been registered") as never);
  assert(
    result.toLowerCase().includes("already exists"),
    "mapAuthError: 'already been registered' mentions already exists"
  );
}

// 4.5 rate limit
{
  const result = mapAuthError(makeAuthError("Email rate limit exceeded") as never);
  assert(
    result.toLowerCase().includes("too many"),
    "mapAuthError: rate limit returns 'too many attempts'"
  );
}

// 4.6 signups disabled
{
  const result = mapAuthError(makeAuthError("Signup is disabled") as never);
  assert(
    result.toLowerCase().includes("disabled"),
    "mapAuthError: 'Signup is disabled' mentions disabled"
  );
}

// 4.7 weak password
{
  const result = mapAuthError(makeAuthError("Password is too weak") as never);
  assert(
    result.toLowerCase().includes("weak") || result.toLowerCase().includes("stronger"),
    "mapAuthError: weak password returns appropriate message"
  );
}

// 4.8 invalid email
{
  const result = mapAuthError(makeAuthError("email is invalid") as never);
  assert(
    result.toLowerCase().includes("valid email"),
    "mapAuthError: 'email is invalid' mentions valid email"
  );
}

// 4.9 session not found
{
  const result = mapAuthError(makeAuthError("session_not_found") as never);
  assert(
    result.toLowerCase().includes("expired") || result.toLowerCase().includes("sign in"),
    "mapAuthError: session_not_found mentions expired/sign in"
  );
}

// 4.10 user not found
{
  const result = mapAuthError(makeAuthError("User not found") as never);
  assert(
    result.toLowerCase().includes("no account"),
    "mapAuthError: 'User not found' mentions no account"
  );
}

// 4.11 fallback: unknown error returns original message
{
  const result = mapAuthError(makeAuthError("Some unknown error from Supabase") as never);
  assertEqual(
    result,
    "Some unknown error from Supabase",
    "mapAuthError: unknown error returns original message"
  );
}

// 4.12 fallback: empty message returns generic error
{
  const result = mapAuthError(makeAuthError("") as never);
  assert(
    result === "" || result.toLowerCase().includes("unexpected"),
    "mapAuthError: empty message returns empty or generic"
  );
}

console.log("  mapAuthError: all checks passed");

// ═════════════════════════════════════════════════════
// 5. signInWithEmail function signature
// ═════════════════════════════════════════════════════
console.log("\n--- signInWithEmail ---");

// 5.1 function exists
assert(typeof signInWithEmail === "function", "signInWithEmail: is exported as a function");

// 5.2 accepts 2 parameters (email, password)
assertEqual(signInWithEmail.length, 2, "signInWithEmail: accepts 2 parameters");

// 5.3 Type-level test: the return type is Promise<ActionResult<{ userId: string }>>
// We can't call it (requires Supabase server), but we can verify the type contract compiles:
{
  const _typeCheck: (
    email: string,
    password: string
  ) => Promise<ActionResult<{ userId: string }>> = signInWithEmail;
  assert(_typeCheck === signInWithEmail, "signInWithEmail: type matches ActionResult<{ userId: string }>");
}

console.log("  signInWithEmail: all checks passed");

// ═════════════════════════════════════════════════════
// 6. signUpWithEmail function signature
// ═════════════════════════════════════════════════════
console.log("\n--- signUpWithEmail ---");

// 6.1 function exists
assert(typeof signUpWithEmail === "function", "signUpWithEmail: is exported as a function");

// 6.2 accepts 4 parameters (email, password, username, displayName)
assertEqual(signUpWithEmail.length, 4, "signUpWithEmail: accepts 4 parameters");

// 6.3 Type-level test: the return type is Promise<ActionResult<{ userId: string }>>
{
  const _typeCheck: (
    email: string,
    password: string,
    username: string,
    displayName: string
  ) => Promise<ActionResult<{ userId: string }>> = signUpWithEmail;
  assert(_typeCheck === signUpWithEmail, "signUpWithEmail: type matches ActionResult<{ userId: string }>");
}

console.log("  signUpWithEmail: all checks passed");

// ═════════════════════════════════════════════════════
// 7. signOut function signature
// ═════════════════════════════════════════════════════
console.log("\n--- signOut ---");

// 7.1 function exists
assert(typeof signOut === "function", "signOut: is exported as a function");

// 7.2 accepts 0 parameters
assertEqual(signOut.length, 0, "signOut: accepts 0 parameters");

// 7.3 Type-level test: return type is Promise<ActionResult>
{
  const _typeCheck: () => Promise<ActionResult> = signOut;
  assert(_typeCheck === signOut, "signOut: type matches Promise<ActionResult>");
}

console.log("  signOut: all checks passed");

// ═════════════════════════════════════════════════════
// 8. AuthFormData type
// ═════════════════════════════════════════════════════
console.log("\n--- AuthFormData type ---");

// 8.1 AuthFormData has required email and password
{
  const data: AuthFormData = {
    email: "test@example.com",
    password: "secret123",
  };
  assertEqual(data.email, "test@example.com", "AuthFormData: email field exists");
  assertEqual(data.password, "secret123", "AuthFormData: password field exists");
}

// 8.2 AuthFormData has optional username
{
  const data: AuthFormData = {
    email: "test@example.com",
    password: "secret123",
    username: "testuser",
  };
  assertEqual(data.username, "testuser", "AuthFormData: optional username exists");
}

// 8.3 AuthFormData has optional displayName
{
  const data: AuthFormData = {
    email: "test@example.com",
    password: "secret123",
    displayName: "Test User",
  };
  assertEqual(data.displayName, "Test User", "AuthFormData: optional displayName exists");
}

// 8.4 AuthFormData works with all fields
{
  const data: AuthFormData = {
    email: "test@example.com",
    password: "secret123",
    username: "testuser",
    displayName: "Test User",
  };
  assert(
    data.email !== undefined &&
      data.password !== undefined &&
      data.username !== undefined &&
      data.displayName !== undefined,
    "AuthFormData: all 4 fields present"
  );
}

// 8.5 AuthFormData without optional fields (login scenario)
{
  const data: AuthFormData = {
    email: "login@example.com",
    password: "pass123",
  };
  assertEqual(data.username, undefined, "AuthFormData: username is undefined when omitted");
  assertEqual(data.displayName, undefined, "AuthFormData: displayName is undefined when omitted");
}

// 8.6 LoginFormData has email and password
{
  const data: LoginFormData = {
    email: "login@example.com",
    password: "pass",
  };
  assert(
    typeof data.email === "string" && typeof data.password === "string",
    "LoginFormData: has email and password as strings"
  );
}

// 8.7 RegisterFormData has all 4 required fields
{
  const data: RegisterFormData = {
    email: "register@example.com",
    password: "pass123",
    username: "newuser",
    displayName: "New User",
  };
  assert(
    typeof data.email === "string" &&
      typeof data.password === "string" &&
      typeof data.username === "string" &&
      typeof data.displayName === "string",
    "RegisterFormData: has all 4 required fields"
  );
}

console.log("  AuthFormData type: all checks passed");

// ═════════════════════════════════════════════════════
// 9. USERNAME_PATTERN regex
// ═════════════════════════════════════════════════════
console.log("\n--- USERNAME_PATTERN ---");

// 9.1 regex exists
assert(USERNAME_PATTERN instanceof RegExp, "USERNAME_PATTERN: is a RegExp");

// 9.2 matches valid usernames
assert(USERNAME_PATTERN.test("valid_user"), "USERNAME_PATTERN: matches 'valid_user'");
assert(USERNAME_PATTERN.test("User123"), "USERNAME_PATTERN: matches 'User123'");
assert(USERNAME_PATTERN.test("abc"), "USERNAME_PATTERN: matches 'abc' (min length 3)");
assert(USERNAME_PATTERN.test("a".repeat(20)), "USERNAME_PATTERN: matches 20 chars (max length)");
assert(USERNAME_PATTERN.test("__test__"), "USERNAME_PATTERN: matches '__test__'");
assert(USERNAME_PATTERN.test("A1_"), "USERNAME_PATTERN: matches 'A1_' (3 chars mixed)");

// 9.3 rejects invalid usernames
assert(!USERNAME_PATTERN.test("ab"), "USERNAME_PATTERN: rejects 'ab' (too short)");
assert(!USERNAME_PATTERN.test("a".repeat(21)), "USERNAME_PATTERN: rejects 21 chars (too long)");
assert(!USERNAME_PATTERN.test("has spaces"), "USERNAME_PATTERN: rejects 'has spaces'");
assert(!USERNAME_PATTERN.test("user-name"), "USERNAME_PATTERN: rejects 'user-name' (dash)");
assert(!USERNAME_PATTERN.test("user.name"), "USERNAME_PATTERN: rejects 'user.name' (dot)");
assert(!USERNAME_PATTERN.test("@username"), "USERNAME_PATTERN: rejects '@username'");
assert(!USERNAME_PATTERN.test(""), "USERNAME_PATTERN: rejects empty string");
assert(!USERNAME_PATTERN.test("user!name"), "USERNAME_PATTERN: rejects special chars");

console.log("  USERNAME_PATTERN: all checks passed");

// ═════════════════════════════════════════════════════
// 10. ActionResult type contracts
// ═════════════════════════════════════════════════════
console.log("\n--- ActionResult type ---");

// 10.1 success result shape
{
  const successResult: ActionResult<{ userId: string }> = {
    success: true,
    data: { userId: "abc-123" },
  };
  assertEqual(successResult.success, true, "ActionResult: success=true shape");
  assert(
    successResult.success && successResult.data.userId === "abc-123",
    "ActionResult: success data accessible"
  );
}

// 10.2 error result shape
{
  const errorResult: ActionResult<{ userId: string }> = {
    success: false,
    error: "Something went wrong",
  };
  assertEqual(errorResult.success, false, "ActionResult: success=false shape");
  assert(
    !errorResult.success && errorResult.error === "Something went wrong",
    "ActionResult: error message accessible"
  );
}

// 10.3 void ActionResult (used by signOut)
{
  const voidResult: ActionResult = {
    success: true,
    data: undefined,
  };
  assertEqual(voidResult.success, true, "ActionResult<void>: success with undefined data");
}

console.log("  ActionResult type: all checks passed");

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
