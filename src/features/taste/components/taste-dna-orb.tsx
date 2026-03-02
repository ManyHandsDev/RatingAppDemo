"use client";

import { Suspense } from "react";
import dynamic from "next/dynamic";
import { cn } from "@/shared/lib/utils";
import { Skeleton } from "@/shared/ui/skeleton";
import type { TasteProfile } from "@/shared/types/common";
import { CATEGORY_COLORS } from "@/shared/lib/constants";

/**
 * Lazy-load the Three.js scene component to avoid SSR issues.
 * Three.js relies on browser APIs (WebGL, canvas) that are not
 * available during server-side rendering.
 */
const OrbScene = dynamic(() => import("./orb-scene").then((m) => m), {
  ssr: false,
  loading: () => null,
});

/** Map category color families to actual hex colors for the orb */
const ORB_COLOR_MAP: Record<string, string> = {
  violet: "#8B5CF6",
  blue: "#3B82F6",
  rose: "#E11D48",
  emerald: "#10B981",
};

/** Derive color bands from taste profile categories */
function computeColorBands(
  profile: TasteProfile
): Array<{ color: string; weight: number }> {
  if (profile.categories.length === 0) {
    return [{ color: "#6366F1", weight: 1 }];
  }

  const totalReviews = profile.totalReviews || 1;

  return profile.categories.map((cat) => {
    const colorFamily = CATEGORY_COLORS[cat.slug] ?? "violet";
    const color = ORB_COLOR_MAP[colorFamily] ?? "#8B5CF6";
    const weight = cat.reviewCount / totalReviews;
    return { color, weight: Math.max(weight, 0.05) };
  });
}

interface TasteDnaOrbProps {
  tasteProfile: TasteProfile;
  size?: number; // px, default 300
  interactive?: boolean; // allow rotation via drag, default true
  className?: string;
}

export function TasteDnaOrb({
  tasteProfile,
  size = 300,
  interactive = true,
  className,
}: TasteDnaOrbProps) {
  const colorBands = computeColorBands(tasteProfile);

  return (
    <div
      className={cn("relative", className)}
      style={{ width: size, height: size }}
    >
      <Suspense
        fallback={
          <Skeleton className="w-full h-full rounded-full" />
        }
      >
        <OrbScene
          colorBands={colorBands}
          size={size}
          interactive={interactive}
        />
      </Suspense>
    </div>
  );
}
