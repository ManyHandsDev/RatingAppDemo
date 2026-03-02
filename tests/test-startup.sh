#!/usr/bin/env bash
set -euo pipefail

# ─────────────────────────────────────────────────
# Vibe — Startup & Config Test Suite
# Tests the bootstrap script and all root config files
# Usage: bash tests/test-startup.sh
# ─────────────────────────────────────────────────

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
VIBE_DIR="$PROJECT_ROOT"

PASS=0
FAIL=0
TOTAL=0

pass() {
  PASS=$((PASS + 1))
  TOTAL=$((TOTAL + 1))
  echo "  ✅ PASS: $1"
}

fail() {
  FAIL=$((FAIL + 1))
  TOTAL=$((TOTAL + 1))
  echo "  ❌ FAIL: $1"
  if [ -n "${2:-}" ]; then
    echo "         → $2"
  fi
}

echo ""
echo "═══════════════════════════════════════════════════"
echo " Vibe — Startup & Config Test Suite"
echo "═══════════════════════════════════════════════════"
echo ""

# ─────────────────────────────────────────────────
# Test 1: startup.sh exists and is executable
# ─────────────────────────────────────────────────
echo "── Test 1: startup.sh exists and is executable ──"

if [ -f "$VIBE_DIR/startup.sh" ]; then
  pass "startup.sh exists"
else
  fail "startup.sh exists" "File not found at $VIBE_DIR/startup.sh"
fi

if [ -x "$VIBE_DIR/startup.sh" ]; then
  pass "startup.sh is executable"
else
  fail "startup.sh is executable" "File is not executable (missing chmod +x)"
fi

if head -1 "$VIBE_DIR/startup.sh" | grep -q '^#!/usr/bin/env bash'; then
  pass "startup.sh has correct shebang"
else
  fail "startup.sh has correct shebang" "Expected #!/usr/bin/env bash"
fi

if grep -q 'set -euo pipefail' "$VIBE_DIR/startup.sh"; then
  pass "startup.sh uses strict mode (set -euo pipefail)"
else
  fail "startup.sh uses strict mode" "Missing set -euo pipefail"
fi

echo ""

# ─────────────────────────────────────────────────
# Test 2: package.json contains ALL required deps
# ─────────────────────────────────────────────────
echo "── Test 2: package.json contains ALL required dependencies ──"

PKG="$VIBE_DIR/package.json"

if [ ! -f "$PKG" ]; then
  fail "package.json exists" "File not found at $PKG"
