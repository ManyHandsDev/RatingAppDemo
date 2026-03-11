import { cn } from "@/shared/lib/utils";
import { GridItemCard } from "./grid-item-card";
import type { ProfileGridItem, ProfileWithStats, GridStatsData } from "@/shared/types/common";

interface ProfileGridProps {
  items: ProfileGridItem[];
  profile: ProfileWithStats;
  gridStatsData?: GridStatsData;
  profileUserId?: string;
}

export function ProfileGrid({ items, profile, gridStatsData, profileUserId }: ProfileGridProps) {
  if (items.length === 0) {
    return null;
  }

  // Sort items by position
  const sorted = [...items].sort((a, b) => a.position - b.position);

  return (
    <div
      className={cn(
        "grid gap-3",
        "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
        "auto-rows-[140px] sm:auto-rows-[170px]",
        "[grid-auto-flow:dense]"
      )}
    >
      {sorted.map((item) => (
        <GridItemCard
          key={item.id}
          item={item}
          isEditing={false}
          gridStatsData={gridStatsData}
          profileUserId={profileUserId}
        />
      ))}
    </div>
  );
}
