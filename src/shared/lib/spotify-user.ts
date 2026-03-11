/**
 * User-level Spotify API (Authorization Code flow)
 *
 * Handles OAuth token exchange, refresh, and user-scoped endpoints
 * like currently-playing and recently-played.
 */

import { env } from "@/shared/config/env";
import { createAdminClient } from "@/shared/lib/supabase/admin";

const SPOTIFY_AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
const SPOTIFY_TOKEN_URL = "https://accounts.spotify.com/api/token";
const SPOTIFY_API_BASE = "https://api.spotify.com/v1";

const SCOPES = "user-read-currently-playing user-read-recently-played";

/** Spotify requires HTTPS for non-IP redirect URIs, so swap localhost → 127.0.0.1 */
function getRedirectUri(): string {
  return `${env.NEXT_PUBLIC_APP_URL.replace("localhost", "127.0.0.1")}/api/spotify/callback`;
}

export interface SpotifyTrack {
  spotifyId: string;
  name: string;
  artist: string;
  albumName: string;
  albumArt: string | null;
  isPlaying?: boolean;
  playedAt?: string;
}

export function isSpotifyOAuthConfigured(): boolean {
  return !!(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
}

/**
 * Build the Spotify authorization URL. The `state` param carries
 * the Supabase user ID so the callback can associate tokens.
 */
export function getSpotifyAuthUrl(userId: string): string {
  const redirectUri = getRedirectUri();
  const params = new URLSearchParams({
    response_type: "code",
    client_id: env.SPOTIFY_CLIENT_ID,
    scope: SCOPES,
    redirect_uri: redirectUri,
    state: userId,
    show_dialog: "true",
  });
  return `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}`;
}

/**
 * Exchange an authorization code for access + refresh tokens.
 */
export async function exchangeSpotifyCode(code: string): Promise<{
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  spotifyUserId?: string;
}> {
  const redirectUri = getRedirectUri();

  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(
        `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`
      ).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Spotify token exchange failed: ${res.status} ${text}`);
  }

  const data = await res.json();

  // Fetch the user's Spotify profile to get their ID
  let spotifyUserId: string | undefined;
  try {
    const profileRes = await fetch(`${SPOTIFY_API_BASE}/me`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    if (profileRes.ok) {
      const profile = await profileRes.json();
      spotifyUserId = profile.id;
    }
  } catch {
    // Non-critical — we just won't store the Spotify user ID
  }

  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: data.expires_in,
    spotifyUserId,
  };
}

/**
 * Refresh an expired access token.
 */
async function refreshSpotifyToken(refreshToken: string): Promise<{
  accessToken: string;
  expiresIn: number;
}> {
  const res = await fetch(SPOTIFY_TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Authorization: `Basic ${Buffer.from(
        `${env.SPOTIFY_CLIENT_ID}:${env.SPOTIFY_CLIENT_SECRET}`
      ).toString("base64")}`,
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    }),
  });

  if (!res.ok) {
    throw new Error(`Spotify token refresh failed: ${res.status}`);
  }

  const data = await res.json();
  return {
    accessToken: data.access_token,
    expiresIn: data.expires_in,
  };
}

/**
 * Get a valid access token for a user, auto-refreshing if needed.
 * Uses admin client to bypass RLS for token storage.
 * Returns null if user has no Spotify connection.
 */
export async function getUserAccessToken(
  userId: string
): Promise<string | null> {
  const supabase = createAdminClient();

  const { data: conn, error } = await supabase
    .from("spotify_connections")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !conn) return null;

  const expiresAt = new Date(conn.token_expires_at).getTime();
  const now = Date.now();

  // If token still valid (with 5 min buffer), return it
  if (now < expiresAt - 5 * 60 * 1000) {
    return conn.access_token;
  }

  // Refresh the token
  try {
    const refreshed = await refreshSpotifyToken(conn.refresh_token);

    const newExpiresAt = new Date(
      Date.now() + refreshed.expiresIn * 1000
    ).toISOString();

    await supabase
      .from("spotify_connections")
      .update({
        access_token: refreshed.accessToken,
        token_expires_at: newExpiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", userId);

    return refreshed.accessToken;
  } catch {
    // Refresh failed — token likely revoked. Delete the connection.
    await supabase
      .from("spotify_connections")
      .delete()
      .eq("user_id", userId);
    return null;
  }
}

/**
 * Get the currently playing track for a user.
 */
export async function getCurrentlyPlaying(
  accessToken: string
): Promise<SpotifyTrack | null> {
  const res = await fetch(
    `${SPOTIFY_API_BASE}/me/player/currently-playing`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  // 204 = nothing playing
  if (res.status === 204 || !res.ok) return null;

  const data = await res.json();
  if (!data.item || data.currently_playing_type !== "track") return null;

  const track = data.item;
  return {
    spotifyId: track.id,
    name: track.name,
    artist: track.artists?.[0]?.name ?? "Unknown",
    albumName: track.album?.name ?? "",
    albumArt: track.album?.images?.[1]?.url ?? track.album?.images?.[0]?.url ?? null,
    isPlaying: data.is_playing,
  };
}

/**
 * Get recently played tracks for a user.
 */
export async function getRecentlyPlayed(
  accessToken: string,
  limit = 5
): Promise<SpotifyTrack[]> {
  const res = await fetch(
    `${SPOTIFY_API_BASE}/me/player/recently-played?limit=${limit}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  if (!res.ok) return [];

  const data = await res.json();
  const items: Array<{ track: Record<string, unknown>; played_at: string }> =
    data.items ?? [];

  return items.map((item) => {
    const track = item.track;
    return {
      spotifyId: track.id as string,
      name: track.name as string,
      artist:
        ((track.artists as Array<{ name: string }>)?.[0]?.name) ?? "Unknown",
      albumName: (track.album as { name?: string })?.name ?? "",
      albumArt:
        ((track.album as { images?: Array<{ url: string }> })?.images?.[1]
          ?.url) ??
        ((track.album as { images?: Array<{ url: string }> })?.images?.[0]
          ?.url) ??
        null,
      playedAt: item.played_at,
    };
  });
}
