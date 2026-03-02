"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X } from "lucide-react";
import { Input } from "@/shared/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/shared/ui/tabs";
import { useDebounce } from "@/shared/hooks/use-debounce";
import { cn } from "@/shared/lib/utils";
import { createBrowserClient } from "@/shared/lib/supabase/client";
import type { SearchResult } from "@/shared/types/common";
import type { ProfileSearchResult } from "@/features/search/types";
import { SearchResults } from "./search-results";
import { SearchEmpty } from "./search-empty";

type SearchTab = "items" | "people" | "categories";

export function SearchBar({ className }: { className?: string }) {
  const [query, setQuery] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [profileResults, setProfileResults] = useState<ProfileSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [activeTab, setActiveTab] = useState<SearchTab>("items");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debouncedQuery = useDebounce(query, 300);

  // Perform search when debounced query or selected category changes
  useEffect(() => {
    if (!debouncedQuery.trim()) {
      setResults([]);
      setProfileResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    async function doSearch() {
      try {
        const supabase = createBrowserClient();

        // Run item search and profile search in parallel
        const [itemsResult, profilesResult] = await Promise.all([
          supabase.rpc("search_items_hybrid", {
            query: debouncedQuery,
            search_type: "auto",
            limit_count: 20,
            filter_category: selectedCategory ?? null,
          }),
          supabase.rpc("search_profiles", {
            query: debouncedQuery.trim(),
            limit_count: 20,
          }),
        ]);

        if (cancelled) return;

        // Map item results
        if (itemsResult.error) {
          console.error("Item search error:", itemsResult.error.message);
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
          console.error("Profile search error:", profilesResult.error.message);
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
      } catch {
        if (!cancelled) {
          setResults([]);
          setProfileResults([]);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }

    doSearch();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, selectedCategory]);

  // Close on Escape
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setIsFocused(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleClear = useCallback(() => {
    setQuery("");
    setResults([]);
    setProfileResults([]);
    setSelectedCategory(null);
    inputRef.current?.focus();
  }, []);

  const handleCategorySelect = useCallback((slug: string | null) => {
    setSelectedCategory(slug);
  }, []);

  const showDropdown = isFocused && query.trim().length > 0;
  const hasResults = results.length > 0 || profileResults.length > 0;

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      {/* Backdrop overlay */}
      <AnimatePresence>
        {isFocused && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-background/60 backdrop-blur-sm"
            onClick={() => setIsFocused(false)}
          />
        )}
      </AnimatePresence>

      {/* Search input container */}
      <motion.div
        className="relative z-50"
        animate={{
          width: isFocused ? "100%" : "100%",
        }}
        transition={{ type: "spring", stiffness: 400, damping: 30 }}
      >
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => setIsFocused(true)}
            placeholder="Search items, people, categories..."
            className={cn(
              "pl-9 pr-9 transition-all duration-200",
              isFocused &&
                "ring-2 ring-ring ring-offset-2 ring-offset-background"
            )}
          />
          {query.length > 0 && (
            <button
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Dropdown results */}
        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              className="absolute top-full left-0 right-0 mt-2 rounded-lg border border-border bg-card shadow-lg overflow-hidden max-h-[70vh] overflow-y-auto"
            >
              {isSearching ? (
                <div className="p-6 flex items-center justify-center">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
                  <span className="ml-2 text-sm text-muted-foreground">
                    Searching...
                  </span>
                </div>
              ) : hasResults || activeTab === "categories" ? (
                <Tabs
                  value={activeTab}
                  onValueChange={(v) => setActiveTab(v as SearchTab)}
                >
                  <div className="px-3 pt-3">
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
                  </div>
                  <TabsContent value="items" className="p-0 mt-0">
                    <SearchResults
                      results={results}
                      profileResults={profileResults}
                      query={query}
                      activeTab="items"
                      selectedCategory={selectedCategory}
                      onCategorySelect={handleCategorySelect}
                    />
                  </TabsContent>
                  <TabsContent value="people" className="p-0 mt-0">
                    <SearchResults
                      results={results}
                      profileResults={profileResults}
                      query={query}
                      activeTab="people"
                      selectedCategory={selectedCategory}
                      onCategorySelect={handleCategorySelect}
                    />
                  </TabsContent>
                  <TabsContent value="categories" className="p-0 mt-0">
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
              ) : (
                <SearchEmpty query={query} />
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
