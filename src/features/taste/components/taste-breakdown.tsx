"use client";

import { motion } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import { CATEGORY_COLORS } from "@/shared/lib/constants";

/** Tailwind color family → HSL CSS variable mapping for category bar fills */
const COLOR_CSS: Record<string, string> = {
  violet: "hsl(263 70% 50%)",
  blue: "hsl(217 91% 60%)",
  rose: "hsl(347 77% 50%)",
  emerald: "hsl(160 84% 39%)",
};

function getCategoryColor(categorySlug: string): string {
  const colorFamily = CATEGORY_COLORS[categorySlug] ?? "violet";
  return COLOR_CSS[colorFamily] ?? COLOR_CSS.violet;
}

interface TasteBreakdownProps {
  breakdown: Array<{
    category: string;
    percent: number;
    sharedCount: number;
  }>;
  className?: string;
}

export function TasteBreakdown({ breakdown, className }: TasteBreakdownProps) {
  if (breakdown.length === 0) {
    return (
      <div className={cn("text-sm text-muted-foreground", className)}>
        No shared categories yet
      </div>
    );
  }

  return (
    <div className={cn("space-y-3", className)}>
      {breakdown.map((item, index) => (
        <div key={item.category} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-foreground capitalize">
              {item.category}
            </span>
            <span className="text-muted-foreground tabular-nums">
              {Math.round(item.percent)}%
              <span className="ml-1 text-xs">
                ({item.sharedCount} shared)
              </span>
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: getCategoryColor(item.category) }}
              initial={{ width: "0%" }}
              animate={{ width: `${Math.min(item.percent, 100)}%` }}
              transition={{
                duration: 0.6,
                delay: index * 0.1,
                ease: [0.16, 1, 0.3, 1],
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
