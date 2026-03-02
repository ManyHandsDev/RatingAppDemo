"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import { formatNumber } from "@/shared/lib/utils";
import { Star, Users, UserCheck, BarChart3 } from "lucide-react";

interface ProfileStatsProps {
  reviewCount: number;
  followerCount: number;
  followingCount: number;
  className?: string;
}

function AnimatedStat({
  value,
  label,
  icon: Icon,
}: {
  value: number;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const [displayed, setDisplayed] = useState(0);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (hasAnimated.current) {
      setDisplayed(value);
      return;
    }
    hasAnimated.current = true;

    const duration = 1000;
    const startTime = performance.now();

    const animate = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(Math.round(eased * value));
      if (progress < 1) requestAnimationFrame(animate);
    };

    requestAnimationFrame(animate);
  }, [value]);

  return (
    <div className="flex flex-col items-center gap-1">
      <Icon className="h-4 w-4 text-muted-foreground" />
      <span className="font-display font-bold text-xl text-foreground tabular-nums">
        {formatNumber(displayed)}
      </span>
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

export function ProfileStats({
  reviewCount,
  followerCount,
  followingCount,
  className,
}: ProfileStatsProps) {
  return (
    <Card className={cn("w-full", className)}>
      <CardContent className="p-4">
        <div className="grid grid-cols-3 gap-4">
          <AnimatedStat
            value={reviewCount}
            label="Reviews"
            icon={Star}
          />
          <AnimatedStat
            value={followerCount}
            label="Followers"
            icon={Users}
          />
          <AnimatedStat
            value={followingCount}
            label="Following"
            icon={UserCheck}
          />
        </div>
      </CardContent>
    </Card>
  );
}
