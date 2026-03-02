"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import { VIBE_THRESHOLDS } from "@/shared/types/common";
import type { ProfileWithStats } from "@/shared/types/common";

interface MatchCardProps {
  profile: ProfileWithStats;
  matchPercent: number;
  sharedTag?: string;
  onFollow?: (userId: string) => void;
  className?: string;
}

function getVibeRingColor(percent: number): string {
  if (percent >= VIBE_THRESHOLDS.high) return "text-vibe-perfect";
  if (percent >= VIBE_THRESHOLDS.medium) return "text-vibe-high";
  if (percent >= VIBE_THRESHOLDS.low) return "text-vibe-medium";
  return "text-vibe-low";
}

function VibeRing({
  percentage,
  size = 48,
}: {
  percentage: number;
  size?: number;
}) {
  const strokeWidth = 3;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;
  const colorClass = getVibeRingColor(percentage);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        className="absolute -rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-all duration-700 ease-out", colorClass)}
        />
      </svg>
      <span
        className={cn(
          "text-xs font-display font-bold",
          colorClass
        )}
      >
        {percentage}%
      </span>
    </div>
  );
}

export function MatchCard({
  profile,
  matchPercent,
  sharedTag,
  onFollow,
  className,
}: MatchCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <Card
        className={cn(
          "p-4 hover:shadow-md transition-shadow duration-200 cursor-pointer",
          className
        )}
      >
        <Link
          href={`/profile/${profile.username}`}
          className="flex flex-col items-center text-center gap-3"
        >
          {/* Avatar with vibe match */}
          <UserAvatar
            src={profile.avatarUrl}
            fallbackName={profile.displayName}
            size="lg"
            vibeMatchPercent={matchPercent}
          />

          {/* Name */}
          <div className="min-w-0 w-full">
            <p className="text-sm font-semibold text-foreground truncate">
              {profile.displayName}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              @{profile.username}
            </p>
          </div>

          {/* Vibe ring */}
          <VibeRing percentage={matchPercent} size={48} />

          {/* Shared tag */}
          {sharedTag && (
            <Badge variant="secondary" className="text-[10px]">
              {sharedTag}
            </Badge>
          )}
        </Link>

        {/* Follow button */}
        {onFollow && (
          <motion.div whileTap={{ scale: 0.97 }} className="mt-3 w-full">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onFollow(profile.id);
              }}
            >
              Follow
            </Button>
          </motion.div>
        )}
      </Card>
    </motion.div>
  );
}
