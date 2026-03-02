"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Clock, TrendingUp, X } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { Badge } from "@/shared/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { Separator } from "@/shared/ui/separator";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import { cn } from "@/shared/lib/utils";
import { DEBOUNCE, STARTER_TAGS, SEED_CATEGORIES } from "@/shared/lib/constants";
import { SearchResults } from "@/features/search/components/search-results";
import { SearchEmpty } from "@/features/search/components/search-empty";
import type { SearchResult } from "@/shared/types/common";
import type { ProfileSearchResult } from "@/features/search/types";

const RECENT_SEARCHES_KEY = "vibe-recent-searches";
const MAX_RECENT_SEARCHES = 8;

type SearchTab = "items" | "people" | "categories";

function getRecentSearches(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function addRecentSearch(query: string) {
  if (typeof window === "undefined") return;
  try {
    const searches = getRecentSearches().filter((s) => s !== query);
    searches.unshift(query);
    localStorage.setItem(
      RECENT_SEARCHES_KEY,
      JSON.stringify(searches.slice(0, MAX_RECENT_SEARCHES))
    );
  } catch {
    // localStorage unavailable
  }
}

function clearRecentSearches() {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  } catch {
    // localStorage unavailable
  }
}

export default function SearchPage() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";

  const [query, setQuery] = useState(initialQuery);
  const [activeTab, setActiveTab] = useState<SearchTab>("items");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [profileResults, setProfileResults] = useState<ProfileSearchResult[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const debouncedQuery = useDebounce(query, DEBOUNCE.search);

  // Load recent searches on mount
  useEffect(() => {
    setRecentSearches(getRecentSearches());
  }, []);

  // Perform search when debounced query or selected category changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setProfileResults([]);
      setIsSearching(false);
      return;
    }

    async function performSearch() {
      setIsSearching(true);
      try {
        const supabase = createBrowserClient();

        const searchType =
          debouncedQuery.length <= 3 ? "prefix" : "auto";

        // Run item search and profile search in parallel
        const [itemsResult, profilesResult] = await Promise.all([
          supabase.rpc("search_items_hybrid", {
            query: debouncedQuery,
            search_type: searchType,
            limit_count: 20,
            filter_category: selectedCategory ?? null,
          }),
          supabase.rpc("search_profiles", {
            query: debouncedQuery.trim(),
            limit_count: 20,
          }),
        ]);

        // Map item results
        if (itemsResult.error) {
          console.error("Search error:", itemsResult.error);
          setResults([]);
        } else {
          const mapped: SearchResult[] = (itemsResult.data ?? []).map(
            (row: {
              id: number;
              name: string;
              description: string | null;
              category_slug: string;
              image_url: string | null;
              score: number;
              match_type: string;
            }) => ({
              id: row.id,
              name: row.name,
              description: row.description ?? "",
              categorySlug: row.category_slug,
              imageUrl: row.image_url,
              score: row.score,
              matchType: row.match_type as "prefix" | "fulltext",
            })
          );
          setResults(mapped);
        }

        // Map profile results
        if (profilesResult.error) {
          console.error("Profile search error:", profilesResult.error);
          setProfileResults([]);
        } else {
          const mapped: ProfileSearchResult[] = (profilesResult.data ?? []).map(
            (row: Record<string, unknown>) => ({
              id: row.id as string,
              username: row.username as string,
              displayName: (row.display_name as string | null) ?? (row.username as string),
              avatarUrl: row.avatar_url as string | null,
              bio: (row.bio as string | null) ?? "",
              score: row.score as number,
            })
          );
          setProfileResults(mapped);
        }

        // Save to recent searches
        if (debouncedQuery.length >= 2) {
          addRecentSearch(debouncedQuery);
          setRecentSearches(getRecentSearches());
        }
      } catch (err) {
        console.error("Search failed:", err);
        setResults([]);
        setProfileResults([]);
      } finally {
        setIsSearching(false);
      }
    }

    performSearch();
  }, [debouncedQuery, selectedCategory]);

  const handleClearQuery = useCallback(() => {
    setQuery("");
    setResults([]);
    setProfileResults([]);
    setSelectedCategory(null);
    inputRef.current?.focus();
  }, []);

  const handleRecentClick = useCallback((search: string) => {
    setQuery(search);
    inputRef.current?.focus();
  }, []);

  const handleClearRecent = useCallback(() => {
    clearRecentSearches();
    setRecentSearches([]);
  }, []);

  const handleTagClick = useCallback((tag: string) => {
    setQuery(tag);
    inputRef.current?.focus();
  }, []);

  const handleCategorySelect = useCallback((slug: string | null) => {
    setSelectedCategory(slug);
  }, []);

  const showIdleState = !query.trim() && !isSearching;
  const showResults = query.trim().length > 0 && (results.length > 0 || profileResults.length > 0);
  const showEmpty =
    query.trim().length > 0 && results.length === 0 && profileResults.length === 0 && !isSearching;

  // Collect trending tags from all categories
  const trendingTags = SEED_CATEGORIES.flatMap((cat) => {
    const tags = STARTER_TAGS[cat.slug];
    return tags ? tags.slice(0, 2).map((t) => ({ tag: t, category: cat.name })) : [];
  }).slice(0, 12);

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setTimeout(() => setIsFocused(false), 200)}
          placeholder="Search items, people, categories..."
          className="pl-9 pr-9"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={handleClearQuery}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Loading indicator */}
      {isSearching && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground px-1">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          >
            <Search className="h-3.5 w-3.5" />
          </motion.div>
          Searching...
        </div>
      )}

      {/* Search Results with Tabs */}
      {showResults && (
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as SearchTab)}
        >
          <TabsList className="w-full">
            <TabsTrigger value="items" className="flex-1">
              Items
            </TabsTrigger>
            <TabsTrigger value="people" className="flex-1">
              People
            </TabsTrigger>
            <TabsTrigger value="categories" className="flex-1">
              Categories
            </TabsTrigger>
          </TabsList>
          <TabsContent value="items" className="mt-3">
            <SearchResults
              results={results}
              profileResults={profileResults}
              query={query}
              activeTab="items"
              selectedCategory={selectedCategory}
              onCategorySelect={handleCategorySelect}
            />
          </TabsContent>
          <TabsContent value="people" className="mt-3">
            <SearchResults
              results={results}
              profileResults={profileResults}
              query={query}
              activeTab="people"
              selectedCategory={selectedCategory}
              onCategorySelect={handleCategorySelect}
            />
          </TabsContent>
          <TabsContent value="categories" className="mt-3">
            <SearchResults
              results={results}
              profileResults={profileResults}
              query={query}
              activeTab="categories"
              selectedCategory={selectedCategory}
              onCategorySelect={handleCategorySelect}
            />
          </TabsContent>
        </Tabs>
      )}

      {/* Empty State */}
      {showEmpty && <SearchEmpty query={query} />}

      {/* Idle State: Recent Searches + Trending Tags */}
      <AnimatePresence>
        {showIdleState && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <section>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    Recent Searches
                  </div>
                  <button
                    type="button"
                    onClick={handleClearRecent}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Clear all
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.map((search) => (
                    <button
                      key={search}
                      type="button"
                      onClick={() => handleRecentClick(search)}
                      className="inline-flex items-center rounded-md border border-border bg-card px-3 py-1.5 text-sm text-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                    >
                      {search}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <Separator />

            {/* Trending Tags */}
            <section>
              <div className="flex items-center gap-2 text-sm font-medium text-foreground mb-3">
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
                Trending Tags
              </div>
              <div className="flex flex-wrap gap-2">
                {trendingTags.map(({ tag, category }) => (
                  <button
                    key={`${category}-${tag}`}
                    type="button"
                    onClick={() => handleTagClick(tag)}
                  >
                    <Badge variant="secondary" className="cursor-pointer hover:bg-primary/10 transition-colors">
                      #{tag}
                    </Badge>
                  </button>
                ))}
              </div>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