else
  pass "package.json exists"

  # Production dependencies from architecture Section 6
  PROD_DEPS=(
    "next"
    "react"
    "react-dom"
    "tailwindcss"
    "tailwindcss-animate"
    "@tailwindcss/typography"
    "class-variance-authority"
    "clsx"
    "tailwind-merge"
    "framer-motion"
    "@supabase/supabase-js"
    "@supabase/ssr"
    "zustand"
    "@dnd-kit/core"
    "@dnd-kit/sortable"
    "@dnd-kit/utilities"
    "recharts"
    "react-circular-progressbar"
    "three"
    "@react-three/fiber"
    "@react-three/drei"
    "canvas-confetti"
    "react-canvas-confetti"
    "partycles"
    "browser-image-compression"
    "react-easy-crop"
    "fuse.js"
    "lucide-react"
    "@radix-ui/react-avatar"
    "@radix-ui/react-dialog"
    "@radix-ui/react-dropdown-menu"
    "@radix-ui/react-label"
    "@radix-ui/react-scroll-area"
    "@radix-ui/react-select"
    "@radix-ui/react-separator"
    "@radix-ui/react-slider"
    "@radix-ui/react-slot"
    "@radix-ui/react-tabs"
    "@radix-ui/react-toast"
    "@radix-ui/react-tooltip"
    "date-fns"
    "sonner"
  )

  # Dev dependencies from architecture Section 6
  DEV_DEPS=(
    "@types/react"
    "@types/react-dom"
    "@types/node"
    "@types/three"
    "eslint"
    "eslint-config-next"
    "prettier"
    "prettier-plugin-tailwindcss"
    "postcss"
    "autoprefixer"
  )

  MISSING_PROD=()
  for dep in "${PROD_DEPS[@]}"; do
    # Check in both dependencies and devDependencies (typescript is legitimately in devDeps)
    if ! grep -q "\"$dep\"" "$PKG"; then
      MISSING_PROD+=("$dep")
    fi
  done

  if [ ${#MISSING_PROD[@]} -eq 0 ]; then
    pass "All ${#PROD_DEPS[@]} production dependencies present"
  else
    fail "Production dependencies" "Missing: ${MISSING_PROD[*]}"
  fi

  MISSING_DEV=()
  for dep in "${DEV_DEPS[@]}"; do
    if ! grep -q "\"$dep\"" "$PKG"; then
      MISSING_DEV+=("$dep")
    fi
  done

  if [ ${#MISSING_DEV[@]} -eq 0 ]; then
    pass "All ${#DEV_DEPS[@]} dev dependencies present"
  else
    fail "Dev dependencies" "Missing: ${MISSING_DEV[*]}"
  fi

  # typescript can be in either deps or devDeps — architecture lists it in production
  # but it's legitimately a dev dependency for Next.js projects
  if grep -q '"typescript"' "$PKG"; then
    pass "typescript present (deps or devDeps)"
  else
    fail "typescript" "Missing from both dependencies and devDependencies"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 3: tsconfig.json has correct path aliases and strict mode
# ─────────────────────────────────────────────────
echo "── Test 3: tsconfig.json — path aliases and strict mode ──"

TSC="$VIBE_DIR/tsconfig.json"

if [ ! -f "$TSC" ]; then
  fail "tsconfig.json exists" "File not found at $TSC"
else
  pass "tsconfig.json exists"

  if grep -q '"strict": true' "$TSC"; then
    pass "strict mode enabled"
  else
    fail "strict mode" "Expected \"strict\": true"
  fi

  if grep -q '"@/\*"' "$TSC"; then
    pass "Path alias @/* present"
  else
    fail "Path alias @/*" "Missing @/* path alias"
  fi

  if grep -q '"@/features/\*"' "$TSC"; then
    pass "Path alias @/features/* present"
  else
    fail "Path alias @/features/*" "Missing @/features/* path alias"
  fi

  if grep -q '"@/shared/\*"' "$TSC"; then
    pass "Path alias @/shared/* present"
  else
    fail "Path alias @/shared/*" "Missing @/shared/* path alias"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 4: next.config.mjs is valid ESM with config export
# ─────────────────────────────────────────────────
echo "── Test 4: next.config.mjs — valid ESM with default export ──"

NEXT_CFG="$VIBE_DIR/next.config.mjs"

if [ ! -f "$NEXT_CFG" ]; then
  fail "next.config.mjs exists" "File not found at $NEXT_CFG"
else
  pass "next.config.mjs exists"

  if grep -q 'export default' "$NEXT_CFG"; then
    pass "Has ESM default export"
  else
    fail "ESM default export" "Missing 'export default' statement"
  fi

  if grep -q 'remotePatterns' "$NEXT_CFG"; then
    pass "Has images.remotePatterns config"
  else
    fail "images.remotePatterns" "Missing remotePatterns for Supabase images"
  fi

  if grep -q 'supabase.co' "$NEXT_CFG"; then
    pass "Has Supabase production hostname pattern"
  else
    fail "Supabase hostname" "Missing **.supabase.co pattern"
  fi

  # Validate syntax by parsing with Node.js
  if cd "$VIBE_DIR" && node -e "import('./next.config.mjs').then(() => process.exit(0)).catch(() => process.exit(1))" 2>/dev/null; then
    pass "next.config.mjs parses without errors"
  else
    fail "next.config.mjs syntax" "File has syntax errors — failed to import"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 5: postcss.config.js includes tailwindcss and autoprefixer
# ─────────────────────────────────────────────────
echo "── Test 5: postcss.config.js — tailwindcss and autoprefixer ──"

POSTCSS="$VIBE_DIR/postcss.config.js"

if [ ! -f "$POSTCSS" ]; then
  fail "postcss.config.js exists" "File not found at $POSTCSS"
else
  pass "postcss.config.js exists"

  if grep -q 'tailwindcss' "$POSTCSS"; then
    pass "tailwindcss plugin present"
  else
    fail "tailwindcss plugin" "Missing tailwindcss in plugins"
  fi

  if grep -q 'autoprefixer' "$POSTCSS"; then
    pass "autoprefixer plugin present"
  else
    fail "autoprefixer plugin" "Missing autoprefixer in plugins"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 6: .env.local.example contains all 5 required env vars
# ─────────────────────────────────────────────────
echo "── Test 6: .env.local.example — all required env vars ──"

ENV_FILE="$VIBE_DIR/.env.local.example"

if [ ! -f "$ENV_FILE" ]; then
  fail ".env.local.example exists" "File not found at $ENV_FILE"
else
  pass ".env.local.example exists"

  ENV_VARS=(
    "NEXT_PUBLIC_SUPABASE_URL"
    "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    "SUPABASE_SERVICE_ROLE_KEY"
    "CRON_SECRET"
    "NEXT_PUBLIC_APP_URL"
  )

  MISSING_VARS=()
  for var in "${ENV_VARS[@]}"; do
    if grep -q "^$var=" "$ENV_FILE"; then
      : # found
    else
      MISSING_VARS+=("$var")
    fi
  done

  if [ ${#MISSING_VARS[@]} -eq 0 ]; then
    pass "All 5 required env vars present"
  else
    fail "Env vars" "Missing: ${MISSING_VARS[*]}"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 7: components.json has correct Shadcn/ui aliases
# ─────────────────────────────────────────────────
echo "── Test 7: components.json — Shadcn/ui aliases ──"

COMP="$VIBE_DIR/components.json"

if [ ! -f "$COMP" ]; then
  fail "components.json exists" "File not found at $COMP"
else
  pass "components.json exists"

  if grep -q '"style": "new-york"' "$COMP"; then
    pass "Style is new-york"
  else
    fail "Style" "Expected style: new-york"
  fi

  if grep -q '"components": "@/shared/ui"' "$COMP"; then
    pass "components alias → @/shared/ui"
  else
    fail "components alias" "Expected @/shared/ui"
  fi

  if grep -q '"utils": "@/shared/lib/utils"' "$COMP"; then
    pass "utils alias → @/shared/lib/utils"
  else
    fail "utils alias" "Expected @/shared/lib/utils"
  fi

  if grep -q '"ui": "@/shared/ui"' "$COMP"; then
    pass "ui alias → @/shared/ui"
  else
    fail "ui alias" "Expected @/shared/ui"
  fi

  if grep -q '"lib": "@/shared/lib"' "$COMP"; then
    pass "lib alias → @/shared/lib"
  else
    fail "lib alias" "Expected @/shared/lib"
  fi

  if grep -q '"hooks": "@/shared/hooks"' "$COMP"; then
    pass "hooks alias → @/shared/hooks"
  else
    fail "hooks alias" "Expected @/shared/hooks"
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Test 8: npm install completes without errors
# ─────────────────────────────────────────────────
echo "── Test 8: npm install completes without errors ──"

cd "$VIBE_DIR"
if npm install --prefer-offline 2>&1 | tail -5; then
  pass "npm install completed successfully"
else
  fail "npm install" "npm install exited with non-zero status"
fi

echo ""

# ─────────────────────────────────────────────────
# Test 9: npx tsc --noEmit passes
# ─────────────────────────────────────────────────
echo "── Test 9: npx tsc --noEmit passes ──"

cd "$VIBE_DIR"
TSC_OUTPUT=$(npx tsc --noEmit 2>&1) || true

if [ -z "$TSC_OUTPUT" ]; then
  pass "tsc --noEmit passed with no errors"
else
  ERROR_COUNT=$(echo "$TSC_OUTPUT" | grep -c "error TS" || true)
  if [ "$ERROR_COUNT" -eq 0 ]; then
    pass "tsc --noEmit passed (no TS errors)"
  else
    fail "tsc --noEmit" "$ERROR_COUNT TypeScript error(s) found"
    echo "$TSC_OUTPUT" | head -30
  fi
fi

echo ""

# ─────────────────────────────────────────────────
# Summary
# ─────────────────────────────────────────────────
echo "═══════════════════════════════════════════════════"
echo " Results: $PASS passed, $FAIL failed, $TOTAL total"
echo "═══════════════════════════════════════════════════"
echo ""

if [ "$FAIL" -gt 0 ]; then
  echo "⚠️  Some tests failed. See details above."
  exit 1
else
  echo "🎉 All tests passed!"
  exit 0
fi
