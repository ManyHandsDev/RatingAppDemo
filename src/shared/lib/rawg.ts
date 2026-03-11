import { env } from "@/shared/config/env";

export interface RAWGSearchResult {
  rawgId: number;
  name: string;
  released: string | null;
  backgroundImage: string | null;
  platforms: string[];
  genres: string[];
  tags: string[];
  metacritic: number | null;
}

export function isRAWGConfigured(): boolean {
  return !!env.RAWG_API_KEY;
}

export async function searchGames(query: string, limit = 8): Promise<RAWGSearchResult[]> {
  const params = new URLSearchParams({
    search: query,
    key: env.RAWG_API_KEY,
    page_size: String(limit),
  });

  const res = await fetch(`https://api.rawg.io/api/games?${params.toString()}`);
  if (!res.ok) throw new Error(`RAWG search failed: ${res.status}`);

  const data = await res.json();

  return (data.results ?? []).slice(0, limit).map((g: Record<string, unknown>) => ({
    rawgId: g.id as number,
    name: g.name as string,
    released: (g.released as string) ?? null,
    backgroundImage: (g.background_image as string) ?? null,
    platforms: ((g.platforms as Array<{ platform: { name: string } }>) ?? [])
      .map((p) => p.platform.name)
      .slice(0, 5),
    genres: ((g.genres as Array<{ name: string }>) ?? []).map((genre) => genre.name),
    tags: ((g.tags as Array<{ name: string; language?: string }>) ?? [])
      .filter((t) => (t.language ?? "eng") === "eng")
      .map((t) => t.name)
      .slice(0, 10),
    metacritic: (g.metacritic as number) ?? null,
  }));
}
