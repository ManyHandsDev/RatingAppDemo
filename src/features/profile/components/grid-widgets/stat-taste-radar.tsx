"use client";

import { TasteRadar } from "@/features/taste/components/taste-radar";

interface StatTasteRadarProps {
  data: Array<{ category: string; score: number }>;
}

export function StatTasteRadar({ data }: StatTasteRadarProps) {
  return (
    <div className="h-full flex items-center justify-center bg-gradient-to-br from-card to-primary/5 overflow-hidden">
      <TasteRadar data={data} size="sm" />
    </div>
  );
}
