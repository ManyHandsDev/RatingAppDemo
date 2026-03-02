"use client";

import { useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { cn } from "@/shared/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogClose,
} from "@/shared/ui/dialog";

interface ReviewPhotoGridProps {
  photoUrls: string[];
  onPhotoClick?: (index: number) => void;
}

function getGridClassName(count: number): string {
  switch (count) {
    case 1:
      return "grid-cols-1";
    case 2:
      return "grid-cols-2";
    case 3:
      return "grid-cols-2";
    case 4:
      return "grid-cols-2";
    default:
      return "grid-cols-2";
  }
}

export function ReviewPhotoGrid({ photoUrls, onPhotoClick }: ReviewPhotoGridProps) {
  const [fullscreenIndex, setFullscreenIndex] = useState<number | null>(null);

  if (photoUrls.length === 0) return null;

  const handleClick = (index: number) => {
    if (onPhotoClick) {
      onPhotoClick(index);
    } else {
      setFullscreenIndex(index);
    }
  };

  return (
    <>
      <div
        className={cn(
          "grid gap-1 rounded-lg overflow-hidden",
          getGridClassName(photoUrls.length)
        )}
      >
        {photoUrls.slice(0, 4).map((url, index) => (
          <button
            key={url}
            type="button"
            onClick={() => handleClick(index)}
            className={cn(
              "relative overflow-hidden bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              // First image spans full width when 3 photos
              photoUrls.length === 3 && index === 0 && "col-span-2",
              // All images have consistent aspect ratio
              "aspect-[4/3]"
            )}
          >
            <Image
              src={url}
              alt={`Review photo ${index + 1}`}
              fill
              className="object-cover transition-transform duration-200 hover:scale-105"
              sizes="(max-width: 768px) 100vw, 50vw"
            />
          </button>
        ))}
      </div>

      {/* Fullscreen photo viewer */}
      <Dialog
        open={fullscreenIndex !== null}
        onOpenChange={(open) => {
          if (!open) setFullscreenIndex(null);
        }}
      >
        <DialogContent className="max-w-4xl border-none bg-transparent p-0 shadow-none">
          {fullscreenIndex !== null && (
            <div className="relative w-full">
              <Image
                src={photoUrls[fullscreenIndex]}
                alt={`Review photo ${fullscreenIndex + 1}`}
                width={1200}
                height={900}
                className="h-auto w-full rounded-lg object-contain"
                sizes="100vw"
              />
              <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
                {photoUrls.map((_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setFullscreenIndex(i)}
                    className={cn(
                      "h-2 w-2 rounded-full transition-colors",
                      i === fullscreenIndex ? "bg-foreground" : "bg-foreground/40"
                    )}
                    aria-label={`View photo ${i + 1}`}
                  />
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
