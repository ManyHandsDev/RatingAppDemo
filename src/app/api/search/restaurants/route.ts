import { NextRequest, NextResponse } from "next/server";
import { isYelpConfigured, searchRestaurants } from "@/shared/lib/yelp";

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q");
  const location = request.nextUrl.searchParams.get("location");

  if (!isYelpConfigured()) {
    return NextResponse.json({ results: [], configured: false });
  }
  if (!query || query.trim().length < 2 || !location || location.trim().length < 2) {
    return NextResponse.json({ results: [], configured: true });
  }

  try {
    const results = await searchRestaurants(query.trim(), location.trim());
    return NextResponse.json({ results, configured: true });
  } catch (err) {
    console.error("Yelp search error:", err);
    return NextResponse.json({ results: [], configured: true }, { status: 500 });
  }
}
