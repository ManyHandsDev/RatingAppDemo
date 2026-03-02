"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  LabelList,
} from "recharts";
import { cn } from "@/shared/lib/utils";

interface RatingDistributionProps {
  data: Array<{ dimension: string; average: number; count: number }>;
  maxScore?: number;
  className?: string;
}

export function RatingDistribution({
  data,
  maxScore = 5.0,
  className,
}: RatingDistributionProps) {
  if (data.length === 0) return null;

  // Format dimension names for display (capitalize first letter)
  const chartData = data.map((d) => ({
    ...d,
    label: d.dimension.charAt(0).toUpperCase() + d.dimension.slice(1),
    displayValue: d.average.toFixed(1),
  }));

  return (
    <div
      className={cn(
        "w-full rounded-lg border border-border bg-card p-4",
        className
      )}
    >
      <ResponsiveContainer width="100%" height={data.length * 48 + 16}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 0, right: 48, left: 0, bottom: 0 }}
          barCategoryGap="20%"
        >
          <XAxis
            type="number"
            domain={[0, maxScore]}
            hide
          />
          <YAxis
            type="category"
            dataKey="label"
            width={90}
            axisLine={false}
            tickLine={false}
            tick={{
              fontSize: 13,
              fill: "hsl(var(--muted-foreground))",
              fontFamily: "var(--font-inter), system-ui, sans-serif",
            }}
          />
          <Bar
            dataKey="average"
            radius={[0, 6, 6, 0]}
            animationDuration={800}
            animationEasing="ease-out"
            maxBarSize={24}
          >
            {chartData.map((entry, index) => {
              // Gradient color based on score
              const ratio = entry.average / maxScore;
              const hue = ratio > 0.7 ? 160 : ratio > 0.4 ? 43 : 0;
              const saturation = 84;
              const lightness = ratio > 0.7 ? 39 : ratio > 0.4 ? 56 : 51;
              return (
                <Cell
                  key={index}
                  fill={`hsl(${hue}, ${saturation}%, ${lightness}%)`}
                  opacity={0.85}
                />
              );
            })}
            <LabelList
              dataKey="displayValue"
              position="right"
              offset={8}
              style={{
                fontSize: 13,
                fontWeight: 600,
                fill: "hsl(var(--foreground))",
                fontFamily: "var(--font-inter), system-ui, sans-serif",
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
