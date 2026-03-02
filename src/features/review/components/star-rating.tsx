"use client";

import { useState, useCallback, useRef } from "react";
import { Star } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/shared/lib/utils";
import { ConfettiBurst } from "@/features/celebrations/components/confetti-burst";
import type { StarSize } from "@/features/review/types";

const STAR_SIZES: Record<StarSize, number> = {
  sm: 16,
  md: 24,
  lg: 32,
};

const MIN_RATING = 0.5;
const MAX_RATING = 5;
const RATING_STEP = 0.5;

interface StarRatingProps {
  value: number;
  onChange: (value: number) => void;
  size?: StarSize;
  disabled?: boolean;
}

export function StarRating({
  value,
  onChange,
  size = "md",
  disabled = false,
}: StarRatingProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(false);
  const starRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const starSize = STAR_SIZES[size];
  const displayValue = hoverValue ?? value;

  const setRating = useCallback(
    (newValue: number) => {
      onChange(newValue);
      if (newValue === 5) {
        setConfettiTrigger(true);
        setTimeout(() => setConfettiTrigger(false), 100);
      }
    },
    [onChange]
  );

  const handleStarClick = useCallback(
    (starIndex: number, event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const clickX = event.clientX - rect.left;
      const isLeftHalf = clickX < rect.width / 2;

      setRating(isLeftHalf ? starIndex + 0.5 : starIndex + 1);
    },
    [disabled, setRating]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (disabled) return;

      let newValue: number | null = null;

      switch (event.key) {
        case "ArrowRight":
        case "ArrowUp":
          event.preventDefault();
          newValue = Math.min(MAX_RATING, (value || 0) + RATING_STEP);
          break;
        case "ArrowLeft":
        case "ArrowDown":
          event.preventDefault();
          newValue = Math.max(MIN_RATING, (value || MIN_RATING) - RATING_STEP);
          break;
        case "Home":
          event.preventDefault();
          newValue = MIN_RATING;
          break;
        case "End":
          event.preventDefault();
          newValue = MAX_RATING;
          break;
        default:
          return;
      }

      if (newValue !== null) {
        setRating(newValue);
        // Move focus to the star button that contains the new value
        const targetStarIndex = Math.ceil(newValue) - 1;
        starRefs.current[targetStarIndex]?.focus();
      }
    },
    [disabled, value, setRating]
  );

  const handleStarHover = useCallback(
    (starIndex: number, event: React.MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;

      const rect = event.currentTarget.getBoundingClientRect();
      const hoverX = event.clientX - rect.left;
      const isLeftHalf = hoverX < rect.width / 2;

      setHoverValue(isLeftHalf ? starIndex + 0.5 : starIndex + 1);
    },
    [disabled]
  );

  const handleMouseLeave = useCallback(() => {
    setHoverValue(null);
  }, []);

  // Determine which star button should be focusable (roving tabindex)
  const focusableIndex = value ? Math.ceil(value) - 1 : 0;

  return (
    <>
      <div
        className={cn("inline-flex items-center gap-0.5", disabled && "opacity-50")}
        onMouseLeave={handleMouseLeave}
        role="radiogroup"
        aria-label="Rating"
      >
        {Array.from({ length: 5 }, (_, i) => {
          const fillLevel = Math.max(0, Math.min(1, displayValue - i));

          return (
            <motion.button
              key={i}
              ref={(el) => { starRefs.current[i] = el; }}
              type="button"
              disabled={disabled}
              tabIndex={disabled ? -1 : i === focusableIndex ? 0 : -1}
              onClick={(e) => handleStarClick(i, e)}
              onKeyDown={handleKeyDown}
              onMouseMove={(e) => handleStarHover(i, e)}
              whileTap={disabled ? undefined : { scale: 1.2 }}
              animate={fillLevel > 0 ? { scale: [1, 1.15, 1] } : undefined}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className={cn(
                "relative cursor-pointer border-none bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
                disabled && "cursor-default"
              )}
              aria-label={`${i + 1} star${i === 0 ? "" : "s"}`}
              role="radio"
              aria-checked={value === i + 1 || value === i + 0.5}
            >
              {/* Empty star background */}
              <Star
                size={starSize}
                className="text-muted transition-colors duration-150"
                strokeWidth={1.5}
              />
              {/* Filled star overlay with clip for half-star support */}
              {fillLevel > 0 && (
                <Star
                  size={starSize}
                  className="absolute inset-0 text-star transition-colors duration-150"
                  fill="currentColor"
                  strokeWidth={1.5}
                  style={{
                    clipPath:
                      fillLevel < 1
                        ? `inset(0 ${(1 - fillLevel) * 100}% 0 0)`
                        : undefined,
                  }}
                />
              )}
            </motion.button>
          );
        })}
      </div>
      <ConfettiBurst trigger={confettiTrigger} />
    </>
  );
}
