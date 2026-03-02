"use client";

import { Star } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import type { StarSize } from "@/features/review/types";

const STAR_SIZES: Record<StarSize, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

interface StarDisplayProps {
  value: number;
  size?: StarSize;
  className?: string;
}

export function StarDisplay({
  value,
  size = "md",
  className,
}: StarDisplayProps) {
  const starSize = STAR_SIZES[size];

  return (
    <div className={cn("inline-flex items-center gap-0.5", className)} aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => {
        const fillLevel = Math.max(0, Math.min(1, value - i));

        return (
          <span key={i} className="relative inline-block">
            {/* Empty star background */}
            <Star
              size={starSize}
              className="text-muted"
              strokeWidth={1.5}
            />
            {/* Filled star overlay with clip for half-star support */}
            {fillLevel > 0 && (
              <Star
                size={starSize}
                className="absolute inset-0 text-star"
                fill="currentColor"
                strokeWidth={1.5}
                style={{
                  clipPath:
                    fillLevel < 1
                      ? `inset(0 ${(1 - fillLevel) * 100}% 0 0)`
                      : undefined,
                }}
              />
            )}
          </span>
        );
      })}
    </div>
  );
}
