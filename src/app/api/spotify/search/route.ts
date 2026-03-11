import { NextResponse } from "next/server";
import { isSpotifyConfigured, searchSpotify } from "@/shared/lib/spotify";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");
  const type = (searchParams.get("type") as "track" | "album" | "artist") ?? "track";

  if (!isSpotifyConfigured()) {
    return NextResponse.json({ results: [], configured: false });
  }

  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchSpotify(query.trim(), type);
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("Spotify search error:", err);
    return NextResponse.json({ results: [], configured: true, error: "Search failed" }, { status: 500 });
  }
}
