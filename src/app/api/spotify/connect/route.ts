import { NextResponse } from "next/server";
import { createServerClient } from "@/shared/lib/supabase/server";
import { isSpotifyOAuthConfigured, getSpotifyAuthUrl } from "@/shared/lib/spotify-user";

export async function GET() {
  if (!isSpotifyOAuthConfigured()) {
    return NextResponse.json({ error: "Spotify not configured" }, { status: 503 });
  }

  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_APP_URL));
  }

  const authUrl = getSpotifyAuthUrl(user.id);
  return NextResponse.redirect(authUrl);
}
