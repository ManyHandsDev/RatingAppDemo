/**
 * Test Runner Validation
 *
 * Meta-test that verifies the test infrastructure is properly configured:
 * 1. package.json has a test script defined
 * 2. All test files are discoverable by the runner
 * 3. The custom runner script (tests/run-all.sh) exists
 * 4. Import aliases (@/) resolve correctly in test context
 * 5. No test files have obvious structural issues
 *
 * Run with: npx tsx tests/test-runner-validation.test.ts
 */

import * as fs from "node:fs";
import * as path from "node:path";

// Test case 4: verify @/ import alias resolves in test context
import { DEFAULT_PAGE_SIZE } from "@/shared/types/common";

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

function assertGte(actual: number, min: number, name: string) {
  if (actual >= min) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name} — expected >= ${min}, got ${actual}`);
  }
}

const ROOT = path.resolve(import.meta.dirname ?? __dirname, "..");

// ═════════════════════════════════════════════════════
// 1. Test script exists in package.json
// ═════════════════════════════════════════════════════
console.log("\n--- Test script exists in package.json ---");
{
  const pkgPath = path.join(ROOT, "package.json");
  const pkgExists = fs.existsSync(pkgPath);
  assert(pkgExists, "package.json exists");

  if (pkgExists) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));

    assert(
      pkg.scripts !== undefined && pkg.scripts !== null,
      "package.json has scripts object"
    );

    assert(
      typeof pkg.scripts?.test === "string" && pkg.scripts.test.length > 0,
      "package.json scripts.test is defined and non-empty"
    );

    assert(
      pkg.scripts?.test?.includes("run-all"),
      "package.json scripts.test references the runner"
    );
  }
}
console.log("  package.json test script: done");

// ═════════════════════════════════════════════════════
// 2. All test files are discoverable
// ═════════════════════════════════════════════════════
console.log("\n--- All test files are discoverable ---");
{
  const testsDir = path.join(ROOT, "tests");
  assert(
    fs.existsSync(testsDir) && fs.statSync(testsDir).isDirectory(),
    "tests/ directory exists"
  );

  const allFiles = fs.readdirSync(testsDir);

  // Count files matching both naming conventions used in this project
  const testTsFiles = allFiles.filter(
    (f) =>
      (f.startsWith("test-") && f.endsWith(".ts")) ||
      (f.endsWith(".test.ts"))
  );

  // Deduplicate (a file like test-foo.test.ts matches both patterns)
  const uniqueTestFiles = Array.from(new Set(testTsFiles));

  assertGte(
    uniqueTestFiles.length,
    16,
    `at least 16 test files found (got ${uniqueTestFiles.length})`
  );

  // Verify the runner script discovers both patterns
  const runnerPath = path.join(testsDir, "run-all.sh");
  if (fs.existsSync(runnerPath)) {
    const runnerContent = fs.readFileSync(runnerPath, "utf-8");
    assert(
      runnerContent.includes("test-*.ts"),
      "runner discovers test-*.ts pattern"
    );
    assert(
      runnerContent.includes("*.test.ts"),
      "runner discovers *.test.ts pattern"
    );
  }

  // List test file names for transparency
  console.log(`  Found ${uniqueTestFiles.length} test files:`);
  for (const f of uniqueTestFiles.sort()) {
    console.log(`    - ${f}`);
  }
}
console.log("  test file discovery: done");

// ═════════════════════════════════════════════════════
// 3. Test runner config exists
// ═════════════════════════════════════════════════════
console.log("\n--- Test runner config exists ---");
{
  // This project uses a custom bash runner, not vitest/jest
  const runnerPath = path.join(ROOT, "tests", "run-all.sh");
  assert(fs.existsSync(runnerPath), "tests/run-all.sh exists");

  if (fs.existsSync(runnerPath)) {
    const content = fs.readFileSync(runnerPath, "utf-8");

    assert(
      content.startsWith("#!/usr/bin/env bash") || content.startsWith("#!/bin/bash"),
      "runner has bash shebang"
    );

    assert(
      content.includes("npx tsx"),
      "runner executes test files via npx tsx"
    );

    assert(
      content.includes("PASSED") && content.includes("FAILED"),
      "runner tracks pass/fail counts"
    );

    assert(
      content.includes("exit 1") && content.includes("exit 0"),
      "runner exits with appropriate status codes"
    );
  }

  // tsx must be available as a dev dependency
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf-8"));
  assert(
    pkg.devDependencies?.tsx !== undefined,
    "tsx is listed in devDependencies"
  );
}
console.log("  test runner config: done");

// ═════════════════════════════════════════════════════
// 4. Import aliases resolve
// ═════════════════════════════════════════════════════
console.log("\n--- Import aliases resolve ---");
{
  // The static import of @/shared/types/common at the top of this file
  // already proves the alias resolves. If it didn't, this file would
  // fail to load entirely. These assertions confirm the imported values.
  assert(
    DEFAULT_PAGE_SIZE !== undefined,
    "@/shared/types/common: DEFAULT_PAGE_SIZE imported successfully"
  );
  assertEqual(
    typeof DEFAULT_PAGE_SIZE,
    "number",
    "@/shared/types/common: DEFAULT_PAGE_SIZE is a number"
  );
  assertEqual(
    DEFAULT_PAGE_SIZE,
    20,
    "@/shared/types/common: DEFAULT_PAGE_SIZE = 20"
  );

  // Verify tsconfig.json defines the path aliases
  const tsconfigPath = path.join(ROOT, "tsconfig.json");
  if (fs.existsSync(tsconfigPath)) {
    const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, "utf-8"));
    const paths = tsconfig.compilerOptions?.paths;

    assert(paths !== undefined, "tsconfig.json has compilerOptions.paths");
    assert(
      paths?.["@/*"] !== undefined,
      "tsconfig.json defines @/* path alias"
    );
    assert(
      paths?.["@/shared/*"] !== undefined,
      "tsconfig.json defines @/shared/* path alias"
    );
    assert(
      paths?.["@/features/*"] !== undefined,
      "tsconfig.json defines @/features/* path alias"
    );
  }
}
console.log("  import aliases: done");

// ═════════════════════════════════════════════════════
// 5. No test files with structural issues
// ═════════════════════════════════════════════════════
console.log("\n--- No test files with structural issues ---");
{
  const testsDir = path.join(ROOT, "tests");
  const allFiles = fs.readdirSync(testsDir);
  const testTsFiles = allFiles.filter(
    (f) =>
      ((f.startsWith("test-") && f.endsWith(".ts")) ||
      f.endsWith(".test.ts")) &&
      !f.endsWith(".sh")
  );

  let filesChecked = 0;
  let filesWithIssues = 0;

  for (const file of testTsFiles) {
    const filePath = path.join(testsDir, file);
    const content = fs.readFileSync(filePath, "utf-8");

    // Each test file should be non-empty
    if (content.trim().length === 0) {
      failed++;
      failures.push(`${file}: empty file`);
      console.error(`  FAIL: ${file} is empty`);
      filesWithIssues++;
      continue;
    }

    // Each test file should contain the standard harness pattern
    const hasPassedCounter = /\bpassed\b/.test(content);
    const hasFailedCounter = /\bfailed\b/.test(content);
    const hasProcessExit = content.includes("process.exit");

    if (!hasPassedCounter || !hasFailedCounter || !hasProcessExit) {
      failed++;
      failures.push(`${file}: missing harness pattern`);
      console.error(
        `  FAIL: ${file} missing test harness (passed: ${hasPassedCounter}, failed: ${hasFailedCounter}, process.exit: ${hasProcessExit})`
      );
      filesWithIssues++;
      continue;
    }

    filesChecked++;
  }

  assertGte(
    filesChecked,
    16,
    `at least 16 test files have valid structure (got ${filesChecked})`
  );
  assertEqual(
    filesWithIssues,
    0,
    `no test files have structural issues (${filesWithIssues} found)`
  );
}
console.log("  test file structure: done");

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
