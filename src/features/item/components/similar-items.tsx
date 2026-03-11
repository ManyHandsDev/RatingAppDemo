"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Sparkles, Star } from "lucide-react";
import { Card, CardContent } from "@/shared/ui/card";
import { Badge } from "@/shared/ui/badge";
import { formatNumber } from "@/shared/lib/utils";
import type { ItemWithStats } from "@/shared/types/common";

interface SimilarItemsProps {
  items: ItemWithStats[];
}

export function SimilarItems({ items }: SimilarItemsProps) {
  if (items.length === 0) return null;

  return (
    <section>
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="h-4 w-4 text-primary" />
        <h2 className="font-display text-lg font-semibold">
          You Might Also Like
        </h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-none">
        {items.map((item, i) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="shrink-0"
          >
            <Link href={`/item/${item.id}`}>
              <Card className="w-[180px] overflow-hidden hover:border-primary/50 transition-colors">
                <div className="relative h-[100px] bg-muted">
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Star className="h-6 w-6 text-muted-foreground/40" />
                    </div>
                  )}
                  <Badge
                    variant="secondary"
                    className="absolute top-2 left-2 text-[10px]"
                  >
                    {item.category.name}
                  </Badge>
                </div>
                <CardContent className="p-2.5">
                  <p className="font-medium text-sm truncate">{item.name}</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="h-3 w-3 text-star fill-star" />
                    <span className="text-xs text-muted-foreground">
                      {item.averageScore > 0
                        ? item.averageScore.toFixed(1)
                        : "—"}{" "}
                      · {formatNumber(item.reviewCount)} review
                      {item.reviewCount !== 1 ? "s" : ""}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
