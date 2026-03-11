/**
 * App-Wide Constants
 *
 * Configuration values that don't change between environments.
 * For environment-specific values, use config/env.ts instead.
 */

/** Supabase Storage bucket names */
export const STORAGE_BUCKETS = {
  avatars: "avatars",
  reviewPhotos: "review-photos",
} as const;

/** Page size presets for different list views */
export const PAGE_SIZES = {
  default: 20,
  max: 100,
  feed: 20,
  reviews: 10,
  discovery: 12,
} as const;

/** Debounce durations in milliseconds */
export const DEBOUNCE = {
  search: 200,
  save: 500,
  scroll: 100,
} as const;

/** Animation durations in milliseconds */
export const ANIMATION = {
  pageTransition: 300,
  cardHover: 200,
  buttonPress: 100,
  modalOpen: 300,
  feedItemStagger: 400,
  starFill: 150,
  vibeRingFill: 800,
  radarDraw: 800,
  numberCount: 1000,
  confettiBurst: 1500,
} as const;

/** Taste similarity minimum thresholds */
export const TASTE = {
  minSharedRatings: 3,
  minCorrelation: -1.0,
  maxCorrelation: 1.0,
} as const;

/**
 * Category color map
 *
 * Maps category slugs to Tailwind color families. Categories are grouped
 * by type: music→violet, media→blue, establishment→rose, location→emerald.
 */
export const CATEGORY_COLORS: Record<string, string> = {
  music: "violet",
  podcasts: "violet",
  movies: "blue",
  "tv-shows": "blue",
  books: "blue",
  games: "blue",
  restaurants: "rose",
  parks: "emerald",
  misc: "amber",
} as const;

/**
 * Pre-built Tailwind class sets for category colors.
 *
 * Tailwind purges dynamically-constructed class names (e.g. `border-${color}-500`)
 * at build time, so we must use complete, static strings.
 */
export const CATEGORY_COLOR_CLASSES: Record<string, { selected: string; badge: string }> = {
  violet: {
    selected: "border-violet-500 bg-violet-500/10 text-violet-400",
    badge: "border-violet-500/30 text-violet-400",
  },
  blue: {
    selected: "border-blue-500 bg-blue-500/10 text-blue-400",
    badge: "border-blue-500/30 text-blue-400",
  },
  rose: {
    selected: "border-rose-500 bg-rose-500/10 text-rose-400",
    badge: "border-rose-500/30 text-rose-400",
  },
  emerald: {
    selected: "border-emerald-500 bg-emerald-500/10 text-emerald-400",
    badge: "border-emerald-500/30 text-emerald-400",
  },
  amber: {
    selected: "border-amber-500 bg-amber-500/10 text-amber-400",
    badge: "border-amber-500/30 text-amber-400",
  },
} as const;

/**
 * Category icons map
 *
 * Maps category slugs to Lucide icon names.
 */
export const CATEGORY_ICONS: Record<string, string> = {
  music: "music",
  movies: "film",
  restaurants: "utensils",
  books: "book-open",
  parks: "trees",
  games: "gamepad-2",
  "tv-shows": "tv",
  podcasts: "podcast",
  misc: "shapes",
} as const;

/**
 * Vibe word lists
 *
 * Descriptive words used to characterize user taste profiles and
 * vibe matches. Grouped by match quality.
 */
export const VIBE_WORDS = {
  perfect: [
    "kindred spirit",
    "taste twin",
    "soulmate vibes",
    "eerily alike",
    "perfect match",
  ],
  high: [
    "in sync",
    "on the same page",
    "great taste overlap",
    "strong connection",
    "vibe aligned",
  ],
  medium: [
    "some overlap",
    "occasional agreement",
    "mixed signals",
    "interesting contrast",
    "partial match",
  ],
  low: [
    "different wavelengths",
    "opposite vibes",
    "unique perspective",
    "agree to disagree",
    "contrarian match",
  ],
} as const;

/**
 * Starter tag suggestions per category
 *
 * Suggested tags shown to users when creating reviews in each category
 * to help them get started with tagging.
 */
