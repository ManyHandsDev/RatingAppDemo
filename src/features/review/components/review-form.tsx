"use client";

import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { createReview } from "@/features/review/actions/review-actions";
import { compressImage, uploadImage } from "@/features/profile/lib/image-processing";
import {
  Music,
  Film,
  UtensilsCrossed,
  BookOpen,
  Trees,
  Gamepad2,
  Tv,
  Podcast,
  Shapes,
  Plus,
  X,
  ImagePlus,
  Search,
  MapPin,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import {
  SEED_CATEGORIES,
  STARTER_TAGS,
  CATEGORY_COLORS,
  CATEGORY_COLOR_CLASSES,
  CATEGORY_API_MAP,
} from "@/shared/lib/constants";
import {
  MAX_REVIEW_BODY_LENGTH,
  MAX_REVIEW_TITLE_LENGTH,
  MAX_REVIEW_PHOTOS,
} from "@/shared/types/common";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import { Badge } from "@/shared/ui/badge";
import { StarRating } from "@/features/review/components/star-rating";

const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  music: Music,
  movies: Film,
  restaurants: UtensilsCrossed,
  books: BookOpen,
  parks: Trees,
  games: Gamepad2,
  "tv-shows": Tv,
  podcasts: Podcast,
  misc: Shapes,
};

/** Provider icons/colors for the search dropdown header */
const PROVIDER_BRANDING: Record<string, { color: string; label: string }> = {
  Spotify: { color: "text-[#1DB954]", label: "Spotify" },
  TMDB: { color: "text-[#01D277]", label: "TMDB" },
  "Open Library": { color: "text-[#418541]", label: "Open Library" },
  RAWG: { color: "text-[#FFFFFF]", label: "RAWG" },
  Yelp: { color: "text-[#FF1A1A]", label: "Yelp" },
};

interface ExternalResult {
  externalId: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
  metadata: Record<string, unknown>;
  suggestedTags?: string[];
}

interface SpotifyPreFill {
  name: string;
  externalId: string;
  metadata: Record<string, unknown>;
  albumArt: string | null;
}

interface ReviewFormProps {
  preselectedItemId?: number;
  preselectedCategory?: string;
  spotifyPreFill?: SpotifyPreFill;
}

interface ItemOption {
  id: number | null;
  name: string;
  categorySlug: string;
  externalId?: string;
  metadata?: Record<string, unknown>;
  imageUrl?: string | null;
}

// ─── Normalizers ─────────────────────────────────────

function normalizeSpotifyResults(results: Record<string, unknown>[], category: string): ExternalResult[] {
  return results.map((r) => ({
    externalId: `spotify:${r.type ?? (category === "podcasts" ? "show" : "track")}:${r.spotifyId}`,
    name: r.name as string,
    subtitle: (r.artist as string) ?? "",
    imageUrl: (r.albumArt as string) ?? null,
    metadata: {
      artist: r.artist,
      albumArt: r.albumArt,
      albumName: r.albumName,
      releaseYear: r.releaseYear,
      spotifyType: r.type,
      spotifyId: r.spotifyId,
    },
  }));
}

function normalizeTMDBResults(results: Record<string, unknown>[]): ExternalResult[] {
  return results.map((r) => ({
    externalId: `tmdb:${r.mediaType}:${r.tmdbId}`,
    name: r.name as string,
    subtitle: (r.releaseYear as string) ?? "",
    imageUrl: (r.posterUrl as string) ?? null,
    metadata: {
      tmdbId: r.tmdbId,
      overview: r.overview,
      mediaType: r.mediaType,
      genres: r.genres,
    },
    suggestedTags: (r.genres as string[])?.map((g) => g.toLowerCase()),
  }));
}

function normalizeOpenLibraryResults(results: Record<string, unknown>[]): ExternalResult[] {
  return results.map((r) => ({
    externalId: `openlibrary:${r.openLibraryKey}`,
    name: r.name as string,
    subtitle: (r.author as string) ?? "Unknown",
    imageUrl: (r.coverUrl as string) ?? null,
    metadata: {
      openLibraryKey: r.openLibraryKey,
      author: r.author,
      firstPublishYear: r.firstPublishYear,
      isbn: r.isbn,
    },
    suggestedTags: (r.subjects as string[])?.slice(0, 8),
  }));
}

