import { createServerClient } from "@/shared/lib/supabase/server";
import type { SearchResult } from "@/shared/types/common";
import { DEFAULT_PAGE_SIZE } from "@/shared/types/common";
import type { ProfileSearchResult } from "../types";

interface SearchRpcRow {
  id: number;
  name: string;
  description: string | null;
  category_slug: string;
  image_url: string | null;
  score: number;
  match_type: string;
}

function toSearchResult(row: SearchRpcRow): SearchResult {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? "",
    categorySlug: row.category_slug,
    imageUrl: row.image_url,
    score: row.score,
    matchType: row.match_type as "prefix" | "fulltext",
  };
}

export async function searchItems(
  query: string,
  options?: {
    searchType?: "auto" | "prefix" | "fulltext";
    category?: string;
    limit?: number;
  }
): Promise<SearchResult[]> {
  const supabase = await createServerClient();

  const searchType = options?.searchType ?? "auto";
  const limit = options?.limit ?? DEFAULT_PAGE_SIZE;

  const { data, error } = await supabase.rpc("search_items_hybrid", {
    query,
    search_type: searchType,
    limit_count: limit,
    filter_category: options?.category ?? null,
  });

  if (error) {
    throw new Error(`Search failed: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return [];
  }

  return (data as SearchRpcRow[]).map(toSearchResult);
}

export async function searchProfiles(
  query: string,
  limit?: number
): Promise<ProfileSearchResult[]> {
  const supabase = await createServerClient();

  const { data, error } = await supabase.rpc("search_profiles", {
    query: query.trim(),
    limit_count: limit ?? DEFAULT_PAGE_SIZE,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []).map((row: Record<string, unknown>) => ({
    id: row.id as string,
    username: row.username as string,
    displayName: (row.display_name as string | null) ?? (row.username as string),
    avatarUrl: row.avatar_url as string | null,
    bio: (row.bio as string | null) ?? "",
    score: row.score as number,
  }));
}
