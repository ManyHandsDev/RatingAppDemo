import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getProfileByUsername, getProfileGrid, getIsFollowing, getGridStatsData, getUserReviews, getSharedReviews } from "@/features/profile/lib/profile-queries";
import { getTasteProfile, getVibeMatch } from "@/features/taste/lib/taste-queries";
import { createServerClient } from "@/shared/lib/supabase/server";
import { ProfilePageClient } from "./profile-page-client";

interface ProfilePageProps {
  params: Promise<{ username: string }>;
}

export async function generateMetadata({ params }: ProfilePageProps): Promise<Metadata> {
  const { username } = await params;
  const profile = await getProfileByUsername(username);
  if (!profile) {
    return { title: "Profile Not Found — Vibe" };
  }
  return {
    title: `@${profile.username} — Vibe`,
    description: profile.bio || `Check out ${profile.displayName}'s taste profile on Vibe.`,
  };
}

export default async function ProfilePage({ params }: ProfilePageProps) {
  const { username } = await params;
  const profile = await getProfileByUsername(username);

  if (!profile) {
    notFound();
  }

  // Get current user session
  const supabase = await createServerClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();
  const currentUserId = authUser?.id ?? null;
  const isOwnProfile = currentUserId === profile.id;

  // Fetch data in parallel
  const [gridItems, tasteProfile, vibeMatch, isFollowing, userReviews, sharedReviews] = await Promise.all([
    getProfileGrid(profile.id),
    getTasteProfile(profile.id),
    !isOwnProfile && currentUserId
      ? getVibeMatch(currentUserId, profile.id)
      : Promise.resolve(null),
    !isOwnProfile && currentUserId
      ? getIsFollowing(currentUserId, profile.id)
      : Promise.resolve(false),
    getUserReviews(profile.id),
    !isOwnProfile && currentUserId
      ? getSharedReviews(currentUserId, profile.id)
      : Promise.resolve([]),
  ]);

  // Conditionally compute grid stats if any stat widgets are present
  const hasStatWidgets = gridItems.some((item) => item.type.startsWith("stat_"));
  const gridStatsData = hasStatWidgets
    ? await getGridStatsData(profile.id, tasteProfile)
    : undefined;

  return (
    <ProfilePageClient
      profile={profile}
      gridItems={gridItems}
      tasteProfile={tasteProfile}
      vibeMatch={vibeMatch}
      isFollowing={isFollowing}
      isOwnProfile={isOwnProfile}
      gridStatsData={gridStatsData}
      userReviews={userReviews}
      sharedReviews={sharedReviews}
    />
  );
}
