import { env } from "@/shared/config/env";

const LASTFM_BASE = "https://ws.audioscrobbler.com/2.0/";

// Tags to filter out (too generic or noisy)
const NOISE_TAGS = new Set([
  "seen live", "favorites", "favourite", "all time favorite",
  "under 2000 listeners", "check out", "spotify",
]);

export function isLastfmConfigured(): boolean {
  return !!env.LASTFM_API_KEY;
}

async function fetchTags(params: Record<string, string>): Promise<string[]> {
  const url = new URL(LASTFM_BASE);
  url.searchParams.set("api_key", env.LASTFM_API_KEY);
  url.searchParams.set("format", "json");
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString());
  if (!res.ok) return [];

  const data = await res.json();
  const tags: Array<{ name: string; count: number }> =
    data.toptags?.tag ?? data.tags?.tag ?? [];

  return tags
    .filter((t) => !NOISE_TAGS.has(t.name.toLowerCase()))
    .slice(0, 10)
    .map((t) => t.name.toLowerCase());
}

export async function getTrackTags(
  artist: string,
  track: string
): Promise<string[]> {
  return fetchTags({
    method: "track.gettoptags",
    artist,
    track,
  });
}

export async function getArtistTags(artist: string): Promise<string[]> {
  return fetchTags({
    method: "artist.gettoptags",
    artist,
  });
}
