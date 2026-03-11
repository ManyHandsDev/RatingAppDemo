import { env } from "@/shared/config/env";

export interface SpotifySearchResult {
  spotifyId: string;
  name: string;
  artist: string;
  albumArt: string | null;
  type: "track" | "album" | "artist" | "show";
  albumName?: string;
  releaseYear?: string;
  previewUrl?: string | null;
}

// Module-level token cache
let cachedToken: string | null = null;
let tokenExpiresAt = 0;

export function isSpotifyConfigured(): boolean {
  return !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
}

async function getSpotifyToken(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(
        `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`
      ).toString("base64")}`,
    },
    body: "grant_type=client_credentials",
  });

  if (!res.ok) {
    throw new Error(`Spotify token request failed: ${res.status}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  // Expire 60s early to avoid edge cases
  tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;
  return cachedToken!;
}

export async function searchSpotify(
  query: string,
  type: "track" | "album" | "artist" | "show" = "track",
  limit = 8
): Promise<SpotifySearchResult[]> {
  const token = await getSpotifyToken();

  const params = new URLSearchParams({
    q: query,
    type,
    limit: String(limit),
    market: "US",
  });

  const res = await fetch(
    `https://api.spotify.com/v1/search?${params.toString()}`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (!res.ok) {
    throw new Error(`Spotify search failed: ${res.status}`);
  }

  const data = await res.json();

  if (type === "track" && data.tracks?.items) {
    return data.tracks.items.map((track: Record<string, unknown>) => ({
      spotifyId: track.id as string,
      name: track.name as string,
      artist: ((track.artists as Array<{ name: string }>)?.[0]?.name) ?? "Unknown",
      albumArt: ((track.album as { images?: Array<{ url: string }> })?.images?.[1]?.url) ??
        ((track.album as { images?: Array<{ url: string }> })?.images?.[0]?.url) ?? null,
      type: "track" as const,
      albumName: (track.album as { name?: string })?.name,
      releaseYear: ((track.album as { release_date?: string })?.release_date ?? "").slice(0, 4),
      previewUrl: (track.preview_url as string) ?? null,
    }));
  }

  if (type === "album" && data.albums?.items) {
    return data.albums.items.map((album: Record<string, unknown>) => ({
      spotifyId: album.id as string,
      name: album.name as string,
      artist: ((album.artists as Array<{ name: string }>)?.[0]?.name) ?? "Unknown",
      albumArt: (album.images as Array<{ url: string }>)?.[1]?.url ??
        (album.images as Array<{ url: string }>)?.[0]?.url ?? null,
      type: "album" as const,
      releaseYear: ((album.release_date as string) ?? "").slice(0, 4),
    }));
  }

  if (type === "artist" && data.artists?.items) {
    return data.artists.items.map((artist: Record<string, unknown>) => ({
      spotifyId: artist.id as string,
      name: artist.name as string,
      artist: artist.name as string,
      albumArt: (artist.images as Array<{ url: string }>)?.[1]?.url ??
        (artist.images as Array<{ url: string }>)?.[0]?.url ?? null,
      type: "artist" as const,
    }));
  }

  if (type === "show" && data.shows?.items) {
    return data.shows.items.map((show: Record<string, unknown>) => ({
      spotifyId: show.id as string,
      name: show.name as string,
      artist: (show.publisher as string) ?? "Unknown",
      albumArt: (show.images as Array<{ url: string }>)?.[1]?.url ??
        (show.images as Array<{ url: string }>)?.[0]?.url ?? null,
      type: "show" as const,
    }));
  }

  return [];
}

export function getSpotifyEmbedUrl(
  spotifyId: string,
  type: "track" | "album" | "artist" = "track"
): string {
  return `https://open.spotify.com/embed/${type}/${spotifyId}?utm_source=generator&theme=0`;
}
