import { NextRequest, NextResponse } from "next/server";
import { isTMDBConfigured, getMovieKeywords } from "@/shared/lib/tmdb";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");

  if (!isTMDBConfigured() || !id) {
    return NextResponse.json({ tags: [] });
  }

  try {
    const tags = await getMovieKeywords(Number(id));
    return NextResponse.json({ tags });
  } catch {
    return NextResponse.json({ tags: [] });
  }
}
