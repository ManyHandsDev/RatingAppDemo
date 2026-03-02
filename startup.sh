#!/usr/bin/env bash
set -euo pipefail

echo "=== Vibe Project Setup ==="

# 1. Install dependencies
echo "Installing dependencies..."
npm install

# 2. Copy env template if no .env.local exists
if [ ! -f .env.local ]; then
  echo "Creating .env.local from template..."
  cp .env.local.example .env.local
  echo "Created .env.local — update it with your actual Supabase credentials."
fi

# 3. Run tests (don't bail on failures)
echo "Running tests..."
npm test || echo "⚠ Some tests failed — continuing with setup."

# 4. Apply Supabase migrations
echo "Applying Supabase migrations..."
npx supabase db push || echo "⚠ Migration push failed — you may need to run 'npx supabase link' first."

# 5. Start the development server
echo "Starting development server..."
npm run dev
