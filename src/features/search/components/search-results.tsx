"use client";

import Link from "next/link";
import {
  Star,
  Music,
  Film,
  UtensilsCrossed,
  BookOpen,
  Trees,
  Gamepad2,
  Tv,
  Podcast,
  X,
} from "lucide-react";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { cn } from "@/shared/lib/utils";
import { SEED_CATEGORIES } from "@/shared/lib/constants";
import type { SearchResult } from "@/shared/types/common";
import type { ProfileSearchResult } from "@/features/search/types";
import { SearchEmpty } from "./search-empty";

const CATEGORY_ICON_MAP: Record<string, React.ElementType> = {
  music: Music,
  movies: Film,
  restaurants: UtensilsCrossed,
  books: BookOpen,
  parks: Trees,
  games: Gamepad2,
  "tv-shows": Tv,
  podcasts: Podcast,
};

interface SearchResultsProps {
  results: SearchResult[];
  profileResults: ProfileSearchResult[];
  query: string;
  activeTab: "people" | "items" | "categories";
  selectedCategory: string | null;
  onCategorySelect: (slug: string | null) => void;
}

function highlightMatch(text: string, query: string): React.ReactNode {
  if (!query.trim()) return text;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
  const parts = text.split(regex);
  return parts.map((part, i) =>
    regex.test(part) ? (
      <mark key={i} className="bg-primary/20 text-foreground rounded-sm px-0.5">
        {part}
      </mark>
    ) : (
      part
    )
  );
}

function ItemResultRow({ result, query }: { result: SearchResult; query: string }) {
  return (
    <Link
      href={`/item/${result.id}`}
      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
    >
      {/* Thumbnail */}
      <div className="h-12 w-12 flex-shrink-0 rounded-md bg-muted overflow-hidden">
        {result.imageUrl ? (
          <img
            src={result.imageUrl}
            alt={result.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center text-muted-foreground text-xs">
            No img
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">
          {highlightMatch(result.name, query)}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          <Badge
            variant="secondary"
            className={cn("text-[10px] px-1.5 py-0 capitalize")}
          >
            {result.categorySlug.replace("-", " ")}
          </Badge>
          {result.score > 0 && (
            <div className="flex items-center gap-0.5 text-xs text-muted-foreground">
              <Star className="h-3 w-3 text-star fill-star" />
              <span>{result.score.toFixed(1)}</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

function PeopleResultRow({
  profile,
  query,
}: {
  profile: ProfileSearchResult;
  query: string;
}) {
  const bioSnippet =
    profile.bio.length > 100 ? profile.bio.slice(0, 100) + "..." : profile.bio;

  return (
    <Link
      href={`/profile/${profile.username}`}
      className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 transition-colors"
    >
      <UserAvatar
        src={profile.avatarUrl}
        fallbackName={profile.displayName}
        size="md"
      />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">
          {highlightMatch(profile.displayName, query)}
        </p>
        <p className="text-xs text-muted-foreground truncate">
          @{highlightMatch(profile.username, query)}
        </p>
        {bioSnippet && (
          <p className="text-xs text-muted-foreground/70 truncate mt-0.5">
            {bioSnippet}
          </p>
        )}
      </div>
    </Link>
  );
}

export function SearchResults({
  results,
  profileResults,
  query,
  activeTab,
  selectedCategory,
  onCategorySelect,
}: SearchResultsProps) {
  if (activeTab === "items") {
    if (results.length === 0) {
      return <SearchEmpty query={query} />;
    }
    return (
      <div className="py-1">
        {results.map((result) => (
          <ItemResultRow key={result.id} result={result} query={query} />
        ))}
      </div>
    );
  }

  if (activeTab === "people") {
    if (profileResults.length === 0) {
      return <SearchEmpty query={query} />;
    }
    return (
      <div className="py-1">
        {profileResults.map((profile) => (
          <PeopleResultRow
            key={profile.id}
            profile={profile}
            query={query}
          />
        ))}
      </div>
    );
  }

  if (activeTab === "categories") {
    return (
      <div className="p-3">
        {/* Category filter buttons */}
        <div className="grid grid-cols-4 gap-2 mb-3">
          {SEED_CATEGORIES.map((cat) => {
            const IconComp = CATEGORY_ICON_MAP[cat.slug];
            const isSelected = selectedCategory === cat.slug;

            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() =>
                  onCategorySelect(isSelected ? null : cat.slug)
                }
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border p-2.5 text-xs transition-colors",
                  isSelected
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:border-muted-foreground hover:text-foreground"
                )}
              >
                {IconComp && <IconComp size={18} />}
                <span className="truncate w-full text-center">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Active filter indicator */}
        {selectedCategory && (
          <div className="flex items-center gap-2 mb-3 px-1">
            <span className="text-xs text-muted-foreground">Filtered by:</span>
            <Badge variant="secondary" className="gap-1 capitalize">
              {selectedCategory.replace("-", " ")}
              <button
                type="button"
                onClick={() => onCategorySelect(null)}
                className="ml-0.5 hover:text-foreground"
              >
                <X size={12} />
              </button>
            </Badge>
          </div>
        )}

        {/* Filtered item results */}
        {results.length > 0 ? (
          <div className="border-t border-border">
            {results.map((result) => (
              <ItemResultRow key={result.id} result={result} query={query} />
            ))}
          </div>
        ) : selectedCategory ? (
          <div className="px-4 py-6 text-center text-sm text-muted-foreground">
            No items found in {selectedCategory.replace("-", " ")}
          </div>
        ) : null}
      </div>
    );
  }

  return null;
}
