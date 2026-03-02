# Vibe — Architecture Document

**Version**: 1.1.0 (Iteration 2 — Bug Fixes & Search Completion)
**Stack**: Next.js 14 (App Router) + TypeScript + Supabase + Tailwind CSS

This document is the authoritative source of truth for the Vibe codebase.
Every implementation worker reads this before writing code. Follow it exactly.

> **Iteration 2 changes**: search RPC now supports server-side category filtering
> (migration 005), feed-store `setItems` resets pagination cursor, feed pagination
> research completed (see `docs/research/feed_pagination_strategy.md`). All 5
> migration files must be applied in order.

---

## 1. Directory Structure

```
vibe/
├── src/
│   ├── app/                                # Next.js App Router — pages only, minimal logic
│   │   ├── (auth)/                         # Auth route group (no app shell)
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── layout.tsx                  # Centered card layout, no nav
│   │   ├── (app)/                          # Authenticated route group
│   │   │   ├── layout.tsx                  # App shell: top nav, mobile bottom bar, auth guard
│   │   │   ├── page.tsx                    # Feed (home route: /)
│   │   │   ├── profile/
│   │   │   │   ├── [username]/page.tsx     # Public profile view
│   │   │   │   └── edit/page.tsx           # Profile editor with grid builder
│   │   │   ├── item/
│   │   │   │   └── [id]/page.tsx           # Item detail + reviews
│   │   │   ├── review/
│   │   │   │   └── new/page.tsx            # New review form (?item=123)
│   │   │   ├── search/page.tsx             # Search results
│   │   │   ├── discover/page.tsx           # People discovery
│   │   │   └── settings/page.tsx           # User settings
│   │   ├── api/                            # Next.js Route Handlers (only for webhooks/cron)
│   │   │   └── cron/
│   │   │       └── refresh-taste/route.ts  # Cron endpoint to trigger matview refresh
│   │   ├── layout.tsx                      # Root layout: html, body, fonts, providers
│   │   ├── globals.css                     # Tailwind directives + CSS custom properties
│   │   └── not-found.tsx
│   │
│   ├── features/                           # Domain modules — one directory per feature domain
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   │   ├── login-form.tsx
│   │   │   │   ├── register-form.tsx
│   │   │   │   └── oauth-buttons.tsx
│   │   │   ├── actions/
│   │   │   │   └── auth-actions.ts         # Server Actions: signIn, signUp, signOut
│   │   │   ├── lib/
│   │   │   │   └── auth-helpers.ts         # Validation, error mapping
│   │   │   └── types.ts
│   │   │
│   │   ├── profile/
│   │   │   ├── components/
│   │   │   │   ├── profile-header.tsx      # Avatar, name, bio, stats
│   │   │   │   ├── profile-grid.tsx        # Display grid of pinned items
│   │   │   │   ├── grid-builder.tsx        # DnD grid editor (uses @dnd-kit)
│   │   │   │   ├── grid-item-card.tsx      # Individual grid tile
│   │   │   │   ├── avatar-upload.tsx       # Crop + compress + upload avatar
│   │   │   │   ├── header-upload.tsx       # Crop + compress + upload header
│   │   │   │   └── profile-stats.tsx       # Review count, follower count, etc.
│   │   │   ├── actions/
│   │   │   │   └── profile-actions.ts      # Server Actions: updateProfile, updateGrid
│   │   │   ├── lib/
│   │   │   │   ├── profile-queries.ts      # Supabase queries for profile data
│   │   │   │   └── image-processing.ts     # browser-image-compression + react-easy-crop utils
│   │   │   └── types.ts
│   │   │
│   │   ├── review/
│   │   │   ├── components/
│   │   │   │   ├── review-card.tsx         # Review display card (used in feed + item page)
│   │   │   │   ├── review-form.tsx         # Full review creation form
│   │   │   │   ├── star-rating.tsx         # Interactive star rating input
│   │   │   │   ├── star-display.tsx        # Read-only star display
│   │   │   │   └── review-photo-grid.tsx   # Photo thumbnails on review
│   │   │   ├── actions/
│   │   │   │   └── review-actions.ts       # Server Actions: createReview, updateReview, deleteReview
│   │   │   ├── lib/
│   │   │   │   └── review-queries.ts       # Supabase queries for reviews
│   │   │   └── types.ts
│   │   │
│   │   ├── feed/
│   │   │   ├── components/
│   │   │   │   ├── feed-list.tsx           # Infinite scroll feed container
│   │   │   │   ├── feed-card.tsx           # Feed item wrapper (review + user + match %)
│   │   │   │   └── feed-empty.tsx          # Empty state with onboarding CTA
│   │   │   ├── lib/
│   │   │   │   └── feed-queries.ts         # Feed query with taste-ranked ordering
│   │   │   └── types.ts
│   │   │
│   │   ├── taste/
│   │   │   ├── components/
│   │   │   │   ├── taste-radar.tsx         # Recharts radar chart — taste fingerprint
│   │   │   │   ├── taste-dna-orb.tsx       # Three.js 3D orb visualization
│   │   │   │   ├── vibe-match-ring.tsx     # Circular progress ring (match %)
│   │   │   │   ├── taste-breakdown.tsx     # Per-category similarity bars
│   │   │   │   └── animated-number.tsx     # Animated counting number display
│   │   │   ├── lib/
│   │   │   │   ├── taste-queries.ts        # Fetch taste profiles and similarities
│   │   │   │   └── taste-compute.ts        # Client-side taste stat calculations
│   │   │   └── types.ts
│   │   │
│   │   ├── search/
│   │   │   ├── components/
│   │   │   │   ├── search-bar.tsx          # Search input with autocomplete dropdown
│   │   │   │   ├── search-results.tsx      # Search results grid
│   │   │   │   └── search-empty.tsx        # No results state
│   │   │   ├── lib/
│   │   │   │   └── search-queries.ts       # Supabase RPC: search_items_hybrid
│   │   │   └── types.ts
│   │   │
│   │   ├── item/
│   │   │   ├── components/
│   │   │   │   ├── item-detail.tsx         # Item info, image, metadata
│   │   │   │   ├── rating-distribution.tsx # Horizontal bar chart of rating dimensions
│   │   │   │   └── item-review-list.tsx    # Reviews for this specific item
│   │   │   ├── lib/
│   │   │   │   └── item-queries.ts         # Supabase queries for items
│   │   │   └── types.ts
│   │   │
│   │   ├── discovery/
│   │   │   ├── components/
│   │   │   │   ├── discovery-grid.tsx      # Grid of similar-taste users
│   │   │   │   └── match-card.tsx          # User card with vibe match ring
│   │   │   ├── lib/
│   │   │   │   └── discovery-queries.ts    # Query user_taste_similarities matview
│   │   │   └── types.ts
│   │   │
│   │   └── celebrations/
│   │       ├── components/
│   │       │   ├── confetti-burst.tsx       # canvas-confetti wrapper
│   │       │   └── particle-effect.tsx      # Partycles wrapper (hearts, sparkles)
│   │       └── lib/
│   │           └── particles.ts            # Particle config presets
│   │
│   ├── shared/                             # Cross-cutting code used by multiple features
│   │   ├── ui/                             # Shadcn/ui components (generated + customized)
│   │   │   ├── button.tsx
│   │   │   ├── card.tsx
│   │   │   ├── input.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── dropdown-menu.tsx
│   │   │   ├── avatar.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── skeleton.tsx
│   │   │   ├── tabs.tsx
│   │   │   ├── tooltip.tsx
│   │   │   ├── scroll-area.tsx
│   │   │   ├── separator.tsx
│   │   │   ├── slider.tsx
│   │   │   ├── select.tsx
│   │   │   └── toast.tsx
│   │   ├── components/
│   │   │   ├── app-shell.tsx              # Nav bar + mobile bottom bar + layout
│   │   │   ├── user-avatar.tsx            # Avatar with online indicator + fallback
│   │   │   ├── loading-spinner.tsx
│   │   │   ├── error-boundary.tsx
│   │   │   └── infinite-scroll.tsx        # Generic infinite scroll wrapper
│   │   ├── hooks/
│   │   │   ├── use-media-query.ts
│   │   │   ├── use-debounce.ts
│   │   │   └── use-intersection.ts        # IntersectionObserver hook for infinite scroll
│   │   ├── lib/
│   │   │   ├── supabase/
│   │   │   │   ├── client.ts              # createBrowserClient() singleton
│   │   │   │   ├── server.ts              # createServerClient() for RSC/Server Actions
│   │   │   │   └── middleware.ts          # Auth session refresh logic for middleware
│   │   │   ├── utils.ts                   # cn() utility, formatDate, formatNumber
│   │   │   └── constants.ts              # App-wide constants (page sizes, limits)
│   │   ├── stores/
│   │   │   ├── auth-store.ts              # Zustand: session, user profile
│   │   │   ├── ui-store.ts               # Zustand: theme mode, mobile nav, notification count
│   │   │   ├── feed-store.ts             # Zustand: feed scroll position, cached items
│   │   │   └── editor-store.ts           # Zustand: profile grid editor state
│   │   ├── types/
│   │   │   ├── database.ts               # Types matching Supabase schema (Row, Insert, Update)
│   │   │   └── common.ts                 # Shared enums, utility types
│   │   └── config/
│   │       └── env.ts                     # Validated environment variables (throws on missing)
│   │
│   └── middleware.ts                       # Next.js middleware: auth redirect + session refresh
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql         # Core tables: profiles, items, reviews, etc.
│   │   ├── 002_search_indexes.sql         # pg_trgm + tsvector indexes + search_items_hybrid RPC
│   │   ├── 003_taste_similarity.sql       # Materialized views + pg_cron schedules
│   │   ├── 004_rls_policies.sql           # Row Level Security policies
│   │   └── 005_search_category_filter.sql # Adds filter_category param to search_items_hybrid
│   ├── functions/                         # Supabase Edge Functions (if needed)
│   ├── seed.sql                           # Development seed data
│   └── config.toml                        # Supabase local dev config
│
├── public/
│   ├── fonts/
│   │   ├── inter-variable.woff2
│   │   └── satoshi-variable.woff2
│   ├── icons/                             # PWA icons
│   └── manifest.json                      # PWA manifest
│
├── docs/
│   └── research/                          # Technology research & recommendations
│       └── feed_pagination_strategy.md    # Feed cursor strategy analysis
│
├── architecture.md                        # THIS FILE
├── tailwind.config.ts
├── next.config.mjs
├── tsconfig.json
├── package.json
├── components.json                        # Shadcn/ui config
└── .env.local                             # Local environment variables (gitignored)
```