function normalizeRAWGResults(results: Record<string, unknown>[]): ExternalResult[] {
  return results.map((r) => {
    const genres = (r.genres as string[]) ?? [];
    const tags = (r.tags as string[]) ?? [];
    return {
      externalId: `rawg:${r.rawgId}`,
      name: r.name as string,
      subtitle: (r.released as string)?.slice(0, 4) ?? "",
      imageUrl: (r.backgroundImage as string) ?? null,
      metadata: {
        rawgId: r.rawgId,
        platforms: r.platforms,
        metacritic: r.metacritic,
        genres,
      },
      suggestedTags: [...genres, ...tags].map((t) => t.toLowerCase()).slice(0, 8),
    };
  });
}

function normalizeYelpResults(results: Record<string, unknown>[]): ExternalResult[] {
  return results.map((r) => {
    const loc = r.location as { address: string; city: string; state: string } | undefined;
    const categories = (r.categories as string[]) ?? [];
    return {
      externalId: `yelp:${r.yelpId}`,
      name: r.name as string,
      subtitle: loc ? `${loc.city}, ${loc.state}` : "",
      imageUrl: (r.imageUrl as string) ?? null,
      metadata: {
        yelpId: r.yelpId,
        rating: r.rating,
        price: r.price,
        categories,
        location: loc,
      },
      suggestedTags: categories.map((c) => c.toLowerCase()),
    };
  });
}

function normalizeResults(results: Record<string, unknown>[], category: string, provider: string): ExternalResult[] {
  switch (provider) {
    case "Spotify": return normalizeSpotifyResults(results, category);
    case "TMDB": return normalizeTMDBResults(results);
    case "Open Library": return normalizeOpenLibraryResults(results);
    case "RAWG": return normalizeRAWGResults(results);
    case "Yelp": return normalizeYelpResults(results);
    default: return [];
  }
}

// ─── Component ───────────────────────────────────────

