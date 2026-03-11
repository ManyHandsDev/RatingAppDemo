"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ProfileHeader } from "@/features/profile/components/profile-header";
import { ProfileGrid } from "@/features/profile/components/profile-grid";
import { ProfileStats } from "@/features/profile/components/profile-stats";
import { ProfileReviews } from "@/features/profile/components/profile-reviews";
import { SharedReviews } from "@/features/profile/components/shared-reviews";
import { TasteRadar } from "@/features/taste/components/taste-radar";
import { TasteBreakdown } from "@/features/taste/components/taste-breakdown";
import { VibeMatchRing } from "@/features/taste/components/vibe-match-ring";
import { followUser, unfollowUser } from "@/features/profile/actions/profile-actions";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Separator } from "@/shared/ui/separator";
import type {
  ProfileWithStats,
  ProfileGridItem,
  TasteProfile,
  VibeMatch,
  GridStatsData,
  ReviewWithAuthor,
} from "@/shared/types/common";

interface SharedReview {
  itemId: number;
  itemName: string;
  categorySlug: string;
  imageUrl: string | null;
  viewerScore: number;
  viewerTitle: string;
  profileScore: number;
  profileTitle: string;
}

interface ProfilePageClientProps {
  profile: ProfileWithStats;
  gridItems: ProfileGridItem[];
  tasteProfile: TasteProfile;
  vibeMatch: VibeMatch | null;
  isFollowing: boolean;
  isOwnProfile: boolean;
  gridStatsData?: GridStatsData;
  userReviews: ReviewWithAuthor[];
  sharedReviews: SharedReview[];
}

export function ProfilePageClient({
  profile,
  gridItems,
  tasteProfile,
  vibeMatch,
  isFollowing: initialIsFollowing,
  isOwnProfile,
  gridStatsData,
  userReviews,
  sharedReviews,
}: ProfilePageClientProps) {
  const router = useRouter();
  const [isFollowing, setIsFollowing] = useState(initialIsFollowing);
  const [isPending, startTransition] = useTransition();

  const handleFollow = () => {
    startTransition(async () => {
      const result = await followUser(profile.id);
      if (result.success) {
        setIsFollowing(true);
        router.refresh();
      }
    });
  };

  const handleUnfollow = () => {
    startTransition(async () => {
      const result = await unfollowUser(profile.id);
      if (result.success) {
        setIsFollowing(false);
        router.refresh();
      }
    });
  };

  const radarData = tasteProfile.categories.map((cat) => ({
    category: cat.name,
    score: cat.averageScore,
  }));

  return (
    <div className="space-y-6">
      {/* Profile Header with avatar, name, bio, stats, follow/edit */}
      <ProfileHeader
        profile={profile}
        isOwnProfile={isOwnProfile}
        isFollowing={isFollowing}
        vibeMatch={vibeMatch}
        onFollow={handleFollow}
        onUnfollow={handleUnfollow}
      />

      {/* Stats row */}
      <ProfileStats
        reviewCount={profile.reviewCount}
        followerCount={profile.followerCount}
        followingCount={profile.followingCount}
      />

      {/* Profile Grid */}
      {gridItems.length > 0 && (
        <section>
          <h2 className="font-display text-lg font-semibold mb-3">Grid</h2>
          <ProfileGrid items={gridItems} profile={profile} gridStatsData={gridStatsData} profileUserId={profile.id} />
        </section>
      )}

      <Separator />

      {/* Taste Profile Radar */}
      {radarData.length > 0 && (
        <section>
          <h2 className="font-display text-lg font-semibold mb-3">
            Taste Profile
          </h2>
          <Card>
            <CardContent className="pt-6">
              <TasteRadar data={radarData} size="md" />
            </CardContent>
          </Card>
        </section>
      )}

      {/* Vibe Match Section (only when viewing another user's profile) */}
      {!isOwnProfile && vibeMatch && (
        <>
          <Separator />

          <section className="space-y-4">
            <h2 className="font-display text-lg font-semibold">
              Vibe Compatibility
            </h2>

            {/* Overall match ring + stats */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-6">
                  <VibeMatchRing
                    percentage={vibeMatch.overallPercent}
                    size={100}
                    strokeWidth={8}
                  />
                  <div className="space-y-1">
                    <p className="text-2xl font-display font-bold">
                      {vibeMatch.overallPercent}% Match
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Based on {vibeMatch.sharedRatings} shared rating
                      {vibeMatch.sharedRatings !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Per-category breakdown */}
            {vibeMatch.categoryBreakdown.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Category Breakdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <TasteBreakdown breakdown={vibeMatch.categoryBreakdown} />
                </CardContent>
              </Card>
            )}
          </section>
        </>
      )}

      {/* Shared Reviews (items you both reviewed) */}
      {!isOwnProfile && sharedReviews.length > 0 && (
        <>
          <Separator />
          <SharedReviews
            reviews={sharedReviews}
            viewerName="You"
            profileName={profile.displayName}
          />
        </>
      )}

      {/* All Reviews */}
      <Separator />
      <ProfileReviews
        reviews={userReviews}
        displayName={profile.displayName}
        isOwnProfile={isOwnProfile}
      />
    </div>
  );
}
