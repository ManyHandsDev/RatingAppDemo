"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { CalendarDays, UserPlus, UserCheck, Pencil } from "lucide-react";
import { UserAvatar } from "@/shared/components/user-avatar";
import { Button } from "@/shared/ui/button";
import { cn } from "@/shared/lib/utils";
import { formatDate, formatNumber } from "@/shared/lib/utils";
import type { ProfileWithStats, VibeMatch } from "@/shared/types/common";

interface ProfileHeaderProps {
  profile: ProfileWithStats;
  isOwnProfile: boolean;
  isFollowing: boolean;
  vibeMatch: VibeMatch | null;
  onFollow?: () => void;
  onUnfollow?: () => void;
}

function AnimatedCounter({ value, suffix }: { value: number; suffix?: string }) {
  const [displayed, setDisplayed] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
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
    <span ref={ref} className="font-display font-bold text-2xl text-foreground tabular-nums">
      {formatNumber(displayed)}
      {suffix}
    </span>
  );
}

function VibeRing({ percent }: { percent: number }) {
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  const getColor = (p: number) => {
    if (p >= 85) return "hsl(var(--vibe-perfect))";
    if (p >= 60) return "hsl(var(--vibe-high))";
    if (p >= 30) return "hsl(var(--vibe-medium))";
    return "hsl(var(--vibe-low))";
  };

  return (
    <div className="relative flex items-center justify-center">
      <svg width={56} height={56} className="-rotate-90">
        <circle
          cx={28}
          cy={28}
          r={radius}
          fill="none"
          stroke="hsl(var(--muted))"
          strokeWidth={4}
        />
        <motion.circle
          cx={28}
          cy={28}
          r={radius}
          fill="none"
          stroke={getColor(percent)}
          strokeWidth={4}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </svg>
      <span className="absolute font-display font-bold text-xs text-foreground">
        {percent}%
      </span>
    </div>
  );
}

export function ProfileHeader({
  profile,
  isOwnProfile,
  isFollowing,
  vibeMatch,
  onFollow,
  onUnfollow,
}: ProfileHeaderProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const [scrollY, setScrollY] = useState(0);

  const handleScroll = useCallback(() => {
    setScrollY(window.scrollY);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const parallaxOffset = Math.min(scrollY * 0.4, 100);

  const memberSince = profile.createdAt instanceof Date
    ? profile.createdAt.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <div className="relative">
      {/* Header image / gradient */}
      <div
        ref={headerRef}
        className="relative h-48 sm:h-56 md:h-64 overflow-hidden"
      >
        {profile.headerUrl ? (
          <img
            src={profile.headerUrl}
            alt={`${profile.displayName}'s header`}
            className="absolute inset-0 w-full h-full object-cover"
            style={{ transform: `translateY(${parallaxOffset}px)` }}
          />
        ) : (
          <div
            className="absolute inset-0 w-full h-full"
            style={{
              background: `linear-gradient(135deg, ${profile.themeColor}, ${profile.themeColor}88, hsl(var(--background)))`,
              transform: `translateY(${parallaxOffset * 0.5}px)`,
            }}
          />
        )}
        {/* Gradient overlay at bottom */}
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>

      {/* Profile info */}
      <div className="relative px-4 sm:px-6 max-w-3xl mx-auto -mt-16 sm:-mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          {/* Avatar */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="shrink-0"
          >
            <div className="rounded-full border-4 border-background">
              <UserAvatar
                src={profile.avatarUrl}
                fallbackName={profile.displayName}
                size="xl"
              />
            </div>
          </motion.div>

          {/* Name + actions row */}
          <div className="flex-1 min-w-0 pb-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h1 className="font-display font-bold text-2xl sm:text-3xl text-foreground truncate">
                  {profile.displayName}
                </h1>
                <p className="text-muted-foreground text-sm">
                  @{profile.username}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {/* Vibe match ring for other users */}
                {!isOwnProfile && vibeMatch && (
                  <VibeRing percent={vibeMatch.overallPercent} />
                )}

                {/* Action buttons */}
                {isOwnProfile ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/profile/edit">
                      <Pencil className="h-4 w-4 mr-2" />
                      Edit Profile
                    </Link>
                  </Button>
                ) : isFollowing ? (
                  <motion.div whileTap={{ scale: 0.97 }}>
                    <Button
                      variant="default"
                      size="sm"
                      onClick={onUnfollow}
                    >
                      <UserCheck className="h-4 w-4 mr-2" />
                      Following
                    </Button>
                  </motion.div>
                ) : (
                  <motion.div whileTap={{ scale: 0.97 }}>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={onFollow}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Follow
                    </Button>
                  </motion.div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Bio */}
        {profile.bio && (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 text-foreground text-sm leading-relaxed max-w-xl"
          >
            {profile.bio}
          </motion.p>
        )}

        {/* Stats row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="mt-4 flex items-center gap-6 flex-wrap"
        >
          <div className="flex flex-col items-center">
            <AnimatedCounter value={profile.reviewCount} />
            <span className="text-xs text-muted-foreground">Reviews</span>
          </div>
          <div className="flex flex-col items-center">
            <AnimatedCounter value={profile.followerCount} />
            <span className="text-xs text-muted-foreground">Followers</span>
          </div>
          <div className="flex flex-col items-center">
            <AnimatedCounter value={profile.followingCount} />
            <span className="text-xs text-muted-foreground">Following</span>
          </div>
        </motion.div>

        {/* Member since */}
        {memberSince && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Member since {memberSince}</span>
          </div>
        )}
      </div>
    </div>
  );
}
