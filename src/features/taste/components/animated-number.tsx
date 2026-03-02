"use client";

import { useEffect, useRef } from "react";
import { useSpring, useTransform, motion, useMotionValue } from "framer-motion";
import { cn } from "@/shared/lib/utils";

interface AnimatedNumberProps {
  value: number;
  duration?: number; // seconds, default 1.0
  decimals?: number; // decimal places, default 0
  prefix?: string; // e.g., "$"
  suffix?: string; // e.g., "%"
  className?: string;
}

export function AnimatedNumber({
  value,
  duration = 1.0,
  decimals = 0,
  prefix,
  suffix,
  className,
}: AnimatedNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const motionValue = useMotionValue(0);

  const springValue = useSpring(motionValue, {
    duration: duration * 1000,
    bounce: 0,
  });

  const display = useTransform(springValue, (current) =>
    current.toFixed(decimals)
  );

  useEffect(() => {
    motionValue.set(value);
  }, [motionValue, value]);

  useEffect(() => {
    const unsubscribe = display.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = `${prefix ?? ""}${latest}${suffix ?? ""}`;
      }
    });

    return unsubscribe;
  }, [display, prefix, suffix]);

  return (
    <span
      ref={ref}
      className={cn("tabular-nums", className)}
    >
      {prefix ?? ""}{(0).toFixed(decimals)}{suffix ?? ""}
    </span>
  );
}