export function ReviewForm({
  preselectedItemId,
  preselectedCategory,
  spotifyPreFill,
}: ReviewFormProps) {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(
    preselectedCategory ?? (spotifyPreFill ? "music" : null)
  );
  const [itemSearch, setItemSearch] = useState(spotifyPreFill?.name ?? "");
  const [selectedItem, setSelectedItem] = useState<ItemOption | null>(
    spotifyPreFill
      ? {
          id: null,
          name: spotifyPreFill.name,
          categorySlug: "music",
          externalId: spotifyPreFill.externalId,
          metadata: spotifyPreFill.metadata,
          imageUrl: spotifyPreFill.albumArt,
        }
      : preselectedItemId
        ? { id: preselectedItemId, name: "", categorySlug: preselectedCategory ?? "" }
        : null
  );
  const [showItemDropdown, setShowItemDropdown] = useState(false);
  const [overallScore, setOverallScore] = useState(0);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  // Debounced search queries
  const debouncedItemSearch = useDebounce(itemSearch, 300);
  const debouncedLocation = useDebounce(locationInput, 400);
  const [searchResults, setSearchResults] = useState<ItemOption[]>([]);
  const [isSearchingItems, setIsSearchingItems] = useState(false);

  // External API search state
  const [externalResults, setExternalResults] = useState<ExternalResult[]>([]);
  const [isSearchingExternal, setIsSearchingExternal] = useState(false);
  const [externalConfigured, setExternalConfigured] = useState<boolean | null>(null);

  // Suggested tags from external source (Last.fm, TMDB keywords, API result tags)
  const [externalTags, setExternalTags] = useState<string[]>([]);

  // Current API config for selected category
  const apiConfig = selectedCategory ? CATEGORY_API_MAP[selectedCategory] : undefined;

  // Fetch matching items from local DB + external API
  useEffect(() => {
    if (!debouncedItemSearch.trim() || !selectedCategory) {
      setSearchResults([]);
      setExternalResults([]);
      setIsSearchingItems(false);
      setIsSearchingExternal(false);
      return;
    }

    // Skip external search for restaurants until location is provided
    if (apiConfig?.requiresLocation && !debouncedLocation.trim()) {
      setExternalResults([]);
    }

    let cancelled = false;
    setIsSearchingItems(true);

    // 1. Local DB search
    async function fetchItems() {
      try {
        const supabase = createBrowserClient();
        const { data, error } = await supabase.rpc("search_items_hybrid", {
          query: debouncedItemSearch,
          search_type: "auto",
          limit_count: 10,
          filter_category: selectedCategory,
        });

        if (cancelled) return;

        if (error) {
          console.error("Item search error:", error.message);
          setSearchResults([]);
        } else {
          setSearchResults(
            (data ?? []).map((row: { id: number; name: string; category_slug: string }) => ({
              id: row.id,
              name: row.name,
              categorySlug: row.category_slug,
            }))
          );
        }
      } catch {
        if (!cancelled) setSearchResults([]);
      } finally {
        if (!cancelled) setIsSearchingItems(false);
      }
    }

    fetchItems();

    // 2. External API search
    if (apiConfig) {
      // For restaurants, require location
      if (apiConfig.requiresLocation && !debouncedLocation.trim()) {
        setExternalResults([]);
        return;
      }

      setIsSearchingExternal(true);
      const params = new URLSearchParams({ q: debouncedItemSearch });
      if (apiConfig.requiresLocation && debouncedLocation.trim()) {
        params.set("location", debouncedLocation.trim());
      }

      fetch(`${apiConfig.searchRoute}?${params.toString()}`)
        .then((res) => res.json())
        .then((data: { results: Record<string, unknown>[]; configured: boolean }) => {
          if (cancelled) return;
          setExternalConfigured(data.configured);
          const normalized = normalizeResults(data.results ?? [], selectedCategory!, apiConfig.provider);
          setExternalResults(normalized);
        })
        .catch(() => {
          if (!cancelled) setExternalResults([]);
        })
        .finally(() => {
          if (!cancelled) setIsSearchingExternal(false);
        });
    } else {
      // No external API (parks, misc)
      setExternalResults([]);
    }

    return () => { cancelled = true; };
  }, [debouncedItemSearch, selectedCategory, apiConfig, debouncedLocation]);

  // Fetch tags when an item is selected
  useEffect(() => {
    if (!selectedItem || !selectedCategory) {
      setExternalTags([]);
      return;
    }

    let cancelled = false;

    // Check if the selected result had suggestedTags (books, games, restaurants)
    // These are stored in metadata during selection
    const inlineTags = selectedItem.metadata?.suggestedTags as string[] | undefined;
    if (inlineTags?.length) {
      setExternalTags(inlineTags);
      return;
    }

    // Music → Last.fm tags
    if (selectedCategory === "music") {
      const artist = (selectedItem.metadata?.artist as string) ?? "";
      const track = selectedItem.name;
      if (!artist && !track) return;

      const params = new URLSearchParams();
      if (artist) params.set("artist", artist);
      if (track) params.set("track", track);

      fetch(`/api/lastfm/tags?${params.toString()}`)
        .then((res) => res.json())
        .then((data: { tags: string[]; configured: boolean }) => {
          if (cancelled) return;
          if (data.tags?.length > 0) setExternalTags(data.tags);
        })
        .catch(() => {});

      return () => { cancelled = true; };
    }

    // Movies/TV → TMDB keyword tags
    if (apiConfig?.tagRoute && selectedItem.metadata?.tmdbId) {
      fetch(`${apiConfig.tagRoute}?id=${selectedItem.metadata.tmdbId}`)
        .then((res) => res.json())
        .then((data: { tags: string[] }) => {
          if (cancelled) return;
          if (data.tags?.length > 0) setExternalTags(data.tags);
        })
        .catch(() => {});

      return () => { cancelled = true; };
    }

    return () => { cancelled = true; };
  }, [selectedItem, selectedCategory, apiConfig]);

  // Tag suggestions: external tags first, then starter tags
  const tagSuggestions = useMemo(() => {
    if (!selectedCategory) return [];
    const starterTags = STARTER_TAGS[selectedCategory] ?? [];
    const combined = [...externalTags, ...starterTags];
    const unique = Array.from(new Set(combined));
    return unique.filter(
      (t) =>
        !tags.includes(t) &&
        t.toLowerCase().includes(tagInput.toLowerCase())
    );
  }, [selectedCategory, tags, tagInput, externalTags]);

  const bodyCharCount = body.length;
  const bodyCharColor =
    bodyCharCount > MAX_REVIEW_BODY_LENGTH
      ? "text-destructive"
      : bodyCharCount > MAX_REVIEW_BODY_LENGTH * 0.8
        ? "text-star"
        : "text-success";

  const handlePhotoSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files) return;

      const remainingSlots = MAX_REVIEW_PHOTOS - photoFiles.length;
      const filesToProcess = Array.from(files).slice(0, remainingSlots);

      for (const file of filesToProcess) {
        const objectUrl = URL.createObjectURL(file);
        setPhotoPreviews((prev) => [...prev, objectUrl]);
        setPhotoFiles((prev) => [...prev, file]);
      }

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [photoFiles.length]
  );

  const handleRemovePhoto = useCallback((index: number) => {
    setPhotoFiles((prev) => prev.filter((_, i) => i !== index));
    setPhotoPreviews((prev) => {
      const urlToRevoke = prev[index];
      URL.revokeObjectURL(urlToRevoke);
      return prev.filter((_, i) => i !== index);
    });
  }, []);

  const handleAddTag = useCallback(
    (tag: string) => {
      const trimmed = tag.trim().toLowerCase();
      if (trimmed && !tags.includes(trimmed) && tags.length < 8) {
        setTags((prev) => [...prev, trimmed]);
        setTagInput("");
        setShowTagSuggestions(false);
      }
    },
    [tags]
  );

  const handleRemoveTag = useCallback((tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  }, []);

  const handleTagKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        handleAddTag(tagInput);
      }
    },
    [tagInput, handleAddTag]
  );

  const handleSelectExternalResult = useCallback(
    (result: ExternalResult) => {
      const newItem: ItemOption = {
        id: null,
        name: result.name,
        categorySlug: selectedCategory!,
        externalId: result.externalId,
        metadata: {
          ...result.metadata,
          suggestedTags: result.suggestedTags,
        },
        imageUrl: result.imageUrl,
      };
      setSelectedItem(newItem);
      setItemSearch(result.name);
      setShowItemDropdown(false);

      // Pre-populate tags from result if available
      if (result.suggestedTags?.length) {
        setExternalTags(result.suggestedTags);
      }
    },
    [selectedCategory]
  );

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const effectiveItem = selectedItem ?? (preselectedItemId ? { id: preselectedItemId, name: "", categorySlug: selectedCategory ?? "" } : null);
      if (!effectiveItem || overallScore === 0 || !title.trim()) return;

      setIsSubmitting(true);
      setSubmitError(null);
      try {
        // Upload photos to Supabase Storage
        let uploadedUrls: string[] | undefined;
        if (photoFiles.length > 0) {
          const supabase = createBrowserClient();
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) {
            setSubmitError("You must be logged in to upload photos.");
            setIsSubmitting(false);
            return;
          }

          uploadedUrls = [];
          for (const file of photoFiles) {
            const compressed = await compressImage(file, { maxSizeMB: 1, maxWidth: 2048 });
            const url = await uploadImage("review-photos", user.id, compressed);
            uploadedUrls.push(url);
          }
        }

        const isNewItem = effectiveItem.id === null;
        const result = await createReview({
          itemId: isNewItem ? null : effectiveItem.id,
          overallScore,
          title: title.trim(),
          body: body.trim() || undefined,
          photoUrls: uploadedUrls && uploadedUrls.length > 0 ? uploadedUrls : undefined,
          dimensionRatings: [],
          tags: tags.length > 0 ? tags : undefined,
          ...(isNewItem && {
            newItemName: effectiveItem.name,
            newItemCategorySlug: effectiveItem.categorySlug,
            newItemExternalId: (effectiveItem as ItemOption).externalId,
            newItemMetadata: (effectiveItem as ItemOption).metadata,
            newItemImageUrl: (effectiveItem as ItemOption).imageUrl ?? undefined,
          }),
        });

        if (!result.success) {
          setSubmitError(result.error);
          return;
        }

        router.push(`/item/${result.data.itemId}`);
      } catch {
        setSubmitError("An unexpected error occurred. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
    },
    [selectedItem, overallScore, title, body, photoFiles, tags, router, preselectedItemId, selectedCategory]
  );

  const isValid =
    selectedCategory &&
    (selectedItem || preselectedItemId) &&
    overallScore >= 0.5 &&
    title.trim().length >= 1 &&
    title.trim().length <= MAX_REVIEW_TITLE_LENGTH &&
    bodyCharCount <= MAX_REVIEW_BODY_LENGTH &&
    tags.length >= 3;

  const providerBranding = apiConfig ? PROVIDER_BRANDING[apiConfig.provider] : undefined;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Category Picker */}
      {!preselectedCategory && (
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">
            Category
          </label>
          <div className="grid grid-cols-4 gap-2">
            {SEED_CATEGORIES.map((cat) => {
              const IconComp = CATEGORY_ICON_MAP[cat.slug];
              const color = CATEGORY_COLORS[cat.slug] ?? "violet";
              const isSelected = selectedCategory === cat.slug;

              return (
                <motion.button
                  key={cat.slug}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    // Reset search state when switching categories
                    setExternalResults([]);
                    setExternalTags([]);
                    if (!preselectedItemId) {
                      setSelectedItem(null);
                      setItemSearch("");
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-lg border p-3 text-xs transition-colors",
                    isSelected
                      ? CATEGORY_COLOR_CLASSES[color]?.selected
                      : "border-border bg-card text-muted-foreground hover:border-muted-foreground"
                  )}
                >
                  {IconComp && <IconComp size={20} />}
                  <span>{cat.name}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}

      {/* Location Input (restaurants only) */}
      {selectedCategory && apiConfig?.requiresLocation && (
        <div>
          <label className="mb-2 block text-sm font-medium text-foreground">
            Location
          </label>
          <div className="relative">
            <MapPin
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="City, state, or zip code..."
              className="pl-9"
            />
          </div>
        </div>
      )}

      {/* Item Search */}
      {!preselectedItemId && selectedCategory && (
        <div className="relative">
          <label className="mb-2 block text-sm font-medium text-foreground">
            What are you reviewing?
          </label>
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              value={itemSearch}
              onChange={(e) => {
                setItemSearch(e.target.value);
                setShowItemDropdown(true);
              }}
              onFocus={() => setShowItemDropdown(true)}
              onBlur={() => setTimeout(() => setShowItemDropdown(false), 200)}
              placeholder={
                apiConfig?.requiresLocation && !locationInput.trim()
                  ? "Enter a location first..."
                  : "Search for an item..."
              }
              className="pl-9"
              disabled={apiConfig?.requiresLocation && !locationInput.trim()}
            />
          </div>

          <AnimatePresence>
            {showItemDropdown && itemSearch.trim() && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute z-10 mt-1 w-full max-h-80 overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-lg"
              >
                {(isSearchingItems || isSearchingExternal) && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Searching...
                  </div>
                )}

                {/* Local results */}
                {searchResults.length > 0 && (
                  <>
                    {externalResults.length > 0 && (
                      <div className="px-3 py-1 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                        In your library
                      </div>
                    )}
                    {searchResults.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedItem(item);
                          setItemSearch(item.name);
                          setShowItemDropdown(false);
                        }}
                        className="w-full rounded-sm px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                      >
                        {item.name}
                      </button>
                    ))}
                  </>
                )}

                {/* External API results */}
                {externalResults.length > 0 && (
                  <>
                    <div className={cn(
                      "px-3 py-1 mt-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider",
                      providerBranding?.color ?? "text-muted-foreground"
                    )}>
                      From {providerBranding?.label ?? apiConfig?.provider}
                    </div>
                    {externalResults.map((result) => (
                      <button
                        key={result.externalId}
                        type="button"
                        onClick={() => handleSelectExternalResult(result)}
                        className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-left text-sm hover:bg-accent transition-colors"
                      >
                        {result.imageUrl ? (
                          <img
                            src={result.imageUrl}
                            alt=""
                            className="h-10 w-10 rounded object-cover shrink-0"
                          />
                        ) : (
                          <div className="h-10 w-10 rounded bg-muted flex items-center justify-center shrink-0">
                            {(() => {
                              const Icon = selectedCategory ? CATEGORY_ICON_MAP[selectedCategory] : null;
                              return Icon ? <Icon size={16} className="text-muted-foreground" /> : null;
                            })()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-medium truncate">{result.name}</div>
                          {result.subtitle && (
                            <div className="text-xs text-muted-foreground truncate">
                              {result.subtitle}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </>
                )}

                {/* Not configured message */}
                {externalConfigured === false && apiConfig && (
                  <div className="px-3 py-2 text-xs text-muted-foreground">
                    {apiConfig.provider} search not configured
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const newItem: ItemOption = {
                      id: null,
                      name: itemSearch.trim(),
                      categorySlug: selectedCategory,
                    };
                    setSelectedItem(newItem);
                    setShowItemDropdown(false);
                  }}
                  className="flex w-full items-center gap-2 rounded-sm px-3 py-2 text-left text-sm text-primary hover:bg-accent transition-colors"
                >
                  <Plus size={14} />
                  Create &ldquo;{itemSearch.trim()}&rdquo;
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {selectedItem && (
            <div className="mt-2 flex items-center gap-2">
              {selectedItem.imageUrl && (
                <img
                  src={selectedItem.imageUrl}
                  alt=""
                  className="h-8 w-8 rounded object-cover"
                />
              )}
              <Badge variant="secondary">
                {selectedItem.name}
                {selectedItem.metadata?.artist ? ` · ${selectedItem.metadata.artist}` : ""}
                {selectedItem.metadata?.author ? ` · ${selectedItem.metadata.author}` : ""}
              </Badge>
              <button
                type="button"
                onClick={() => {
                  setSelectedItem(null);
                  setItemSearch("");
                  setExternalTags([]);
                }}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={14} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Overall Rating */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Overall Rating
        </label>
        <StarRating
          value={overallScore}
          onChange={setOverallScore}
          size="lg"
        />
      </div>

      {/* Title */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Title
        </label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Sum it up in a few words..."
          maxLength={MAX_REVIEW_TITLE_LENGTH}
        />
      </div>

      {/* Photo Upload Zone */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Photos
        </label>
        <div className="grid grid-cols-4 gap-2">
          {photoPreviews.map((url, index) => (
            <div key={url} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              <Image
                src={url}
                alt={`Upload ${index + 1}`}
                fill
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => handleRemovePhoto(index)}
                className="absolute right-1 top-1 rounded-full bg-background/80 p-0.5 text-foreground hover:bg-background transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          ))}
          {photoFiles.length < MAX_REVIEW_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex aspect-square items-center justify-center rounded-lg border-2 border-dashed border-border bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground transition-colors"
            >
              <ImagePlus size={24} />
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handlePhotoSelect}
          className="hidden"
        />
      </div>

      {/* Review Body */}
      <div>
        <label className="mb-2 block text-sm font-medium text-foreground">
          Review
        </label>
        <Textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Share your thoughts..."
          rows={4}
        />
        <motion.div
          className={cn("mt-1 text-right text-xs", bodyCharColor)}
          animate={{ opacity: bodyCharCount > 0 ? 1 : 0 }}
        >
          {bodyCharCount}/{MAX_REVIEW_BODY_LENGTH}
        </motion.div>
      </div>

      {/* Tags */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className="text-sm font-medium text-foreground">
            Tags
          </label>
          <span className={cn(
            "text-xs",
            tags.length >= 3 ? "text-muted-foreground" : "text-destructive"
          )}>
            {tags.length}/8 (min 3)
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 mb-2">
          {tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button
                type="button"
                onClick={() => handleRemoveTag(tag)}
                className="ml-0.5 hover:text-foreground"
              >
                <X size={12} />
              </button>
            </Badge>
          ))}
        </div>
        {tags.length < 8 && (
          <div className="relative">
            <Input
              value={tagInput}
              onChange={(e) => {
                setTagInput(e.target.value);
                setShowTagSuggestions(true);
              }}
              onFocus={() => setShowTagSuggestions(true)}
              onBlur={() => setTimeout(() => setShowTagSuggestions(false), 200)}
              onKeyDown={handleTagKeyDown}
              placeholder="Add tags..."
            />
            <AnimatePresence>
              {showTagSuggestions && tagSuggestions.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute z-10 mt-1 w-full rounded-md border border-border bg-popover p-1 shadow-lg"
                >
                  {tagSuggestions.slice(0, 6).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleAddTag(tag)}
                      className="w-full rounded-sm px-3 py-1.5 text-left text-sm hover:bg-accent transition-colors"
                    >
                      {tag}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Error Message */}
      {submitError && (
        <p className="text-sm text-destructive">{submitError}</p>
      )}

      {/* Submit */}
      <motion.div whileTap={{ scale: 0.97 }}>
        <Button
          type="submit"
          disabled={!isValid || isSubmitting}
          className="w-full bg-gradient-to-r from-primary to-accent text-primary-foreground font-medium"
          size="lg"
        >
          {isSubmitting ? "Posting..." : "Post Review"}
        </Button>
      </motion.div>
    </form>
  );
}
