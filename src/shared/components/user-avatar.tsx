"use client";

import { Avatar, AvatarImage, AvatarFallback } from "@/shared/ui/avatar";
import { cn } from "@/shared/lib/utils";
import { VIBE_THRESHOLDS } from "@/shared/types/common";

const SIZES = {
  sm: 32,
  md: 40,
  lg: 64,
  xl: 96,
} as const;

const SIZE_CLASSES = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-16 w-16",
  xl: "h-24 w-24",
} as const;

const INITIALS_TEXT_SIZES = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-xl",
  xl: "text-2xl",
} as const;

interface UserAvatarProps {
  src: string | null;
  fallbackName: string;
  size?: "sm" | "md" | "lg" | "xl";
  vibeMatchPercent?: number;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getVibeRingColor(percent: number): string {
  if (percent >= VIBE_THRESHOLDS.high) return "ring-vibe-perfect";
  if (percent >= VIBE_THRESHOLDS.medium) return "ring-vibe-high";
  if (percent >= VIBE_THRESHOLDS.low) return "ring-vibe-medium";
  return "ring-vibe-low";
}

export function UserAvatar({
  src,
  fallbackName,
  size = "md",
  vibeMatchPercent,
  className,
}: UserAvatarProps) {
  const initials = getInitials(fallbackName);
  const showRing = vibeMatchPercent !== undefined;

  return (
    <Avatar
      className={cn(
        SIZE_CLASSES[size],
        showRing && "ring-2 ring-offset-2 ring-offset-background",
        showRing && getVibeRingColor(vibeMatchPercent!),
        className
      )}
    >
      {src && (
        <AvatarImage
          src={src}
          alt={fallbackName}
          width={SIZES[size]}
          height={SIZES[size]}
        />
      )}
      <AvatarFallback
        className={cn(
          "bg-primary/20 text-primary font-semibold",
          INITIALS_TEXT_SIZES[size]
        )}
      >
        {initials}
      </AvatarFallback>
    </Avatar>
  );
}
