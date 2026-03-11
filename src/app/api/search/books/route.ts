import { NextRequest, NextResponse } from "next/server";
import { searchBooks } from "@/shared/lib/open-library";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");

  if (!query || query.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchBooks(query.trim());
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("Open Library search error:", err);
    return NextResponse.json({ results: [], configured: true }, { status: 500 });
  }
}