### Naming Conventions

- **Files**: `kebab-case.ts` / `kebab-case.tsx` (all lowercase, hyphens)
- **Components**: `PascalCase` export, `kebab-case` filename. Example: `export function ReviewCard()` in `review-card.tsx`
- **Hooks**: `use-kebab-case.ts` filename, `useCamelCase` export. Example: `export function useDebounce()` in `use-debounce.ts`
- **Server Actions**: `kebab-case-actions.ts` filename, `camelCase` export. Example: `export async function createReview()` in `review-actions.ts`
- **Types**: `PascalCase` for interfaces/types. `UPPER_SNAKE` for enum-like constants.
- **Supabase tables**: `snake_case` (PostgreSQL convention)
- **CSS variables**: `--kebab-case`

### Import Aliases

Configure in `tsconfig.json`:
```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@/features/*": ["./src/features/*"],
      "@/shared/*": ["./src/shared/*"]
    }
  }
}
```

Usage: `import { ReviewCard } from "@/features/review/components/review-card"`

---

## 2. Interface Contracts

### 2.1 Server Actions

Server Actions are the primary mutation interface. They run on the server, have access to
cookies/session, and return typed results. Every Server Action follows this pattern:

```typescript
// Return type for all Server Actions (defined in src/shared/types/common.ts)
import type { ActionResult } from "@/shared/types/common";

type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };
```

#### Auth Actions (`features/auth/actions/auth-actions.ts`)

```typescript
"use server";

export async function signInWithEmail(
  email: string,
  password: string
): Promise<ActionResult<{ userId: string }>>;

export async function signUpWithEmail(
  email: string,
  password: string,
  username: string,
  displayName: string
): Promise<ActionResult<{ userId: string }>>;

export async function signOut(): Promise<ActionResult>;

// OAuth is handled client-side via supabase.auth.signInWithOAuth()
// No Server Action needed for OAuth initiation.
```

#### Profile Actions (`features/profile/actions/profile-actions.ts`)

```typescript
"use server";

export async function updateProfile(data: {
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  headerUrl?: string;
  themeColor?: string;
}): Promise<ActionResult<ProfileRow>>;

export async function updateProfileGrid(
  items: Array<{ position: number; type: GridItemType; content: JsonValue }>
): Promise<ActionResult>;

export async function followUser(targetUserId: string): Promise<ActionResult>;
export async function unfollowUser(targetUserId: string): Promise<ActionResult>;
```

#### Review Actions (`features/review/actions/review-actions.ts`)

```typescript
"use server";

export async function createReview(data: {
  itemId: number;
  overallScore: number;          // 0.5 to 5.0, step 0.5
  title: string;
  body?: string;
  photoUrls?: string[];
  dimensionRatings: Array<{ dimension: string; score: number }>;
}): Promise<ActionResult<{ reviewId: number }>>;

export async function updateReview(
  reviewId: number,
  data: {
    overallScore?: number;
    title?: string;
    body?: string;
    photoUrls?: string[];
    dimensionRatings?: Array<{ dimension: string; score: number }>;
  }
): Promise<ActionResult>;

export async function deleteReview(reviewId: number): Promise<ActionResult>;
```

### 2.2 Supabase Query Functions

Query functions are called from Server Components (RSC) or from client components.
They return typed data matching the database schema.

#### Profile Queries (`features/profile/lib/profile-queries.ts`)

```typescript
import { createServerClient } from "@/shared/lib/supabase/server";

export async function getProfileByUsername(
  username: string
): Promise<ProfileWithStats | null>;
// Returns: profile row + reviewCount, followerCount, followingCount

export async function getProfileGrid(
  profileId: string
): Promise<ProfileGridItem[]>;

export async function getIsFollowing(
  currentUserId: string,
  targetUserId: string
): Promise<boolean>;
```

#### Feed Queries (`features/feed/lib/feed-queries.ts`)

```typescript
export async function getFeedForUser(
  userId: string,
  cursor?: string,   // ISO date string of last fetched item's created_at
  limit?: number     // default PAGE_SIZES.feed (20)
): Promise<{ items: FeedItem[]; nextCursor: string | null }>;
// Feed algorithm:
//   1. Over-fetch from reviews table (limit * 3) ordered by created_at DESC
//   2. If cursor provided, only fetch reviews with created_at < cursor
//   3. Look up taste similarity + follow relationships for each author
//   4. Score each review: similarityFactor * followBoost * recencyDecay + photoBonus
//      - similarityFactor: 0.5 to 1.5 (maps correlation -1..1)
//      - followBoost: 3.0x for followed authors, 1.0x otherwise
//      - recencyDecay: exponential with 48h half-life
//      - photoBonus: +0.1 for reviews with photos
//   5. Sort by score DESC, return top `limit` items
//   6. nextCursor = oldest created_at from the ENTIRE over-fetched set
//      (ensures items beyond the score cut-off aren't permanently lost)
//
// IMPORTANT: The feed store's setItems() resets nextCursor to null, which
// correctly invalidates stale pagination state on refresh.
//
// See docs/research/feed_pagination_strategy.md for research on improving
// cursor strategy with composite (score, createdAt, reviewId) keys.
```

#### Search Queries (`features/search/lib/search-queries.ts`)

```typescript
export async function searchItems(
  query: string,
  options?: {
    searchType?: "auto" | "prefix" | "fulltext";
    category?: string;    // passed as filter_category to RPC (server-side filtering)
    limit?: number;       // default DEFAULT_PAGE_SIZE (20)
  }
): Promise<SearchResult[]>;
// Calls supabase.rpc("search_items_hybrid", { query, search_type, limit_count, filter_category })
// Category filtering happens IN the RPC (migration 005), NOT client-side.
// This ensures the limit applies AFTER category filtering, returning the correct
// number of results for the requested category.
```

#### Taste Queries (`features/taste/lib/taste-queries.ts`)

```typescript
export async function getTasteProfile(
  userId: string
): Promise<TasteProfile>;
// Returns: per-category average scores, total reviews, top categories

export async function getVibeMatch(
  userAId: string,
  userBId: string
): Promise<VibeMatch>;
// Reads from user_taste_similarities materialized view.
// Returns: overall correlation, per-category breakdowns, shared review count.

export async function getSimilarUsers(
  userId: string,
  limit?: number
): Promise<Array<{ profile: ProfileRow; matchPercent: number }>>;
// Reads from user_taste_similarities matview, joins with profiles.
```

#### Item Queries (`features/item/lib/item-queries.ts`)

```typescript
export async function getItemById(id: number): Promise<ItemWithStats | null>;
// Returns: item row + averageScore, reviewCount, ratingDistribution

export async function getItemReviews(
  itemId: number,
  cursor?: string,
  limit?: number
): Promise<{ reviews: ReviewWithAuthor[]; nextCursor: string | null }>;

export async function getRatingDistribution(
  itemId: number
): Promise<Array<{ dimension: string; average: number; count: number }>>;
```

### 2.3 API Route Handlers

Only one API route exists — for cron-triggered taste refresh:

```typescript
// src/app/api/cron/refresh-taste/route.ts
export async function GET(request: Request): Promise<Response>;
// Verifies cron secret header, then calls:
//   REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities;
//   REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category;
// Returns: { success: boolean, refreshedAt: string }
// Protected by CRON_SECRET environment variable.
```

### 2.4 Component Prop Interfaces

#### TasteRadar (`features/taste/components/taste-radar.tsx`)

```typescript
interface TasteRadarProps {
  data: Array<{ category: string; score: number }>;  // score 0-100
  size?: "sm" | "md" | "lg";    // sm=200px, md=300px, lg=400px height
  animate?: boolean;             // default true
  className?: string;
}

export function TasteRadar(props: TasteRadarProps): JSX.Element;
// Uses: Recharts RadarChart with ResponsiveContainer
// Dark theme: reads CSS variables for stroke/fill colors
```

