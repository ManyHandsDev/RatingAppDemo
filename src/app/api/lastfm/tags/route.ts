import { NextResponse } from "next/server";
import { isLastfmConfigured, getTrackTags, getArtistTags } from "@/shared/lib/lastfm";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const artist = searchParams.get("artist");
  const track = searchParams.get("track");

  if (!isLastfmConfigured()) {
    return NextResponse.json({ tags: [], configured: false });
  }

  if (!artist) {
    return NextResponse.json({ tags: [], configured: true });
  }

  try {
    // If we have both artist and track, get track-level tags (more specific)
    // Fall back to artist-level tags
    let tags: string[] = [];
    if (track) {
      tags = await getTrackTags(artist, track);
    }
    if (tags.length === 0) {
      tags = await getArtistTags(artist);
    }
    return NextResponse.json({ tags, configured: true });
  } catch (err) {
    console.error("Last.fm tags error:", err);
    return NextResponse.json({ tags: [], configured: true, error: "Tag fetch failed" }, { status: 500 });
  }
}
