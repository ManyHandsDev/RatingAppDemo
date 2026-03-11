"use client";

import { CATEGORY_COLORS } from "@/shared/lib/constants";
import type { GridStatsData } from "@/shared/types/common";

const COLOR_MAP: Record<string, string> = {
  violet: "bg-violet-500",
  blue: "bg-blue-500",
  rose: "bg-rose-500",
  emerald: "bg-emerald-500",
};

interface StatCategoryBreakdownProps {
  breakdown: GridStatsData["categoryBreakdown"];
}

export function StatCategoryBreakdown({
  breakdown,
}: StatCategoryBreakdownProps) {
  const top = breakdown.slice(0, 5);

  if (top.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground p-3">
        No reviews yet
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col justify-center gap-2 p-3 bg-gradient-to-br from-card to-rose-500/5">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Category Split
      </span>
      <div className="space-y-1.5">
        {top.map((cat) => {
          const color = CATEGORY_COLORS[cat.slug] ?? "violet";
          const barClass = COLOR_MAP[color] ?? "bg-violet-500";
          return (
            <div key={cat.slug} className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-20 truncate">
                {cat.name}
              </span>
              <div className="flex-1 h-2.5 rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full ${barClass} transition-all duration-700`}
                  style={{ width: `${cat.percentage}%` }}
                />
              </div>
              <span className="text-xs tabular-nums text-muted-foreground w-8 text-right">
                {cat.percentage}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
