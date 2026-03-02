"use client";

import { motion } from "framer-motion";
import { X, Star, Image as ImageIcon, Type, Play } from "lucide-react";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import type { ProfileGridItem, GridItemContent } from "@/shared/types/common";

interface GridItemCardProps {
  item: ProfileGridItem;
  isEditing: boolean;
  onRemove?: () => void;
}

function ReviewContent({ content }: { content: Extract<GridItemContent, { type: "review" }> }) {
  const review = content.review;

  return (
    <div className="h-full flex flex-col p-3 gap-2">
      {review ? (
        <>
          <div className="flex items-center gap-1.5">
            <Star className="h-3.5 w-3.5 text-star fill-star" />
            <span className="text-sm font-semibold text-foreground">
              {review.overallScore}
            </span>
          </div>
          <p className="text-xs font-medium text-foreground line-clamp-2">
            {review.title}
          </p>
          <p className="text-xs text-muted-foreground line-clamp-1 mt-auto">
            {review.item.name}
          </p>
        </>
      ) : (
        <div className="h-full flex items-center justify-center text-muted-foreground">
          <Star className="h-6 w-6" />
        </div>
      )}
    </div>
  );
}

function PhotoContent({ content }: { content: Extract<GridItemContent, { type: "photo" }> }) {
  return (
    <div className="relative h-full overflow-hidden">
      <img
        src={content.url}
        alt={content.caption ?? "Profile photo"}
        className="w-full h-full object-cover"
      />
      {content.caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent p-2">
          <p className="text-xs text-white line-clamp-1">{content.caption}</p>
        </div>
      )}
    </div>
  );
}

function TextBlockContent({
  content,
}: {
  content: Extract<GridItemContent, { type: "text_block" }>;
}) {
  const styleClasses = {
    quote: "italic text-muted-foreground border-l-2 border-primary pl-3",
    heading: "font-display font-bold text-lg text-foreground",
    body: "text-sm text-foreground",
  };

  return (
    <div className="h-full flex items-center p-3">
      <p className={cn("line-clamp-4", styleClasses[content.style ?? "body"])}>
        {content.text}
      </p>
    </div>
  );
}

function EmbedContent({
  content,
}: {
  content: Extract<GridItemContent, { type: "embed" }>;
}) {
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-3">
      <Play className="h-8 w-8" />
      <span className="text-xs capitalize">{content.provider}</span>
    </div>
  );
}

export function GridItemCard({ item, isEditing, onRemove }: GridItemCardProps) {
  const content = item.content;

  const cardContent = (() => {
    switch (content.type) {
      case "review":
        return <ReviewContent content={content} />;
      case "photo":
        return <PhotoContent content={content} />;
      case "text_block":
        return <TextBlockContent content={content} />;
      case "embed":
        return <EmbedContent content={content} />;
      default:
        return null;
    }
  })();

  if (isEditing) {
    return (
      <motion.div
        animate={{
          y: [0, -2, 0],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative"
      >
        <Card className="h-full overflow-hidden border-dashed border-2 border-border">
          {cardContent}
        </Card>
        {onRemove && (
          <button
            onClick={onRemove}
            className="absolute -top-2 -right-2 z-10 h-6 w-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-md hover:bg-destructive/90 transition-colors"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </motion.div>
    );
  }

  return (
    <Card className="h-full overflow-hidden">
      {cardContent}
    </Card>
  );
}
