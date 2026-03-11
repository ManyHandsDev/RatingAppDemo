"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Cell,
  Tooltip,
} from "recharts";
import type { GridStatsData } from "@/shared/types/common";

interface StatRatingDistributionProps {
  distribution: GridStatsData["ratingDistribution"];
}

function getBarColor(bucket: string): string {
  const val = parseFloat(bucket);
  if (val >= 4.0) return "#22c55e"; // green
  if (val >= 3.0) return "#f59e0b"; // amber
  if (val >= 2.0) return "#f97316"; // orange
  return "#ef4444"; // red
}

export function StatRatingDistribution({
  distribution,
}: StatRatingDistributionProps) {
  // Filter to whole + half stars that have any reviews, or show all whole stars
  const wholeStars = distribution.filter((d) => {
    const v = parseFloat(d.bucket);
    return v === Math.floor(v); // 1.0, 2.0, 3.0, 4.0, 5.0
  });

  const data = wholeStars.length > 0 ? wholeStars : distribution;
  const hasData = data.some((d) => d.count > 0);

  if (!hasData) {
    return (
      <div className="h-full flex items-center justify-center text-sm text-muted-foreground p-3">
        No ratings yet
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col p-3 bg-gradient-to-br from-card to-emerald-500/5">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
        Rating Distribution
      </span>
      <div className="flex-1 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <XAxis
              dataKey="bucket"
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v: string) => `${parseFloat(v)}`}
            />
            <YAxis
              tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
              axisLine={false}
              tickLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                background: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: 8,
                fontSize: 12,
              }}
              formatter={(value: number) => [`${value} reviews`, "Count"]}
              labelFormatter={(label: string) => `${label} stars`}
            />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} animationDuration={800}>
              {data.map((entry) => (
                <Cell key={entry.bucket} fill={getBarColor(entry.bucket)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
