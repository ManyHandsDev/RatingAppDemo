# Vibe — Rate Everything, Find Your People

A social review platform where users rate items across categories (music, movies, restaurants, books, games, TV shows, podcasts, parks, and more), discover people with similar taste, and build customizable MySpace-style profile grids. Built with Next.js 14, Supabase, and Tailwind CSS.

## Features

- **Multi-category reviews** — Rate anything from movies to restaurants with star ratings, tags, photos, and written reviews
- **Taste matching** — Pearson correlation on shared ratings + GloVe embedding cosine similarity on review tags to compute user-to-user "vibe match" percentages
- **3D Taste DNA Orb** — Three.js visualization of a user's taste profile
- **Customizable profile grids** — Drag-and-drop grid builder with stat widgets, now-playing widget, and review showcase
- **Spotify integration** — Connect your Spotify account for a live "Now Playing" widget and music search
- **Social features** — Likes, bookmarks, comments (with replies), follows, and notifications
- **Discovery page** — Find your "taste twins" ranked by similarity score
- **Infinite scroll feed** — Reviews ranked by relevance and taste match
- **Celebration animations** — Confetti and particle effects on review submission

## Prerequisites

Before running the app, you need:

1. **Node.js** (v18+) and npm
2. **A Supabase project** — Create one at [supabase.com](https://supabase.com). You will need:
   - Project URL (`NEXT_PUBLIC_SUPABASE_URL`)
   - Anon/public key (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - Service role key (`SUPABASE_SERVICE_ROLE_KEY`)
   - **Storage buckets**: Create two public buckets named `avatars` and `review-photos` in your Supabase dashboard under Storage
3. **Supabase CLI** — Install via `npm install -g supabase` (needed to run migrations)
4. **Python 3 + numpy** — Required for the GloVe embedding computation script (`pip install numpy requests`)

### API Keys (Optional)

Each external API integration degrades gracefully if the key is not provided — the category search for that type simply won't work.

| API | Env Variable | Get a key at | Used for |
|-----|-------------|--------------|----------|
| **Spotify** | `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` | [developer.spotify.com](https://developer.spotify.com/dashboard) | Music & podcast search, Now Playing widget, Spotify OAuth connect |
| **TMDB** | `TMDB_API_KEY` | [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api) | Movie & TV show search, auto-tagging with keywords/genres |
| **Yelp** | `YELP_API_KEY` | [fusion.yelp.com](https://fusion.yelp.com/) | Restaurant search (requires user location) |
| **Last.fm** | `LASTFM_API_KEY` | [last.fm/api/account/create](https://www.last.fm/api/account/create) | Genre/mood auto-tags for music reviews |
| **RAWG** | `RAWG_API_KEY` | [rawg.io/apidocs](https://rawg.io/apidocs) | Video game search with platform/genre info |
| **Open Library** | *None needed* | — | Book search (no key required) |

## Setup

### 1. Clone and install

```bash
git clone https://github.com/ManyHandsDev/RatingAppDemo.git
cd RatingAppDemo
npm install
```

### 2. Configure environment variables

Copy the example file and fill in your values:

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your Supabase credentials and any optional API keys:

```env
# Required
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=your-cron-secret

# Optional - add any/all of these for richer functionality
SPOTIFY_CLIENT_ID=your-spotify-client-id
SPOTIFY_CLIENT_SECRET=your-spotify-client-secret
TMDB_API_KEY=your-tmdb-api-key
YELP_API_KEY=your-yelp-api-key
LASTFM_API_KEY=your-lastfm-api-key
RAWG_API_KEY=your-rawg-api-key
```

### 3. Set up the database

Run all Supabase migrations to create the schema:

```bash
npx supabase db push
```

This applies 20 migration files that create tables, indexes, RLS policies, materialized views, and pg_cron jobs.

### 4. Seed demo data (optional)

```bash
node scripts/seed-demo.mjs
```

Creates 5 demo users (password: `DemoPass123!`), 17 items, 30+ reviews, follows, likes, comments, and notifications.

### 5. Create Supabase storage buckets

In your Supabase dashboard, go to **Storage** and create two **public** buckets:
- `avatars` — for user profile pictures
- `review-photos` — for review image uploads

### 6. Run the app

```bash
npm run dev
```

Or use the startup script which handles install, migrations, tests, and dev server:

```bash
bash startup.sh
```

## GloVe Embeddings for Taste Similarity

The app uses [GloVe (Global Vectors for Word Representation)](https://nlp.stanford.edu/projects/glove/) to compute semantic similarity between users based on their review tags. This powers the "taste twin" discovery feature alongside the Pearson correlation approach.

### Setup

1. **Download GloVe vectors** from the [Stanford NLP GloVe page](https://nlp.stanford.edu/projects/glove/):
   - Download `glove.840B.300d.zip` (the 840B token, 300-dimension Common Crawl model)
   - Extract `glove.840B.300d.txt` to `~/Downloads/` (or update the path in `scripts/compute-embeddings.py`)

2. **Run the embedding script**:
   ```bash
   python3 scripts/compute-embeddings.py
   ```
   This reads all review tags from the database, maps them to GloVe vectors, computes average embeddings per user and per item, calculates pairwise cosine similarities, and writes results to the `user_embedding_similarities` and `item_embedding_similarities` tables.

### Cron Schedule

The GloVe embedding script should be run on a **cron job** to keep similarity scores up to date as users post new reviews:

```bash
# Example: run daily at 3 AM
0 3 * * * cd /path/to/project && python3 scripts/compute-embeddings.py
```

Additionally, the app has a built-in cron endpoint for refreshing the SQL-based materialized views (Pearson correlation similarities):

```bash
curl -H "Authorization: Bearer your-cron-secret" http://localhost:3000/api/cron/refresh-taste
```

This should also be called on a schedule (e.g., via Supabase's pg_cron, Vercel Cron, or an external scheduler).

## Tech Stack

- **Framework**: Next.js 14 (App Router, Server Components, Server Actions)
- **Database**: Supabase (PostgreSQL + Auth + Storage + RLS)
- **Styling**: Tailwind CSS + Shadcn/ui components
- **Animation**: Framer Motion, React Canvas Confetti, Partycles
- **3D**: Three.js via React Three Fiber (Taste DNA Orb)
- **State**: Zustand (4 stores: auth, UI, feed, editor)
- **Drag & Drop**: dnd-kit (profile grid builder)
- **Charts**: Recharts (taste radar)
- **Search**: Fuse.js (client-side fuzzy search)

## Project Structure

```
src/
├── app/
│   ├── (auth)/          # Login, register (no nav)
│   ├── (app)/           # Authenticated pages with app shell
│   │   ├── discover/    # Taste twin discovery
│   │   ├── item/[id]/   # Item detail + reviews
│   │   ├── profile/     # User profiles + edit
│   │   ├── review/      # New review form + detail
│   │   └── ...
│   └── api/             # API routes (search, spotify, cron, etc.)
├── features/            # Feature modules
│   ├── auth/            # Authentication
│   ├── feed/            # Infinite scroll feed
│   ├── review/          # Review creation + display
│   ├── profile/         # Profile grid builder
│   ├── taste/           # Taste visualization (3D orb, radar)
│   ├── discovery/       # User discovery
│   └── celebrations/    # Confetti + particles
├── shared/
│   ├── ui/              # Shadcn/ui primitives
│   ├── lib/             # API clients, utils, Supabase
│   ├── stores/          # Zustand stores
│   └── types/           # TypeScript types
scripts/
├── compute-embeddings.py  # GloVe similarity computation
└── seed-demo.mjs          # Demo data seeder
supabase/
└── migrations/            # 20 SQL migration files
```

## Built With

Built using [ManyHands](https://github.com/ManyHandsDev) — a multi-agent orchestration system that decomposes projects into parallel tasks for AI workers powered by Claude Code.
