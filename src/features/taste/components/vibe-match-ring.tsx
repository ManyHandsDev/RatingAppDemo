"use client";

import { useState, useEffect } from "react";
import {
  CircularProgressbar,
  buildStyles,
} from "react-circular-progressbar";
import "react-circular-progressbar/dist/styles.css";
import { cn } from "@/shared/lib/utils";
import { getVibeColor } from "@/features/taste/lib/taste-compute";

/** Map vibe color token names to actual HSL CSS variable references */
const VIBE_COLOR_MAP: Record<string, string> = {
  "vibe-low": "hsl(var(--vibe-low))",
  "vibe-medium": "hsl(var(--vibe-medium))",
  "vibe-high": "hsl(var(--vibe-high))",
  "vibe-perfect": "hsl(var(--vibe-perfect))",
};

interface VibeMatchRingProps {
  percentage: number; // 0-100
  size?: number; // px, default 120
  strokeWidth?: number; // px, default 8
  animate?: boolean; // default true
  className?: string;
}

export function VibeMatchRing({
  percentage,
  size = 120,
  strokeWidth = 8,
  animate = true,
  className,
}: VibeMatchRingProps) {
  const [displayValue, setDisplayValue] = useState(animate ? 0 : percentage);

  useEffect(() => {
    if (!animate) {
      setDisplayValue(percentage);
      return;
    }

    // Animate from 0 to value on mount
    setDisplayValue(0);
    const timer = requestAnimationFrame(() => {
      setDisplayValue(percentage);
    });

    return () => cancelAnimationFrame(timer);
  }, [percentage, animate]);

  const vibeToken = getVibeColor(percentage);
  const pathColor = VIBE_COLOR_MAP[vibeToken] ?? "hsl(var(--primary))";

  return (
    <div
      className={cn("relative", className)}
      style={{ width: size, height: size }}
    >
      <CircularProgressbar
        value={displayValue}
        strokeWidth={(strokeWidth / size) * 100}
        styles={buildStyles({
          rotation: 0,
          strokeLinecap: "round",
          pathTransitionDuration: animate ? 0.8 : 0,
          pathColor,
          trailColor: "hsl(var(--muted))",
          backgroundColor: "transparent",
        })}
      />
      {/* Centered text overlay */}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display font-bold text-foreground" style={{
          fontSize: size * 0.22,
        }}>
          {Math.round(percentage)}%
        </span>
      </div>
    </div>
  );
}