export const STARTER_TAGS: Record<string, string[]> = {
  music: [
    "chill",
    "hype",
    "indie",
    "mainstream",
    "timeless",
    "experimental",
    "underrated",
    "classic",
  ],
  movies: [
    "must-watch",
    "rewatchable",
    "thought-provoking",
    "feel-good",
    "overrated",
    "hidden gem",
    "visually stunning",
    "slow burn",
  ],
  restaurants: [
    "date night",
    "casual",
    "fine dining",
    "hidden gem",
    "comfort food",
    "trendy",
    "hole in the wall",
    "worth the wait",
  ],
  books: [
    "page-turner",
    "literary",
    "beach read",
    "mind-bending",
    "emotional",
    "classic",
    "underrated",
    "DNF-proof",
  ],
  parks: [
    "scenic",
    "family-friendly",
    "peaceful",
    "adventurous",
    "dog-friendly",
    "hidden gem",
    "well-maintained",
    "sunset spot",
  ],
  games: [
    "addictive",
    "cozy",
    "competitive",
    "story-driven",
    "indie gem",
    "multiplayer",
    "challenging",
    "relaxing",
  ],
  "tv-shows": [
    "binge-worthy",
    "slow burn",
    "comfort show",
    "mind-bending",
    "underrated",
    "rewatchable",
    "gripping",
    "feel-good",
  ],
  podcasts: [
    "informative",
    "entertaining",
    "deep dive",
    "casual listen",
    "binge-worthy",
    "thought-provoking",
    "funny",
    "niche",
  ],
  misc: [
    "underrated",
    "overrated",
    "hidden gem",
    "must-try",
    "unique",
    "classic",
    "innovative",
    "worth it",
  ],
} as const;

/** Category → external API configuration */
export const CATEGORY_API_MAP: Record<string, {
  searchRoute: string;
  tagRoute?: string;
  requiresLocation?: boolean;
  provider: string;
}> = {
  music: { searchRoute: "/api/spotify/search", tagRoute: "/api/lastfm/tags", provider: "Spotify" },
  movies: { searchRoute: "/api/search/movies", tagRoute: "/api/tags/movies", provider: "TMDB" },
  "tv-shows": { searchRoute: "/api/search/tv-shows", tagRoute: "/api/tags/tv-shows", provider: "TMDB" },
  books: { searchRoute: "/api/search/books", provider: "Open Library" },
  games: { searchRoute: "/api/search/games", provider: "RAWG" },
  restaurants: { searchRoute: "/api/search/restaurants", requiresLocation: true, provider: "Yelp" },
  podcasts: { searchRoute: "/api/search/podcasts", provider: "Spotify" },
};

/** Seed categories for initial database setup */
export const SEED_CATEGORIES = [
  {
    name: "Music",
    slug: "music",
    icon: "music",
    ratingDimensions: ["production", "lyrics", "vibe", "originality"],
  },
  {
    name: "Movies",
    slug: "movies",
    icon: "film",
    ratingDimensions: ["story", "acting", "visuals", "soundtrack"],
  },
  {
    name: "Restaurants",
    slug: "restaurants",
    icon: "utensils",
    ratingDimensions: ["flavor", "service", "ambiance", "value"],
  },
  {
    name: "Books",
    slug: "books",
    icon: "book-open",
    ratingDimensions: ["writing", "story", "characters", "impact"],
  },
  {
    name: "Parks",
    slug: "parks",
    icon: "trees",
    ratingDimensions: ["scenery", "activities", "accessibility", "cleanliness"],
  },
  {
    name: "Games",
    slug: "games",
    icon: "gamepad-2",
    ratingDimensions: ["gameplay", "story", "graphics", "replayability"],
  },
  {
    name: "TV Shows",
    slug: "tv-shows",
    icon: "tv",
    ratingDimensions: ["story", "acting", "production", "binge-factor"],
  },
  {
    name: "Podcasts",
    slug: "podcasts",
    icon: "podcast",
    ratingDimensions: ["content", "hosts", "production", "consistency"],
  },
  {
    name: "Misc",
    slug: "misc",
    icon: "shapes",
    ratingDimensions: ["quality", "uniqueness", "experience", "value"],
  },
] as const;
