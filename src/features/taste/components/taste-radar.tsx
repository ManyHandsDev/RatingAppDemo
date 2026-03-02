"use client";

import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { cn } from "@/shared/lib/utils";

const SIZE_MAP = {
  sm: 200,
  md: 300,
  lg: 400,
} as const;

interface TasteRadarProps {
  data: Array<{ category: string; score: number }>; // score 0-100
  size?: "sm" | "md" | "lg";
  animate?: boolean;
  className?: string;
}

export function TasteRadar({
  data,
  size = "md",
  animate = true,
  className,
}: TasteRadarProps) {
  const height = SIZE_MAP[size];

  if (data.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-muted-foreground text-sm",
          className
        )}
        style={{ height }}
      >
        No taste data yet
      </div>
    );
  }

  return (
    <div className={cn("animate-pulse-glow rounded-lg", className)} style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} cx="50%" cy="50%" outerRadius="70%">
          <PolarGrid
            stroke="hsl(var(--chart-stroke))"
            strokeOpacity={0.5}
          />
          <PolarAngleAxis
            dataKey="category"
            tick={{
              fill: "hsl(var(--foreground))",
              fontSize: 12,
              fontFamily: "var(--font-inter), system-ui, sans-serif",
            }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={false}
            axisLine={false}
          />
          <Radar
            name="Taste"
            dataKey="score"
            stroke="hsl(var(--chart-primary))"
            fill="hsl(var(--chart-primary))"
            fillOpacity={0.6}
            strokeWidth={2}
            isAnimationActive={animate}
            animationDuration={800}
            animationEasing="ease-in-out"
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
