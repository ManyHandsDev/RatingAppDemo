#!/usr/bin/env bash
set -eo pipefail

# ─────────────────────────────────────────────────
# Vibe — Test Runner
# Runs all TypeScript test files via tsx
# Usage: bash tests/run-all.sh
# ─────────────────────────────────────────────────

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_ROOT"

# Load .env.local so tests that import Supabase modules have env vars set.
# Use .env.local.example as fallback for CI environments without real credentials.
if [ -f .env.local ]; then
  set -a
  source .env.local
  set +a
elif [ -f .env.local.example ]; then
  set -a
  source .env.local.example
  set +a
fi

TOTAL=0
PASSED=0
FAILED=0
FAILED_FILES=()

echo ""
echo "═══════════════════════════════════════════════════"
echo " Vibe — Test Suite"
echo "═══════════════════════════════════════════════════"

# Discover both test-*.ts and *.test.ts patterns, deduplicate
shopt -s nullglob
_all_test_files=(tests/test-*.ts tests/*.test.ts)
shopt -u nullglob
IFS=$'\n' _all_test_files=($(printf '%s\n' "${_all_test_files[@]}" | sort -u))
unset IFS

for f in "${_all_test_files[@]}"; do
  TOTAL=$((TOTAL + 1))
  BASENAME="$(basename "$f")"
  echo ""
  echo "─── Running: $BASENAME ───"
  if npx tsx "$f"; then
    PASSED=$((PASSED + 1))
  else
    FAILED=$((FAILED + 1))
    FAILED_FILES+=("$BASENAME")
  fi
done

echo ""
echo "═══════════════════════════════════════════════════"
echo " Results: $PASSED/$TOTAL files passed, $FAILED failed"

if [ $FAILED -gt 0 ]; then
  echo ""
  echo " Failed files:"
  for f in "${FAILED_FILES[@]}"; do
    echo "   - $f"
  done
  echo "═══════════════════════════════════════════════════"
  exit 1
fi

echo "═══════════════════════════════════════════════════"
exit 0
