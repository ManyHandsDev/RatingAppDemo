"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardList } from "lucide-react";

interface StatReviewCountProps {
  count: number;
}

export function StatReviewCount({ count }: StatReviewCountProps) {
  const [displayed, setDisplayed] = useState(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (hasAnimated.current) {
      setDisplayed(count);
      return;
    }
    hasAnimated.current = true;
    const duration = 1000;
    const startTime = performance.now();
    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * count));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [count]);

  return (
    <div className="h-full flex flex-col items-center justify-center gap-1.5 p-3 bg-gradient-to-br from-card to-primary/5 relative overflow-hidden">
      <ClipboardList className="absolute right-2 bottom-2 h-16 w-16 text-primary/[0.07]" />
      <span className="font-display font-bold text-3xl tabular-nums text-foreground">
        {displayed}
      </span>
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Reviews
      </span>
    </div>
  );
}
