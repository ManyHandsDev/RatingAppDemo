import { Suspense } from "react";
import { createServerClient } from "@/shared/lib/supabase/server";
import { getTrendingItems, getDiscoverySuggestions, getRecommendedItems } from "@/features/discovery/lib/discovery-queries";
import { DiscoverPageClient } from "./discover-page-client";
import type { ProfileWithStats, ItemWithStats } from "@/shared/types/common";

export default async function DiscoverPage() {
  const supabase = await createServerClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  const currentUserId = authUser?.id ?? null;

  // Fetch initial data server-side
  const [trendingItems, suggestions, recommended] = await Promise.all([
    getTrendingItems(undefined, 12),
    currentUserId
      ? getDiscoverySuggestions(currentUserId, 8)
      : Promise.resolve([]),
    currentUserId
      ? getRecommendedItems(currentUserId, 12)
      : Promise.resolve([]),
  ]);

  return (
    <Suspense>
      <DiscoverPageClient
        initialTrending={trendingItems}
        initialSuggestions={suggestions}
        initialRecommended={recommended}
        currentUserId={currentUserId}
      />
    </Suspense>
  );
}
