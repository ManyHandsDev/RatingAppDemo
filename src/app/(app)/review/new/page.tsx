"use client";

import { useSearchParams } from "next/navigation";
import { ReviewForm } from "@/features/review/components/review-form";

export default function NewReviewPage() {
  const searchParams = useSearchParams();
  const itemId = searchParams.get("item");
  const category = searchParams.get("category");
  const spotifyId = searchParams.get("spotifyId");
  const name = searchParams.get("name");
  const artist = searchParams.get("artist");
  const albumArt = searchParams.get("albumArt");

  // Build Spotify pre-fill data if present
  const spotifyPreFill = spotifyId && name ? {
    name,
    externalId: `spotify:track:${spotifyId}`,
    metadata: {
      artist: artist ?? "",
      albumArt: albumArt ?? "",
      spotifyId,
      spotifyType: "track",
    },
    albumArt: albumArt || null,
  } : undefined;

  return (
    <div className="mx-auto max-w-lg py-6">
      <h1 className="font-display text-2xl font-bold text-foreground mb-6">
        New Review
      </h1>
      <ReviewForm
        preselectedItemId={itemId ? Number(itemId) : undefined}
        preselectedCategory={category ?? undefined}
        spotifyPreFill={spotifyPreFill}
      />
    </div>
  );
}