#### VibeMatchRing (`features/taste/components/vibe-match-ring.tsx`)

```typescript
interface VibeMatchRingProps {
  percentage: number;            // 0-100
  size?: number;                 // px, default 120
  strokeWidth?: number;          // px, default 8
  animate?: boolean;             // default true
  className?: string;
}

export function VibeMatchRing(props: VibeMatchRingProps): JSX.Element;
// Uses: react-circular-progressbar with theme-aware colors
```

#### RatingDistribution (`features/item/components/rating-distribution.tsx`)

```typescript
interface RatingDistributionProps {
  data: Array<{ dimension: string; average: number; count: number }>;
  maxScore?: number;             // default 5.0
  className?: string;
}

export function RatingDistribution(props: RatingDistributionProps): JSX.Element;
// Uses: Recharts BarChart with layout="vertical"
```

#### StarRating (`features/review/components/star-rating.tsx`)

```typescript
interface StarRatingProps {
  value: number;                 // 0-5, step 0.5
  onChange: (value: number) => void;
  size?: "sm" | "md" | "lg";    // sm=16px, md=24px, lg=32px
  disabled?: boolean;
}

export function StarRating(props: StarRatingProps): JSX.Element;
// Interactive: click/tap to set rating, supports half-stars.
// Triggers confetti burst on 5-star rating via celebrations domain.
```

#### GridBuilder (`features/profile/components/grid-builder.tsx`)

```typescript
interface GridBuilderProps {
  initialItems: ProfileGridItem[];
  onSave: (items: ProfileGridItem[]) => Promise<void>;
}

export function GridBuilder(props: GridBuilderProps): JSX.Element;
// Uses: @dnd-kit/core + @dnd-kit/sortable for drag-and-drop reordering.
// Grid is a responsive CSS Grid: 3 columns on mobile, 4 on tablet, 6 on desktop.
// Items can be: "review" (pinned review), "photo", "text_block", "embed".
```

#### AnimatedNumber (`features/taste/components/animated-number.tsx`)

```typescript
interface AnimatedNumberProps {
  value: number;
  duration?: number;             // seconds, default 1.0
  decimals?: number;             // decimal places, default 0
  prefix?: string;               // e.g., "$"
  suffix?: string;               // e.g., "%"
  className?: string;
}

export function AnimatedNumber(props: AnimatedNumberProps): JSX.Element;
// Uses: framer-motion useSpring for smooth number counting animation.
// Animates from 0 to value on mount, re-animates when value changes.
```

#### TasteDnaOrb (`features/taste/components/taste-dna-orb.tsx`)

```typescript
interface TasteDnaOrbProps {
  tasteProfile: TasteProfile;
  size?: number;                 // px, default 300
  interactive?: boolean;         // allow rotation via drag, default true
  className?: string;
}

export function TasteDnaOrb(props: TasteDnaOrbProps): JSX.Element;
// Uses: @react-three/fiber + @react-three/drei
// Renders a glowing sphere with color bands derived from taste category scores.
// Each category maps to a color band on the orb surface.
// Lazy loaded via next/dynamic with ssr: false.
// Wrapped in Suspense with a skeleton fallback.
```

---

## 3. Shared Types / Models

All types live in `src/shared/types/`. Feature-specific types live in each feature's `types.ts`.

### 3.1 Database Row Types (`src/shared/types/database.ts`)

These types mirror the Supabase database schema exactly. They are the "raw" shapes
returned by Supabase queries before any transformation.

```typescript
// ─── Profiles ────────────────────────────────────────
export interface ProfileRow {
  id: string;                    // uuid, references auth.users
  username: string;
  display_name: string | null;
  bio: string | null;
  avatar_url: string | null;
  header_url: string | null;
  theme_color: string | null;    // hex color, e.g. "#6366F1"
  created_at: string;            // ISO 8601
  updated_at: string;            // ISO 8601
}

// ─── Categories ──────────────────────────────────────
export interface CategoryRow {
  id: number;
  name: string;                  // "Music", "Movies", "Restaurants", etc.
  slug: string;                  // "music", "movies", "restaurants"
  icon: string;                  // Lucide icon name, e.g. "music"
  rating_dimensions: string[];   // ["production", "lyrics", "vibe"] for music
  created_at: string;
}

// ─── Items ───────────────────────────────────────────
export interface ItemRow {
  id: number;
  name: string;
  description: string | null;
  category_id: number;
  image_url: string | null;
  external_id: string | null;    // Spotify ID, TMDB ID, Google Places ID
  metadata: Record<string, unknown> | null;  // Category-specific metadata
  created_at: string;
  created_by: string | null;     // uuid
}

// ─── Reviews ─────────────────────────────────────────
export interface ReviewRow {
  id: number;
  user_id: string;               // uuid
  item_id: number;
  overall_score: number;         // 0.5 to 5.0, step 0.5
  title: string;
  body: string | null;
  photo_urls: string[];          // Supabase Storage public URLs
  created_at: string;
  updated_at: string;
}

// ─── Review Ratings ──────────────────────────────────
export interface ReviewRatingRow {
  id: number;
  review_id: number;
  dimension: string;             // "flavor", "ambiance", "production", etc.
  score: number;                 // 0.5 to 5.0, step 0.5
}

// ─── Follows ─────────────────────────────────────────
export interface FollowRow {
  follower_id: string;           // uuid
  following_id: string;          // uuid
  created_at: string;
}

// ─── Profile Grid ────────────────────────────────────
export type GridItemType = "review" | "photo" | "text_block" | "embed";

export interface ProfileGridItemRow {
  id: number;
  profile_id: string;            // uuid
  position: number;              // 0-indexed grid position
  type: GridItemType;
  content: JsonValue;            // Type-specific content (see GridItemContent)
  created_at: string;
}

// ─── Taste Similarity (Materialized View) ────────────
export interface TasteSimilarityRow {
  user_a: string;                // uuid
  user_b: string;                // uuid
  correlation: number;           // -1.0 to 1.0
  shared_ratings: number;
  computed_at: string;
}

export interface TasteSimilarityCategoryRow {
  user_a: string;
  user_b: string;
  category: string;
  correlation: number;
  shared_ratings: number;
  computed_at: string;
}

// ─── Utility ─────────────────────────────────────────
export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };
```

### 3.2 Application Types (`src/shared/types/common.ts`)

These are the "clean" types used throughout the application after boundary transformations.

```typescript
// ─── Transformed / Enriched Types ────────────────────

/** Profile with computed stats, used for profile page display */
export interface ProfileWithStats {
  id: string;
  username: string;
  displayName: string;           // Fallback to username if null in DB
  bio: string;                   // Fallback to "" if null
  avatarUrl: string | null;
  headerUrl: string | null;
  themeColor: string;            // Fallback to DEFAULT_THEME_COLOR
  reviewCount: number;
  followerCount: number;
  followingCount: number;
  createdAt: Date;
}

/** Minimal profile info for embedding in other types */
export interface ProfileSummary {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
}

/** Review with author profile and item info, used in feeds and lists */
export interface ReviewWithAuthor {
  id: number;
  author: ProfileSummary;        // Uses ProfileSummary, not inline type
  item: {
    id: number;
    name: string;
    categorySlug: string;
    imageUrl: string | null;
  };
  overallScore: number;
  title: string;
  body: string;                  // Fallback to ""
  photoUrls: string[];
  dimensionRatings: Array<{ dimension: string; score: number }>;
  createdAt: Date;
}

/** Feed item: a review annotated with vibe match percentage */
export interface FeedItem {
  review: ReviewWithAuthor;
  vibeMatchPercent: number;      // 0-100, derived from correlation
}

/** Item with aggregated stats */
export interface ItemWithStats {
  id: number;
  name: string;
  description: string;           // Fallback to ""
  category: {
    id: number;
    name: string;
    slug: string;
    icon: string;
    ratingDimensions: string[];
  };
  imageUrl: string | null;
  averageScore: number;          // Computed from reviews
  reviewCount: number;
}

/** Taste profile for a user — drives the radar chart */
export interface TasteProfile {
  userId: string;
  categories: Array<{
    slug: string;
    name: string;
    averageScore: number;        // 0-100 (normalized from 0.5-5.0 scale)
    reviewCount: number;
  }>;
  totalReviews: number;
  topCategory: string | null;    // slug of most-reviewed category
}

/** Vibe match between two users */
export interface VibeMatch {
  userAId: string;
  userBId: string;
  overallPercent: number;        // 0-100 (correlation mapped to 0-100)
  sharedRatings: number;
  categoryBreakdown: Array<{
    category: string;
    percent: number;
    sharedCount: number;
  }>;
}

/** Search result from hybrid search */
export interface SearchResult {
  id: number;
  name: string;
  description: string;
  categorySlug: string;
  imageUrl: string | null;
  score: number;                 // relevance score
  matchType: "prefix" | "fulltext";
}

/** Profile grid item for display */
export interface ProfileGridItem {
  id: number;
  position: number;
  type: GridItemType;
  content: GridItemContent;
}

/** Discriminated union for grid item content */
export type GridItemContent =
  | { type: "review"; reviewId: number; review?: ReviewWithAuthor }
  | { type: "photo"; url: string; caption?: string }
  | { type: "text_block"; text: string; style?: "quote" | "heading" | "body" }
  | { type: "embed"; provider: "spotify" | "youtube"; embedUrl: string };

// ─── Action Result Type ──────────────────────────────

/** Standard return type for all Server Actions */
export type ActionResult<T = void> =
  | { success: true; data: T }
  | { success: false; error: string };

// ─── Constants ───────────────────────────────────────

export const RATING_MIN = 0.5;
export const RATING_MAX = 5.0;
export const RATING_STEP = 0.5;
export const DEFAULT_THEME_COLOR = "#6366F1";
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_REVIEW_PHOTOS = 4;
export const MAX_BIO_LENGTH = 300;
export const MAX_REVIEW_TITLE_LENGTH = 120;
export const MAX_REVIEW_BODY_LENGTH = 2000;
export const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,20}$/;

// Grid configuration
export const GRID_COLUMNS_MOBILE = 2;
export const GRID_COLUMNS_TABLET = 3;
export const GRID_COLUMNS_DESKTOP = 4;
export const MAX_GRID_ITEMS = 12;

// Image compression presets
export const IMAGE_PRESETS = {
  avatar: { maxSizeMB: 0.3, maxWidthOrHeight: 512, fileType: "image/webp" },
  header: { maxSizeMB: 0.8, maxWidthOrHeight: 1920, fileType: "image/webp" },
  reviewPhoto: { maxSizeMB: 1.0, maxWidthOrHeight: 2048, fileType: "image/webp" },
} as const;

// Vibe match thresholds (used by UI to pick vibe-low/medium/high/perfect colors)
export const VIBE_THRESHOLDS = {
  low: 30,       // 0-30%
  medium: 60,    // 30-60%
  high: 85,      // 60-85%
  // 85-100% = perfect
} as const;
```

