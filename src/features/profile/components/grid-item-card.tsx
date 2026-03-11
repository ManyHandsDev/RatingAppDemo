"use client";

import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { X, Star, Image as ImageIcon, Type, Play, Pencil, Heading, Quote } from "lucide-react";
import { Card } from "@/shared/ui/card";
import { cn } from "@/shared/lib/utils";
import {
  StatAvgRating,
  StatReviewCount,
  StatTopCategories,
  StatRatingDistribution,
  StatTasteRadar,
  StatCategoryBreakdown,
  NowPlayingWidget,
} from "./grid-widgets";
import type { ProfileGridItem, GridItemContent, GridStatsData } from "@/shared/types/common";

interface GridItemCardProps {
  item: ProfileGridItem;
  isEditing: boolean;
  onRemove?: () => void;
  onContentChange?: (content: GridItemContent) => void;
  gridStatsData?: GridStatsData;
  profileUserId?: string;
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
  if (!content.url) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-3">
        <ImageIcon className="h-8 w-8" />
        <span className="text-xs">No photo set</span>
      </div>
    );
  }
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
  isEditing,
  onContentChange,
}: {
  content: Extract<GridItemContent, { type: "text_block" }>;
  isEditing: boolean;
  onContentChange?: (content: GridItemContent) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(content.text);
  const [style, setStyle] = useState<"quote" | "heading" | "body">(content.style ?? "body");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setText(content.text);
    setStyle(content.style ?? "body");
  }, [content.text, content.style]);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
  }, [editing]);

  const handleSave = () => {
    setEditing(false);
    if (onContentChange && (text !== content.text || style !== (content.style ?? "body"))) {
      onContentChange({ type: "text_block", text, style });
    }
  };

  const styleClasses = {
    quote: "italic text-muted-foreground border-l-2 border-primary pl-3",
    heading: "font-display font-bold text-lg text-foreground",
    body: "text-sm text-foreground",
  };

  if (isEditing && editing) {
    return (
      <div className="h-full flex flex-col p-2 gap-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex gap-1">
          {(["body", "heading", "quote"] as const).map((s) => {
            const Icon = s === "heading" ? Heading : s === "quote" ? Quote : Type;
            return (
              <button
                key={s}
                type="button"
                onClick={() => setStyle(s)}
                className={cn(
                  "p-1 rounded text-xs",
                  style === s
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onBlur={handleSave}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSave();
            }
          }}
          className={cn(
            "flex-1 bg-transparent border-none outline-none resize-none",
            styleClasses[style]
          )}
          maxLength={200}
        />
      </div>
    );
  }

  return (
    <div
      className="h-full flex items-center p-3 relative group cursor-default"
      onClick={isEditing ? () => setEditing(true) : undefined}
    >
      <p className={cn("line-clamp-4", styleClasses[style])}>
        {content.text}
      </p>
      {isEditing && (
        <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Pencil className="h-3 w-3 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}

function EmbedContent({
  content,
}: {
  content: Extract<GridItemContent, { type: "embed" }>;
}) {
  if (content.embedUrl) {
    return (
      <div className="h-full overflow-hidden">
        <iframe
          src={content.embedUrl}
          className="w-full h-full border-0"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
        />
      </div>
    );
  }
  return (
    <div className="h-full flex flex-col items-center justify-center gap-2 text-muted-foreground p-3">
      <Play className="h-8 w-8" />
      <span className="text-xs capitalize">{content.provider}</span>
    </div>
  );
}

export function GridItemCard({
  item,
  isEditing,
  onRemove,
  onContentChange,
  gridStatsData,
  profileUserId,
}: GridItemCardProps) {
  const content = item.content;

  const spanClasses = cn(
    item.colSpan === 2 && "col-span-2",
    item.rowSpan === 2 && "row-span-2"
  );

  const cardContent = (() => {
    switch (content.type) {
      case "review":
        return <ReviewContent content={content} />;
      case "photo":
        return <PhotoContent content={content} />;
      case "text_block":
        return (
          <TextBlockContent
            content={content}
            isEditing={isEditing}
            onContentChange={onContentChange}
          />
        );
      case "embed":
        return <EmbedContent content={content} />;
      case "now_playing":
        return <NowPlayingWidget profileUserId={profileUserId} />;
      case "stat_avg_rating":
        return <StatAvgRating averageRating={gridStatsData?.averageRating ?? 0} />;
      case "stat_review_count":
        return <StatReviewCount count={gridStatsData?.reviewCount ?? 0} />;
      case "stat_top_categories":
        return <StatTopCategories categories={gridStatsData?.topCategories ?? []} />;
      case "stat_rating_distribution":
        return <StatRatingDistribution distribution={gridStatsData?.ratingDistribution ?? []} />;
      case "stat_taste_radar":
        return <StatTasteRadar data={gridStatsData?.tasteRadar ?? []} />;
      case "stat_category_breakdown":
        return <StatCategoryBreakdown breakdown={gridStatsData?.categoryBreakdown ?? []} />;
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
        className={cn("relative h-full", spanClasses)}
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
    <Card
      className={cn(
        "h-full overflow-hidden transition-all duration-300 hover:shadow-md",
        spanClasses
      )}
    >
      {cardContent}
    </Card>
  );
}
