import { NextRequest, NextResponse } from "next/server";
import { isSpotifyConfigured, searchSpotify } from "@/shared/lib/spotify";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");

  if (!isSpotifyConfigured()) {
    return NextResponse.json({ results: [], configured: false });
  }
  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchSpotify(query.trim(), "show");
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("Spotify podcast search error:", err);
    return NextResponse.json({ results: [], configured: true }, { status: 500 });
  }
}
