"use client";

import { useEffect, useRef, useState } from "react";
import { Star } from "lucide-react";

interface StatAvgRatingProps {
  averageRating: number;
}

export function StatAvgRating({ averageRating }: StatAvgRatingProps) {
  const [displayed, setDisplayed] = useState(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (hasAnimated.current) {
      setDisplayed(averageRating);
      return;
    }
    hasAnimated.current = true;
    const duration = 1000;
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * averageRating * 10) / 10);
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [averageRating]);

  const fullStars = Math.floor(averageRating);
  const hasHalf = averageRating - fullStars >= 0.25;

  return (
    <div className="h-full flex flex-col items-center justify-center gap-1.5 p-3 bg-gradient-to-br from-card to-amber-500/5">
      <span className="font-display font-bold text-3xl tabular-nums text-foreground">
        {displayed.toFixed(1)}
      </span>
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <Star
            key={i}
            className={`h-3.5 w-3.5 ${
              i < fullStars
                ? "text-amber-400 fill-amber-400"
                : i === fullStars && hasHalf
                  ? "text-amber-400 fill-amber-400/50"
                  : "text-muted-foreground/30"
            }`}
          />
        ))}
      </div>
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Avg Rating
      </span>
    </div>
  );
}
