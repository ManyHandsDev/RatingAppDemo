import { NextRequest, NextResponse } from "next/server";
import { isTMDBConfigured, searchTVShows } from "@/shared/lib/tmdb";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");

  if (!isTMDBConfigured()) {
    return NextResponse.json({ results: [], configured: false });
  }
  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchTVShows(query.trim());
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("TMDB TV search error:", err);
    return NextResponse.json({ results: [], configured: true }, { status: 500 });
  }
}
