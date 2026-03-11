import { NextRequest, NextResponse } from "next/server";
import { isRAWGConfigured, searchGames } from "@/shared/lib/rawg";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");

  if (!isRAWGConfigured()) {
    return NextResponse.json({ results: [], configured: false });
  }
  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchGames(query.trim());
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("RAWG search error:", err);
    return NextResponse.json({ results: [], configured: true }, { status: 500 });
  }
}
