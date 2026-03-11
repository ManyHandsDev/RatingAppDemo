import { NextResponse } from "next/server";
import { exchangeSpotifyCode } from "@/shared/lib/spotify-user";
import { createAdminClient } from "@/shared/lib/supabase/admin";
import { env } from "@/shared/config/env";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state"); // user ID
  const error = searchParams.get("error");

  const baseUrl = env.NEXT_PUBLIC_APP_URL;

  if (error) {
    return NextResponse.redirect(
      `${baseUrl}/profile/edit?spotify_error=${encodeURIComponent(error)}`
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(
      `${baseUrl}/profile/edit?spotify_error=missing_params`
    );
  }

  try {
    const tokens = await exchangeSpotifyCode(code);
    const supabase = createAdminClient();

    const expiresAt = new Date(
      Date.now() + tokens.expiresIn * 1000
    ).toISOString();

    await supabase.from("spotify_connections").upsert(
      {
        user_id: state,
        spotify_user_id: tokens.spotifyUserId ?? null,
        access_token: tokens.accessToken,
        refresh_token: tokens.refreshToken,
        token_expires_at: expiresAt,
        scopes: "user-read-currently-playing user-read-recently-played",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    return NextResponse.redirect(
      `${baseUrl}/profile/edit?spotify_connected=true`
    );
  } catch (err) {
    console.error("Spotify callback error:", err);
    return NextResponse.redirect(
      `${baseUrl}/profile/edit?spotify_error=token_exchange_failed`
    );
  }
}
