import { env } from "@/shared/config/env";

export interface TMDBSearchResult {
  tmdbId: number;
  name: string;
  overview: string;
  posterUrl: string | null;
  releaseYear: string;
  mediaType: "movie" | "tv";
  genres: string[];
}

// Module-level genre cache
let movieGenreMap: Map<number, string> | null = null;
let tvGenreMap: Map<number, string> | null = null;

export function isTMDBConfigured(): boolean {
  return !!env.TMDB_API_KEY;
}

async function fetchGenreMap(type: "movie" | "tv"): Promise<Map<number, string>> {
  const cached = type === "movie" ? movieGenreMap : tvGenreMap;
  if (cached) return cached;

  const res = await fetch(
    `https://api.themoviedb.org/3/genre/${type}/list?api_key=${env.TMDB_API_KEY}&language=en-US`
  );
  if (!res.ok) return new Map();

  const data = await res.json();
  const map = new Map<number, string>();
  for (const g of data.genres ?? []) {
    map.set(g.id, g.name);
  }

  if (type === "movie") movieGenreMap = map;
  else tvGenreMap = map;
  return map;
}

export async function searchMovies(query: string, limit = 8): Promise<TMDBSearchResult[]> {
  const [res, genreMap] = await Promise.all([
    fetch(
      `https://api.themoviedb.org/3/search/movie?api_key=${env.TMDB_API_KEY}&query=${encodeURIComponent(query)}&page=1&language=en-US`
    ),
    fetchGenreMap("movie"),
  ]);

  if (!res.ok) throw new Error(`TMDB movie search failed: ${res.status}`);
  const data = await res.json();

  return (data.results ?? []).slice(0, limit).map((m: Record<string, unknown>) => ({
    tmdbId: m.id as number,
    name: m.title as string,
    overview: (m.overview as string) ?? "",
    posterUrl: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : null,
    releaseYear: ((m.release_date as string) ?? "").slice(0, 4),
    mediaType: "movie" as const,
    genres: ((m.genre_ids as number[]) ?? []).map((id) => genreMap.get(id) ?? "").filter(Boolean),
  }));
}

export async function searchTVShows(query: string, limit = 8): Promise<TMDBSearchResult[]> {
  const [res, genreMap] = await Promise.all([
    fetch(
      `https://api.themoviedb.org/3/search/tv?api_key=${env.TMDB_API_KEY}&query=${encodeURIComponent(query)}&page=1&language=en-US`
    ),
    fetchGenreMap("tv"),
  ]);

  if (!res.ok) throw new Error(`TMDB TV search failed: ${res.status}`);
  const data = await res.json();

  return (data.results ?? []).slice(0, limit).map((t: Record<string, unknown>) => ({
    tmdbId: t.id as number,
    name: t.name as string,
    overview: (t.overview as string) ?? "",
    posterUrl: t.poster_path ? `https://image.tmdb.org/t/p/w500${t.poster_path}` : null,
    releaseYear: ((t.first_air_date as string) ?? "").slice(0, 4),
    mediaType: "tv" as const,
    genres: ((t.genre_ids as number[]) ?? []).map((id) => genreMap.get(id) ?? "").filter(Boolean),
  }));
}

export async function getMovieKeywords(tmdbId: number): Promise<string[]> {
  const res = await fetch(
    `https://api.themoviedb.org/3/movie/${tmdbId}/keywords?api_key=${env.TMDB_API_KEY}`
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.keywords ?? []).map((k: { name: string }) => k.name.toLowerCase()).slice(0, 10);
}

export async function getTVKeywords(tmdbId: number): Promise<string[]> {
  const res = await fetch(
    `https://api.themoviedb.org/3/tv/${tmdbId}/keywords?api_key=${env.TMDB_API_KEY}`
  );
  if (!res.ok) return [];
  const data = await res.json();
  return (data.results ?? []).map((k: { name: string }) => k.name.toLowerCase()).slice(0, 10);
}
