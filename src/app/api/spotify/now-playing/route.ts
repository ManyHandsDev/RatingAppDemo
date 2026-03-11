import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/shared/lib/supabase/server";
import {
  getUserAccessToken,
  getCurrentlyPlaying,
  getRecentlyPlayed,
  isSpotifyOAuthConfigured,
} from "@/shared/lib/spotify-user";

export async function GET(request: NextRequest) {
  if (!isSpotifyOAuthConfigured()) {
    return NextResponse.json({ connected: false, currentTrack: null, recentTracks: [] });
  }

  // Allow fetching another user's now-playing (for profile grid widgets)
  const targetUserId = request.nextUrl.searchParams.get("userId");

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  // Use target user ID if provided, otherwise fall back to authenticated user
  const userId = targetUserId || user?.id;

  if (!userId) {
    return NextResponse.json({ connected: false, currentTrack: null, recentTracks: [] });
  }

  const accessToken = await getUserAccessToken(userId);

  if (!accessToken) {
    return NextResponse.json({ connected: false, currentTrack: null, recentTracks: [] });
  }

  try {
    const [currentTrack, recentTracks] = await Promise.all([
      getCurrentlyPlaying(accessToken),
      getRecentlyPlayed(accessToken, 5),
    ]);

    return NextResponse.json({
      connected: true,
      currentTrack,
      recentTracks,
    });
  } catch (err) {
    console.error("Now playing error:", err);
    return NextResponse.json({ connected: true, currentTrack: null, recentTracks: [] });
  }
}