---

## 4. Configuration Patterns

### 4.1 Environment Variables (`src/shared/config/env.ts`)

```typescript
// Every env var is validated at build/startup time. If any required var
// is missing, the app throws immediately with a clear error message.

export const env = {
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  SUPABASE_SERVICE_ROLE_KEY: requireServerEnv("SUPABASE_SERVICE_ROLE_KEY"),

  // Cron
  CRON_SECRET: requireServerEnv("CRON_SECRET"),

  // App
  NEXT_PUBLIC_APP_URL: requireEnv("NEXT_PUBLIC_APP_URL"),
} as const;

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing environment variable: ${key}`);
  return value;
}

function requireServerEnv(key: string): string {
  if (typeof window !== "undefined") {
    throw new Error(`Server-only env var accessed on client: ${key}`);
  }
  return requireEnv(key);
}
```

### 4.2 App Constants (`src/shared/lib/constants.ts`)

```typescript
// Page sizes — use these instead of hardcoded numbers
export const PAGE_SIZES = { default: 20, max: 100, feed: 20, reviews: 10, discovery: 12 };

// Debounce durations (ms)
export const DEBOUNCE = { search: 200, save: 500, scroll: 100 };

// Supabase Storage bucket names
export const STORAGE_BUCKETS = { avatars: "avatars", reviewPhotos: "review-photos" };

// Seed categories (8 categories with rating dimensions)
export const SEED_CATEGORIES = [ ... ]; // music, movies, restaurants, books, parks, games, tv-shows, podcasts

// Category slug → Tailwind color family mapping
export const CATEGORY_COLORS: Record<string, string> = { music: "violet", movies: "blue", ... };

// Starter tags per category (for review tagging UX)
export const STARTER_TAGS: Record<string, string[]> = { ... };

// Vibe match descriptive words (grouped by quality)
export const VIBE_WORDS = { perfect: [...], high: [...], medium: [...], low: [...] };
```

### 4.3 `.env.local` Template

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Cron secret for taste refresh endpoint
CRON_SECRET=generate-a-random-secret-here

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4.3 Tailwind Configuration (`tailwind.config.ts`)

```typescript
import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-satoshi)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      colors: {
        // All semantic colors reference CSS custom properties.
        // NEVER use raw hex values in component code — always use these tokens.
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        // Feature-specific tokens
        chart: {
          primary: "hsl(var(--chart-primary))",
          secondary: "hsl(var(--chart-secondary))",
          stroke: "hsl(var(--chart-stroke))",
          fill: "hsl(var(--chart-fill))",
        },
        vibe: {
          low: "hsl(var(--vibe-low))",          // 0-30% match
          medium: "hsl(var(--vibe-medium))",     // 30-60% match
          high: "hsl(var(--vibe-high))",         // 60-85% match
          perfect: "hsl(var(--vibe-perfect))",   // 85-100% match
        },
        star: "hsl(var(--star))",                // Star rating color
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      animation: {
        "fade-in": "fade-in 0.3s ease-out",
        "slide-up": "slide-up 0.4s cubic-bezier(0.16, 1, 0.3, 1)",
        "scale-in": "scale-in 0.2s ease-out",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "slide-up": {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.95)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px hsl(var(--primary) / 0.3)" },
          "50%": { boxShadow: "0 0 40px hsl(var(--primary) / 0.6)" },
        },
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
```

### 4.4 Shadcn/ui Configuration (`components.json`)

```json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "new-york",
  "rsc": true,
  "tsx": true,
  "tailwind": {
    "config": "tailwind.config.ts",
    "css": "src/app/globals.css",
    "baseColor": "zinc",
    "cssVariables": true,
    "prefix": ""
  },
  "aliases": {
    "components": "@/shared/ui",
    "utils": "@/shared/lib/utils",
    "ui": "@/shared/ui",
    "lib": "@/shared/lib",
    "hooks": "@/shared/hooks"
  }
}
```

---

## 5. Integration Points

### 5.1 Domain Dependency Graph

```
shared/          ← Every domain depends on shared. No domain depends on another domain.
  ├── types/     ← All domains import shared types
  ├── lib/       ← All domains use Supabase client, utils
  ├── stores/    ← Client components read/write stores
  └── ui/        ← All domains use shared UI components

features/auth       → shared (writes auth-store)
features/profile    → shared (reads auth-store, writes editor-store)
features/review     → shared (reads auth-store)
features/feed       → shared (reads auth-store, writes feed-store)
features/taste      → shared
features/search     → shared
features/item       → shared
features/discovery  → shared
features/celebrations → shared (pure utility, no store access)
```

**Critical rule**: Feature domains NEVER import from each other directly. If domain A
needs a component from domain B, one of these patterns applies:

1. **The component belongs in `shared/`** — move it there.
2. **The page composes components from multiple domains** — the page file in `src/app/` imports from both domains. Pages are the integration layer.
3. **Types are shared** — they go in `shared/types/`.

### 5.2 Page Composition Pattern

Pages in `src/app/` are the only place where multiple domains meet. Example:

```typescript
// src/app/(app)/profile/[username]/page.tsx
// This page composes components from profile, taste, review, and celebrations domains.

import { ProfileHeader } from "@/features/profile/components/profile-header";
import { ProfileGrid } from "@/features/profile/components/profile-grid";
import { TasteRadar } from "@/features/taste/components/taste-radar";
import { TasteDnaOrb } from "@/features/taste/components/taste-dna-orb";
import { VibeMatchRing } from "@/features/taste/components/vibe-match-ring";
import { ReviewCard } from "@/features/review/components/review-card";
import { getProfileByUsername } from "@/features/profile/lib/profile-queries";
import { getTasteProfile } from "@/features/taste/lib/taste-queries";

export default async function ProfilePage({ params }: { params: { username: string } }) {
  const [profile, tasteProfile] = await Promise.all([
    getProfileByUsername(params.username),
    getTasteProfile(/* resolved user ID */),
  ]);
  // ... render page composing all domain components
}
```

### 5.3 Supabase Client Usage Rules

| Context | Client | Import |
|---------|--------|--------|
| Server Component (RSC) | `createServerClient()` | `@/shared/lib/supabase/server` |
| Server Action | `createServerClient()` | `@/shared/lib/supabase/server` |
| Route Handler | `createServerClient()` | `@/shared/lib/supabase/server` |
| Middleware | `createMiddlewareClient()` | `@/shared/lib/supabase/middleware` |
| Client Component | `createBrowserClient()` | `@/shared/lib/supabase/client` |

**Never import the server client in a client component.** The server client uses
`cookies()` from `next/headers` which is server-only.

### 5.4 Authentication Flow

```
1. User visits any (app) route
2. middleware.ts runs:
   a. Reads session from cookies via Supabase middleware client
   b. If no session → redirect to /login
   c. If session → refresh token if needed, continue
3. (app)/layout.tsx:
   a. Server-side: fetch user profile from Supabase
   b. Pass to client-side AuthProvider which initializes auth-store
4. All (app) pages can read auth-store for current user
```

### 5.5 Image Upload Flow

```
1. User selects image file in avatar-upload.tsx or header-upload.tsx
2. react-easy-crop opens crop dialog (1:1 for avatar, 3:1 for header)
3. User adjusts crop, clicks confirm
4. getCroppedImage() extracts cropped region as blob
5. browser-image-compression compresses to WebP:
   - Avatar: max 300KB, max 512x512
   - Header: max 800KB, max 1920px width
   - Review photo: max 1MB, max 2048px
