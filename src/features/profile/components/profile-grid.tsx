import { cn } from "@/shared/lib/utils";
import { GridItemCard } from "./grid-item-card";
import type { ProfileGridItem, ProfileWithStats } from "@/shared/types/common";

interface ProfileGridProps {
  items: ProfileGridItem[];
  profile: ProfileWithStats;
}

export function ProfileGrid({ items, profile }: ProfileGridProps) {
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
        "auto-rows-[140px] sm:auto-rows-[160px]"
      )}
    >
      {sorted.map((item) => (
        <GridItemCard key={item.id} item={item} isEditing={false} />
      ))}
    </div>
  );
}
