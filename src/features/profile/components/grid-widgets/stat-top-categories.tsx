"use client";

import {
  Music,
  Film,
  Utensils,
  BookOpen,
  Trees,
  Gamepad2,
  Tv,
  Podcast,
  Tag,
} from "lucide-react";
import { CATEGORY_COLORS, CATEGORY_COLOR_CLASSES } from "@/shared/lib/constants";
import type { GridStatsData } from "@/shared/types/common";

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  music: Music,
  film: Film,
  utensils: Utensils,
  "book-open": BookOpen,
  trees: Trees,
  "gamepad-2": Gamepad2,
  tv: Tv,
  podcast: Podcast,
};

interface StatTopCategoriesProps {
  categories: GridStatsData["topCategories"];
}

export function StatTopCategories({ categories }: StatTopCategoriesProps) {
  const top = categories.slice(0, 4);

  if (top.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground p-3">
        No reviews yet
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-center gap-2 p-3 bg-gradient-to-br from-card to-primary/5">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Top Categories
      </span>
      <div className="flex flex-wrap gap-1.5">
        {top.map((cat) => {
          const color = CATEGORY_COLORS[cat.slug] ?? "violet";
          const classes = CATEGORY_COLOR_CLASSES[color]?.badge ?? "";
          const Icon = ICON_MAP[cat.icon] ?? Tag;
          return (
            <div
              key={cat.slug}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${classes}`}
            >
              <Icon className="h-3 w-3" />
              <span>{cat.name}</span>
              <span className="opacity-60">{cat.count}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