6. Upload compressed blob to Supabase Storage:
   - Bucket: "avatars" for profile images, "review-photos" for review images
   - Path: {user_id}/{timestamp}.webp
7. Get public URL from Supabase Storage
8. Save URL to profile/review via Server Action
```

### 5.6 Feed Pagination Flow

The feed uses an **over-fetch, score, and re-rank** pattern. This is the most complex
data flow in the application, so understanding it prevents pagination bugs.

```
1. Client calls getFeedForUser(userId, cursor?)
2. Query: SELECT reviews WHERE created_at < cursor ORDER BY created_at DESC LIMIT 60
   (over-fetches 3x the page size)
3. Parallel lookups: taste similarities, follow relationships, viewer ratings
4. Score each review:
   score = similarityFactor * followBoost * recencyDecay + photoBonus
5. Sort by score DESC, take top 20 (page size)
6. nextCursor = oldest created_at from ALL 60 fetched items
   (not just the 20 returned — ensures items beyond score cut-off aren't lost)
7. Return { items: FeedItem[20], nextCursor: string | null }
```

**Critical invariants**:
- `setItems()` in feed-store resets `nextCursor` to null. This ensures pull-to-refresh
  fully resets pagination state. A stale cursor after refresh would cause the next
  `appendItems` call to fetch from an invalid position.
- `appendItems()` is the ONLY method that sets a non-null `nextCursor`.
- When `nextCursor` is null, the feed list component disables infinite scroll.

**Known limitation**: The current cursor is a `created_at` timestamp string. When scores
are volatile (e.g., new follow changes boost values), items near page boundaries may
shift between pages. See `docs/research/feed_pagination_strategy.md` for the recommended
composite cursor improvement.

### 5.7 Search with Category Filtering

Search uses a PostgreSQL RPC function that handles BOTH text matching and category
filtering server-side. This is critical: the `filter_category` parameter is applied
in the SQL WHERE clause BEFORE the LIMIT, ensuring the correct number of results.

```
1. Client calls searchItems(query, { category?: "music", limit?: 20 })
2. RPC call: search_items_hybrid(query, search_type, limit_count, filter_category)
3. If filter_category is provided:
   WHERE (text match conditions) AND c.slug = filter_category
   LIMIT limit_count
   → Returns up to limit_count items, ALL matching the category
4. If filter_category is NULL:
   WHERE (text match conditions)
   LIMIT limit_count
   → Returns up to limit_count items across all categories
```

**Never filter by category client-side after the RPC call.** The limit would be
applied to the wrong set (all categories), producing too few results for the
requested category.

### 5.8 Taste Similarity Computation

```
1. User posts a review → review-actions.ts → insert into reviews + review_ratings
2. No immediate similarity recomputation (too expensive)
3. pg_cron runs nightly at 2 AM UTC:
   - REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities
   - REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category
4. Additionally, the cron API route /api/cron/refresh-taste can be triggered
   by an external cron service (Vercel Cron, etc.) for more frequent refreshes
5. Feed queries join against user_taste_similarities to rank content
6. Profile pages query matview for vibe match percentage
```

---

## 6. Dependency List

### Production Dependencies

```json
{
  "next": "14.2.x",
  "react": "18.3.x",
  "react-dom": "18.3.x",
  "typescript": "5.4.x",

  "tailwindcss": "3.4.x",
  "tailwindcss-animate": "1.0.x",
  "@tailwindcss/typography": "0.5.x",
  "class-variance-authority": "0.7.x",
  "clsx": "2.x",
  "tailwind-merge": "2.x",

  "framer-motion": "11.x",

  "@supabase/supabase-js": "2.x",
  "@supabase/ssr": "0.x",

  "zustand": "4.5.x",

  "@dnd-kit/core": "6.x",
  "@dnd-kit/sortable": "8.x",
  "@dnd-kit/utilities": "3.x",

  "recharts": "2.12.x",
  "react-circular-progressbar": "2.x",

  "three": "0.164.x",
  "@react-three/fiber": "8.x",
  "@react-three/drei": "9.x",

  "canvas-confetti": "1.9.x",
  "react-canvas-confetti": "2.x",
  "partycles": "1.x",

  "browser-image-compression": "2.x",
  "react-easy-crop": "5.x",

  "fuse.js": "7.x",

  "lucide-react": "0.x",

  "@radix-ui/react-avatar": "1.x",
  "@radix-ui/react-dialog": "1.x",
  "@radix-ui/react-dropdown-menu": "2.x",
  "@radix-ui/react-label": "2.x",
  "@radix-ui/react-scroll-area": "1.x",
  "@radix-ui/react-select": "2.x",
  "@radix-ui/react-separator": "1.x",
  "@radix-ui/react-slider": "1.x",
  "@radix-ui/react-slot": "1.x",
  "@radix-ui/react-tabs": "1.x",
  "@radix-ui/react-toast": "1.x",
  "@radix-ui/react-tooltip": "1.x",

  "date-fns": "3.x",
  "sonner": "1.x"
}
```

### Dev Dependencies

```json
{
  "@types/react": "18.x",
  "@types/react-dom": "18.x",
  "@types/node": "20.x",
  "@types/three": "0.164.x",
  "eslint": "8.x",
  "eslint-config-next": "14.x",
  "prettier": "3.x",
  "prettier-plugin-tailwindcss": "0.5.x",
  "postcss": "8.x",
  "autoprefixer": "10.x"
}
```

---

## 7. Data Boundary Contracts

Every boundary where external data enters the system has a defined adapter.
Downstream code never handles nullable/missing fields — the boundary does.

### 7.1 Supabase → Application Boundary

**Location**: Each feature's `lib/*-queries.ts` file is the boundary.

**Pattern**: Query functions receive raw Supabase rows and transform them into
application types before returning.

```typescript
// Example: features/profile/lib/profile-queries.ts

import type { ProfileRow } from "@/shared/types/database";
import type { ProfileWithStats } from "@/shared/types/common";
import { DEFAULT_THEME_COLOR } from "@/shared/types/common";

/** Transform raw DB row to clean application type */
function toProfileWithStats(
  row: ProfileRow,
  stats: { reviews: number; followers: number; following: number }
): ProfileWithStats {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name ?? row.username,    // fallback
    bio: row.bio ?? "",                                // fallback
    avatarUrl: row.avatar_url,                         // null is valid (show initials)
    headerUrl: row.header_url,                         // null is valid (show gradient)
    themeColor: row.theme_color ?? DEFAULT_THEME_COLOR, // fallback
    reviewCount: stats.reviews,
    followerCount: stats.followers,
    followingCount: stats.following,
    createdAt: new Date(row.created_at),               // string → Date
  };
}
```

**Required transforms at every query boundary**:

| Raw Field | Type in DB | Cleaned Type | Fallback |
|-----------|-----------|--------------|----------|
| `display_name` | `text \| null` | `string` | → `username` |
| `bio` | `text \| null` | `string` | → `""` |
| `body` (review) | `text \| null` | `string` | → `""` |
| `description` (item) | `text \| null` | `string` | → `""` |
| `theme_color` | `text \| null` | `string` | → `DEFAULT_THEME_COLOR` |
| `photo_urls` | `text[] \| null` | `string[]` | → `[]` |
| `metadata` | `jsonb \| null` | `Record<string, unknown>` | → `{}` |
| `rating_dimensions` | `jsonb \| null` | `string[]` | → `[]` |
| `created_at` | `text` (ISO) | `Date` | → `new Date(value)` |
| `correlation` | `numeric` | `number` (0-100) | → `Math.round((corr + 1) / 2 * 100)` |

**Correlation to percentage mapping**:
Pearson correlation ranges from -1.0 to 1.0. For UI display, map to 0-100%:
```typescript
function correlationToPercent(correlation: number): number {
  // -1.0 → 0%, 0.0 → 50%, 1.0 → 100%
  return Math.round(((correlation + 1) / 2) * 100);
}
```

### 7.2 Supabase Auth → Application Boundary

**Location**: `src/shared/stores/auth-store.ts` and `src/middleware.ts`

Supabase Auth returns a `User` object with these fields:
```typescript
// Raw Supabase Auth User (partial)
{
  id: string;
  email?: string;
  user_metadata: {
    full_name?: string;
    avatar_url?: string;   // Only from OAuth providers
    [key: string]: unknown;
  };
}
```

**Transform**: After auth, immediately fetch the `profiles` row to get the
canonical username, displayName, and avatarUrl. Never use `user_metadata`
as the source of truth for profile data — it's only used during initial registration
to seed the profile.

### 7.3 Supabase Storage → Application Boundary

**Location**: `features/profile/lib/image-processing.ts`

Supabase Storage `upload()` returns:
```typescript
{ data: { path: string } | null; error: StorageError | null }
```

**Transform**: Convert the `path` to a full public URL:
```typescript
function storagePathToUrl(bucket: string, path: string): string {
  return `${env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
```

### 7.4 User Input → Application Boundary

**Location**: Each feature's Server Actions and form components.

All user input is validated before reaching the database:

| Input | Validation |
|-------|------------|
| `username` | Match `USERNAME_PATTERN` (`/^[a-zA-Z0-9_]{3,20}$/`), unique check |
| `email` | Valid email format (delegated to Supabase Auth) |
| `overallScore` | Number, 0.5-5.0, step 0.5 |
| `title` (review) | String, 1-120 chars, trimmed |
| `body` (review) | String, 0-2000 chars, trimmed |
| `bio` | String, 0-300 chars, trimmed |
| `themeColor` | Valid hex color (`/^#[0-9A-Fa-f]{6}$/`) |
| `photoUrls` | Array of strings, max 4 items, each must be a valid Supabase Storage URL |
| `position` (grid) | Integer, 0 to MAX_GRID_ITEMS-1 |

Server Actions validate input and return `ActionResult` with clear error messages.
Client-side validation is a convenience for UX — server-side validation is the authority.

---

## 8. State Ownership Map

Every piece of mutable state has exactly ONE owner. No data is duplicated across stores.

### 8.1 Zustand Stores

| Store | Owns | Consumers | Persistence |
|-------|------|-----------|-------------|
| `auth-store` | Current user session, user profile (ProfileWithStats) | Every authenticated component | None (hydrated from server on page load) |
| `ui-store` | Theme mode (light/dark), mobile nav open state, notification count | App shell, nav, theme provider | `theme` persisted to localStorage |
| `feed-store` | Feed scroll position, cached feed items (for back-navigation) | Feed page | None (ephemeral) |
| `editor-store` | Profile grid editor state: items being dragged, unsaved positions, dirty flag | Grid builder page only | None (ephemeral) |

### 8.2 Store Interfaces

```typescript
// ─── auth-store.ts ───────────────────────────────────
interface AuthState {
  user: ProfileWithStats | null;
  isLoading: boolean;
  setUser: (user: ProfileWithStats | null) => void;
  setLoading: (loading: boolean) => void;
  clear: () => void;
}
// Owner of: who the current user is.
// Written by: auth actions, session refresh.
// Read by: any component needing current user info.

// ─── ui-store.ts ─────────────────────────────────────
interface UiState {
  theme: "light" | "dark" | "system";
  mobileNavOpen: boolean;
  notificationCount: number;
  setTheme: (theme: "light" | "dark" | "system") => void;
  setMobileNavOpen: (open: boolean) => void;
  setNotificationCount: (count: number) => void;
}
// Owner of: UI chrome state.
// Written by: theme toggle, nav interactions, notification polling.
// Read by: app shell, nav bar.

// ─── feed-store.ts ───────────────────────────────────
interface FeedState {
  items: FeedItem[];
  scrollY: number;
  nextCursor: string | null;
  setItems: (items: FeedItem[]) => void;
  appendItems: (items: FeedItem[], cursor: string | null) => void;
  setScrollY: (y: number) => void;
  clear: () => void;
}
// Owner of: feed view state (for preserving position on back-navigation).
// Written by: feed page.
// Read by: feed page.
//
// IMPORTANT: setItems() resets BOTH scrollY AND nextCursor to prevent
// stale pagination state after refresh. appendItems() is the ONLY method
// that should set a non-null nextCursor. This prevents inconsistent state
// between the items array and the pagination cursor.

// ─── editor-store.ts ─────────────────────────────────
interface EditorState {
  items: ProfileGridItem[];
  isDirty: boolean;
  activeId: string | null;       // Currently dragged item ID
  setItems: (items: ProfileGridItem[]) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
  addItem: (item: ProfileGridItem) => void;
  removeItem: (position: number) => void;
  setActiveId: (id: string | null) => void;
  reset: (items: ProfileGridItem[]) => void;
}
// Owner of: grid editing state (unsaved draft).
// Written by: grid builder UI.
// Read by: grid builder UI.
// On save: calls profile-actions.updateProfileGrid() then reset().
```

### 8.3 Server-Side Data Ownership

| Data Domain | Owner | Access Pattern |
|-------------|-------|----------------|
| User profiles | `profiles` table (Supabase) | Query via profile-queries.ts |
| Reviews | `reviews` + `review_ratings` tables | Query via review-queries.ts |
| Items | `items` table | Query via item-queries.ts |
| Feed ranking | `user_taste_similarities` matview | Joined in feed-queries.ts |
| Search index | `items.search_text` tsvector + `pg_trgm` index | RPC via search-queries.ts |
| Auth sessions | Supabase Auth (auth.users, auth.sessions) | Via @supabase/ssr |
| File storage | Supabase Storage buckets | Via supabase.storage API |

### 8.4 Data That Is NOT Stored in Zustand

| Data | Reason | How It's Accessed |
|------|--------|-------------------|
| Profile page data | Per-page, fetched by server component | RSC async fetch |
| Item page data | Per-page, fetched by server component | RSC async fetch |
| Search results | Per-interaction, short-lived | Local component state (useState) |
| Review form state | Per-interaction, short-lived | Local component state (useState) |
| Taste profiles | Per-page, fetched by server component | RSC async fetch |
| Vibe match data | Per-page, fetched by server component | RSC async fetch |

**Rule**: If data is only used on one page and doesn't need to survive navigation,
use RSC data fetching or local component state. Zustand is only for data that must
persist across page navigations within the SPA.

---

## 9. Visual & Interaction Design Language

### 9.1 Overall Personality

**Bold, saturated, alive.** Vibe is a social expression platform — not a productivity tool, not a dashboard. Every surface should feel like it has energy. Think: the confidence of Spotify's bold type, the playfulness of Instagram's gradient accents, the density of a music streaming app. White space is used deliberately, not generously — this is an information-rich feed, not a marketing page.

The app defaults to dark mode. Light mode exists but dark is the primary experience.

### 9.2 Color System

All colors are defined as CSS custom properties in HSL format. Components use
Tailwind semantic classes (`text-foreground`, `bg-card`, `border-border`) — NEVER raw
hex values or Tailwind color scale classes like `text-gray-900`.

```css
/* src/app/globals.css */

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* ─── Light Mode ──────────────────────────── */
    --background: 0 0% 98%;           /* Warm off-white #FAFAFA */
    --foreground: 240 10% 10%;        /* Near-black with blue undertone */
    --card: 0 0% 100%;                /* Pure white */
    --card-foreground: 240 10% 10%;
    --popover: 0 0% 100%;
    --popover-foreground: 240 10% 10%;
    --primary: 239 84% 67%;           /* Electric indigo #6366F1 */
    --primary-foreground: 0 0% 100%;
    --secondary: 240 5% 96%;          /* Light gray surface */
    --secondary-foreground: 240 6% 25%;
    --accent: 347 77% 50%;            /* Hot rose #E11D48 */
    --accent-foreground: 0 0% 100%;
    --destructive: 0 84% 60%;
    --destructive-foreground: 0 0% 100%;
    --success: 160 84% 39%;           /* Emerald #10B981 */
    --success-foreground: 0 0% 100%;
    --muted: 240 5% 96%;
    --muted-foreground: 240 4% 46%;
    --border: 240 6% 90%;
    --input: 240 6% 90%;
    --ring: 239 84% 67%;

    /* ─── Feature Tokens ──────────────────────── */
    --star: 43 96% 56%;               /* Amber gold #F59E0B */
    --chart-primary: 239 84% 67%;
    --chart-secondary: 347 77% 50%;
    --chart-stroke: 240 6% 85%;
    --chart-fill: 239 84% 67%;
    --vibe-low: 0 72% 51%;            /* Red */
    --vibe-medium: 25 95% 53%;        /* Orange */
    --vibe-high: 160 84% 39%;         /* Emerald */
    --vibe-perfect: 239 84% 67%;      /* Indigo */

    --radius: 0.75rem;
  }

  .dark {
    /* ─── Dark Mode (PRIMARY EXPERIENCE) ──────── */
    --background: 240 20% 4%;         /* Deep blue-black #0A0A12 */
    --foreground: 0 0% 95%;           /* Off-white #F2F2F2 */
    --card: 240 15% 9%;               /* Elevated surface #151520 */
    --card-foreground: 0 0% 95%;
    --popover: 240 15% 11%;
    --popover-foreground: 0 0% 95%;
    --primary: 239 84% 67%;           /* Electric indigo (same) */
    --primary-foreground: 0 0% 100%;
    --secondary: 240 10% 14%;         /* Dark surface */
    --secondary-foreground: 0 0% 80%;
    --accent: 347 77% 50%;            /* Hot rose (same) */
    --accent-foreground: 0 0% 100%;
    --destructive: 0 72% 51%;
    --destructive-foreground: 0 0% 100%;
    --success: 160 84% 39%;
    --success-foreground: 0 0% 100%;
    --muted: 240 10% 14%;
    --muted-foreground: 240 5% 55%;
    --border: 240 10% 18%;
    --input: 240 10% 18%;
    --ring: 239 84% 67%;

    --star: 43 96% 56%;
    --chart-primary: 239 84% 67%;
    --chart-secondary: 347 77% 50%;
    --chart-stroke: 240 10% 25%;
    --chart-fill: 239 84% 67%;
    --vibe-low: 0 72% 51%;
    --vibe-medium: 25 95% 53%;
    --vibe-high: 160 84% 39%;
    --vibe-perfect: 239 84% 67%;
  }
}
```

**Color philosophy**: The indigo primary is electric and confident — it says "this platform has taste." The rose accent adds warmth and social energy. The dark mode background has a subtle blue undertone that feels like night sky rather than void. Stars are amber gold because that's what stars look like.

### 9.3 Typography

| Role | Font | Weight | Size (mobile / desktop) |
|------|------|--------|------------------------|
| Page headings | Satoshi Variable | 700 (Bold) | 28px / 36px |
| Section headings | Satoshi Variable | 600 (SemiBold) | 20px / 24px |
| Card titles | Satoshi Variable | 600 (SemiBold) | 16px / 18px |
| Body text | Inter Variable | 400 (Regular) | 14px / 16px |
| Body emphasis | Inter Variable | 500 (Medium) | 14px / 16px |
| Captions / meta | Inter Variable | 400 (Regular) | 12px / 13px |
| Stat numbers | Satoshi Variable | 700 (Bold) | 32px / 48px |
| Button labels | Inter Variable | 500 (Medium) | 14px / 14px |

**Spacing rhythm**: Base unit is 4px. Use Tailwind spacing scale exclusively:
`p-1` (4px), `p-2` (8px), `p-3` (12px), `p-4` (16px), `p-6` (24px), `p-8` (32px).
Prefer `gap` on flex/grid containers over margin on children. Information density is
medium — tighter than a marketing site, more spacious than a data dashboard.

### 9.4 Animation & Interaction Philosophy

Interactions should feel **smooth and organic**, like a well-made native app. Not
mechanical/snappy (that's for dev tools), not bouncy/playful (that's for kids' apps).
Every animation should have a reason — either guiding attention, providing feedback,
or maintaining spatial continuity.

**Motion library**: Framer Motion is the ONLY animation library. CSS animations are used
for simple infinite loops only (pulse-glow, skeleton shimmer). Never mix animation
libraries for the same element.

| Interaction | Duration | Easing | Implementation |
|-------------|----------|--------|----------------|
| Page transitions | 300ms | `ease-out` | Framer Motion `AnimatePresence` |
| Card hover lift | 200ms | `ease-out` | `hover:translate-y-[-2px] hover:shadow-lg transition-all duration-200` |
| Button press | 100ms | `ease-in` | Framer Motion `whileTap={{ scale: 0.97 }}` |
| Modal open | 300ms | `spring(0.5, 0.3)` | Framer Motion `initial/animate/exit` |
| Feed item enter | 400ms stagger | `cubic-bezier(0.16, 1, 0.3, 1)` | Framer Motion stagger children |
| Star rating fill | 150ms per star | `ease-out` | CSS transition on fill color |
| Vibe match ring fill | 800ms | `spring` | react-circular-progressbar `pathTransitionDuration` |
| Taste radar draw | 800ms | `ease-in-out` | Recharts `animationDuration` |
| Number count up | 1000ms | `spring` | Framer Motion `useSpring` |
| Confetti burst | 1500ms | physics | canvas-confetti gravity simulation |
| Grid item drag | real-time | none | @dnd-kit transform |

**Gesture handling**: Enable Framer Motion's `drag` gesture on swipeable elements (feed
cards for dismiss, grid items for reorder). Use `dragConstraints` to prevent accidental
drags. On mobile, swipe thresholds should be generous (>50px) to avoid conflicts with
system gestures.

### 9.5 Component Personality

**Cards**: Cards are the primary content container. In dark mode, they float above
the background with a subtle elevation — use `bg-card` (not transparent), with a
1px `border-border` edge. Rounded corners at `rounded-lg` (12px). No drop shadows
in dark mode (the border provides definition). In light mode, use
`shadow-sm hover:shadow-md` for subtle lift.

**Buttons**: Primary buttons use `bg-primary text-primary-foreground` with
`rounded-md` (10px). They feel solid and confident — not pill-shaped (too playful) and
not square (too clinical). Use `font-medium` weight. Destructive actions use
`bg-destructive`. Ghost buttons for secondary actions. All buttons have
`whileTap={{ scale: 0.97 }}` press feedback.

**Inputs**: Inputs use `bg-input border-border rounded-md` with generous padding
(`px-3 py-2`). Focus state: `ring-2 ring-ring` (indigo glow). Placeholder text
uses `text-muted-foreground`.

**Avatars**: Circular, always. Use `rounded-full`. Sizes: `sm` (32px), `md` (40px),
`lg` (64px), `xl` (96px, profile page only). When no avatar image exists, show
initials on a gradient background derived from the user's `themeColor`. Use
`@radix-ui/react-avatar` for loading/fallback states.

**Star ratings**: Stars use `text-star` (amber gold) when filled, `text-muted` when
empty. Half-stars are supported. Interactive stars have a hover preview state. On
5-star rating, trigger a confetti burst from the star's position.

**Vibe match rings**: The ring color varies by match percentage:
- 0-30%: `vibe-low` (red) — low match
- 30-60%: `vibe-medium` (orange) — some overlap
- 60-85%: `vibe-high` (emerald) — strong match
- 85-100%: `vibe-perfect` (indigo) — exceptional match

The percentage number inside the ring uses `font-display font-bold`.

**Taste radar**: The radar chart uses `chart-primary` for the fill area with 60%
opacity. Grid lines use `chart-stroke`. Labels use `text-foreground font-sans text-xs`.
The chart should pulse subtly on profile pages to draw attention.

**Empty states**: Never show a blank white/black void. Empty states include an
illustration (Lucide icon at 48px), a short heading in `font-display`, and a CTA
button. Example: feed empty state says "Your feed is empty" with "Rate something to
find your people" and a "Browse items" button.

**Loading states**: Use Shadcn `Skeleton` components that match the exact shape of
the content they replace. Skeletons use `bg-muted animate-pulse`. Never show a
full-page spinner — use skeleton compositions that hint at the content structure.

### 9.6 Forbidden Patterns

- **No raw color values**: Never write `text-gray-900`, `bg-blue-500`, `#6366F1` in component code. Always use semantic tokens: `text-foreground`, `bg-primary`, `hsl(var(--primary))`.
- **No default Tailwind grays**: The gray scale has been replaced by the semantic system. `bg-gray-100` does not exist in this design.
- **No generic templates**: If a component looks like it could be from any Tailwind template site, it's wrong. Every component should unmistakably belong to Vibe.
- **No `!important`**: If you need `!important`, the specificity is wrong. Fix the cascade.
- **No inline styles**: Use Tailwind classes. The only exception is dynamic values that must be computed at runtime (e.g., `style={{ width: percentage + '%' }}`).
- **No mixing animation libraries**: An element is animated by Framer Motion OR CSS transition. Never both on the same element.

---

## Appendix A: Database Schema

Complete SQL for the initial migration (`supabase/migrations/001_initial_schema.sql`):

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch;

-- ─── Profiles ────────────────────────────────────────
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL CHECK (username ~ '^[a-zA-Z0-9_]{3,20}$'),
  display_name TEXT,
  bio TEXT CHECK (char_length(bio) <= 300),
  avatar_url TEXT,
  header_url TEXT,
  theme_color TEXT CHECK (theme_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ─── Categories ──────────────────────────────────────
CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  icon TEXT NOT NULL DEFAULT 'circle',
  rating_dimensions JSONB NOT NULL DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ─── Items ───────────────────────────────────────────
CREATE TABLE items (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category_id INTEGER NOT NULL REFERENCES categories(id),
  image_url TEXT,
  external_id TEXT,
  metadata JSONB DEFAULT '{}'::JSONB,
  search_text TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', COALESCE(name, '') || ' ' || COALESCE(description, ''))
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_by UUID REFERENCES profiles(id)
);

-- ─── Reviews ─────────────────────────────────────────
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES items(id),
  overall_score NUMERIC(2,1) NOT NULL CHECK (overall_score >= 0.5 AND overall_score <= 5.0),
  title TEXT NOT NULL CHECK (char_length(title) >= 1 AND char_length(title) <= 120),
  body TEXT CHECK (char_length(body) <= 2000),
  photo_urls TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(user_id, item_id)
);

-- ─── Review Ratings (per-dimension scores) ───────────
CREATE TABLE review_ratings (
  id SERIAL PRIMARY KEY,
  review_id INTEGER NOT NULL REFERENCES reviews(id) ON DELETE CASCADE,
  dimension TEXT NOT NULL,
  score NUMERIC(2,1) NOT NULL CHECK (score >= 0.5 AND score <= 5.0),
  UNIQUE(review_id, dimension)
);

-- ─── Follows ─────────────────────────────────────────
CREATE TABLE follows (
  follower_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  PRIMARY KEY (follower_id, following_id),
  CHECK (follower_id != following_id)
);

-- ─── Profile Grid Items ─────────────────────────────
CREATE TABLE profile_grid_items (
  id SERIAL PRIMARY KEY,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  position INTEGER NOT NULL CHECK (position >= 0 AND position < 12),
  type TEXT NOT NULL CHECK (type IN ('review', 'photo', 'text_block', 'embed')),
  content JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  UNIQUE(profile_id, position)
);

-- ─── Indexes ─────────────────────────────────────────
CREATE INDEX idx_profiles_username ON profiles(username);
CREATE INDEX idx_items_category ON items(category_id);
CREATE INDEX idx_items_search ON items USING GIN(search_text);
CREATE INDEX idx_items_name_trigram ON items USING GIST(name gist_trgm_ops);
CREATE INDEX idx_reviews_user ON reviews(user_id);
CREATE INDEX idx_reviews_item ON reviews(item_id);
CREATE INDEX idx_reviews_created ON reviews(created_at DESC);
CREATE INDEX idx_review_ratings_review ON review_ratings(review_id);
CREATE INDEX idx_follows_follower ON follows(follower_id);
CREATE INDEX idx_follows_following ON follows(following_id);
CREATE INDEX idx_grid_items_profile ON profile_grid_items(profile_id);

-- ─── Updated_at trigger ──────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
```

## Appendix B: Taste Similarity SQL

For `supabase/migrations/003_taste_similarity.sql`:

```sql
-- Enable pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- ─── Stored procedure: compute pairwise similarity ───
CREATE OR REPLACE FUNCTION compute_user_similarities(
  p_user_id UUID,
  p_category TEXT DEFAULT NULL
)
RETURNS TABLE(other_user_id UUID, correlation NUMERIC, sample_size INT) AS $$
BEGIN
  RETURN QUERY
  SELECT DISTINCT
    r2.user_id AS other_user_id,
    CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
    COUNT(*)::INT AS sample_size
  FROM reviews r1
  INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
  INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
  INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
  INNER JOIN items i ON i.id = r1.item_id
  INNER JOIN categories c ON c.id = i.category_id
  WHERE
    r1.user_id = p_user_id
    AND (p_category IS NULL OR c.slug = p_category)
  GROUP BY r2.user_id
  HAVING COUNT(*) >= 3
  ORDER BY correlation DESC;
END;
$$ LANGUAGE plpgsql STABLE;

-- ─── Materialized view: all pairwise similarities ────
CREATE MATERIALIZED VIEW user_taste_similarities AS
SELECT
  r1.user_id AS user_a,
  r2.user_id AS user_b,
  CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NOW() AS computed_at
FROM reviews r1
INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
WHERE r1.user_id < r2.user_id
GROUP BY r1.user_id, r2.user_id
HAVING COUNT(*) >= 3;

CREATE INDEX idx_taste_sim_user_a ON user_taste_similarities(user_a);
CREATE INDEX idx_taste_sim_user_b ON user_taste_similarities(user_b);
CREATE INDEX idx_taste_sim_corr ON user_taste_similarities(correlation DESC);

-- ─── Per-category materialized view ──────────────────
CREATE MATERIALIZED VIEW user_taste_similarities_by_category AS
SELECT
  r1.user_id AS user_a,
  r2.user_id AS user_b,
  c.slug AS category,
  CORR(rr1.score, rr2.score)::NUMERIC(4, 3) AS correlation,
  COUNT(*)::INT AS shared_ratings,
  NOW() AS computed_at
FROM reviews r1
INNER JOIN review_ratings rr1 ON rr1.review_id = r1.id
INNER JOIN reviews r2 ON r2.item_id = r1.item_id AND r2.user_id != r1.user_id
INNER JOIN review_ratings rr2 ON rr2.review_id = r2.id AND rr2.dimension = rr1.dimension
INNER JOIN items i ON i.id = r1.item_id
INNER JOIN categories c ON c.id = i.category_id
WHERE r1.user_id < r2.user_id
GROUP BY r1.user_id, r2.user_id, c.slug
HAVING COUNT(*) >= 2;

CREATE INDEX idx_taste_cat_user_a ON user_taste_similarities_by_category(user_a, category);
CREATE INDEX idx_taste_cat_user_b ON user_taste_similarities_by_category(user_b, category);

-- ─── Schedule nightly refresh via pg_cron ────────────
-- DO NOT use triggers — they cause 30-50x write slowdown.
SELECT cron.schedule(
  'refresh_taste_similarities',
  '0 2 * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities'
);

SELECT cron.schedule(
  'refresh_taste_similarities_category',
  '0 */6 * * *',
  'REFRESH MATERIALIZED VIEW CONCURRENTLY user_taste_similarities_by_category'
);
```

## Appendix C: Search Functions SQL

Base function defined in `supabase/migrations/002_search_indexes.sql`, then updated
by `supabase/migrations/005_search_category_filter.sql` to add the `filter_category`
parameter. The final function signature is:

```sql
-- Hybrid search function (prefix + fuzzy + fulltext)
-- Updated in migration 005 to add server-side category filtering.
CREATE OR REPLACE FUNCTION search_items_hybrid(
  query TEXT,
  search_type TEXT DEFAULT 'auto',
  limit_count INT DEFAULT 20,
  filter_category TEXT DEFAULT NULL      -- Added in migration 005
)
RETURNS TABLE (
  id INT,
  name TEXT,
  description TEXT,
  category_slug TEXT,
  image_url TEXT,
  score FLOAT,
  match_type TEXT
) AS $$
BEGIN
  IF search_type = 'auto' AND char_length(query) <= 3 THEN
    search_type := 'prefix';
  ELSIF search_type = 'auto' THEN
    search_type := 'fulltext';
  END IF;

  IF search_type = 'prefix' THEN
    RETURN QUERY
    SELECT
      i.id,
      i.name,
      i.description,
      c.slug AS category_slug,
      i.image_url,
      CASE
        WHEN i.name ILIKE query || '%' THEN 100
        ELSE similarity(i.name, query)::FLOAT * 50
      END AS score,
      'prefix'::TEXT AS match_type
    FROM items i
    INNER JOIN categories c ON c.id = i.category_id
    WHERE (i.name ILIKE query || '%'
       OR similarity(i.name, query) > 0.3)
      AND (filter_category IS NULL OR c.slug = filter_category)
    ORDER BY
      CASE WHEN i.name ILIKE query || '%' THEN 0 ELSE 1 END,
      similarity(i.name, query) DESC
    LIMIT limit_count;
  ELSE
    RETURN QUERY
    SELECT
      i.id,
      i.name,
      i.description,
      c.slug AS category_slug,
      i.image_url,
      ts_rank(i.search_text, websearch_to_tsquery('english', query))::FLOAT * 100 AS score,
      'fulltext'::TEXT AS match_type
    FROM items i
    INNER JOIN categories c ON c.id = i.category_id
    WHERE i.search_text @@ websearch_to_tsquery('english', query)
      AND (filter_category IS NULL OR c.slug = filter_category)
    ORDER BY ts_rank(i.search_text, websearch_to_tsquery('english', query)) DESC
    LIMIT limit_count;
  END IF;
END;
$$ LANGUAGE plpgsql STABLE;
```

**Key**: When `filter_category` is NULL (default), ALL categories are returned.
When a category slug is provided, the WHERE clause filters BEFORE the LIMIT is
applied, ensuring the correct number of results for that category.

## Appendix D: Row Level Security

For `supabase/migrations/004_rls_policies.sql`:

```sql
-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE profile_grid_items ENABLE ROW LEVEL SECURITY;

-- ─── Profiles ────────────────────────────────────────
CREATE POLICY "Profiles are viewable by everyone"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ─── Categories ──────────────────────────────────────
CREATE POLICY "Categories are viewable by everyone"
  ON categories FOR SELECT USING (true);

-- ─── Items ───────────────────────────────────────────
CREATE POLICY "Items are viewable by everyone"
  ON items FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create items"
  ON items FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- ─── Reviews ─────────────────────────────────────────
CREATE POLICY "Reviews are viewable by everyone"
  ON reviews FOR SELECT USING (true);

CREATE POLICY "Users can create own reviews"
  ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own reviews"
  ON reviews FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own reviews"
  ON reviews FOR DELETE USING (auth.uid() = user_id);

-- ─── Review Ratings ──────────────────────────────────
CREATE POLICY "Review ratings are viewable by everyone"
  ON review_ratings FOR SELECT USING (true);

CREATE POLICY "Users can manage ratings on own reviews"
  ON review_ratings FOR INSERT
  WITH CHECK (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

CREATE POLICY "Users can update ratings on own reviews"
  ON review_ratings FOR UPDATE
  USING (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

CREATE POLICY "Users can delete ratings on own reviews"
  ON review_ratings FOR DELETE
  USING (
    EXISTS (SELECT 1 FROM reviews WHERE reviews.id = review_id AND reviews.user_id = auth.uid())
  );

-- ─── Follows ─────────────────────────────────────────
CREATE POLICY "Follows are viewable by everyone"
  ON follows FOR SELECT USING (true);

CREATE POLICY "Users can follow others"
  ON follows FOR INSERT WITH CHECK (auth.uid() = follower_id);

CREATE POLICY "Users can unfollow"
  ON follows FOR DELETE USING (auth.uid() = follower_id);

-- ─── Profile Grid Items ─────────────────────────────
CREATE POLICY "Grid items are viewable by everyone"
  ON profile_grid_items FOR SELECT USING (true);

CREATE POLICY "Users can manage own grid"
  ON profile_grid_items FOR INSERT WITH CHECK (auth.uid() = profile_id);

CREATE POLICY "Users can update own grid"
  ON profile_grid_items FOR UPDATE USING (auth.uid() = profile_id);

CREATE POLICY "Users can delete own grid items"
  ON profile_grid_items FOR DELETE USING (auth.uid() = profile_id);
```
