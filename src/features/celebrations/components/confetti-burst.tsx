"use client";

import { useEffect, useRef, useCallback } from "react";
import confetti from "canvas-confetti";
import {
  CONFETTI_CONFIG,
  getParticleCount,
} from "@/features/celebrations/lib/particles";

interface ConfettiBurstProps {
  trigger: boolean;
  origin?: { x: number; y: number }; // 0-1 normalized coordinates
}

export function ConfettiBurst({ trigger, origin }: ConfettiBurstProps) {
  const prevTrigger = useRef(false);

  const fire = useCallback(() => {
    const count = getParticleCount(CONFETTI_CONFIG.particleCount);
    const originPoint = origin ?? { x: 0.5, y: 0.5 };

    confetti({
      particleCount: count,
      spread: CONFETTI_CONFIG.spread,
      origin: originPoint,
      colors: [...CONFETTI_CONFIG.colors],
      gravity: CONFETTI_CONFIG.gravity,
      ticks: CONFETTI_CONFIG.ticks,
      decay: CONFETTI_CONFIG.decay,
      startVelocity: CONFETTI_CONFIG.startVelocity,
      scalar: CONFETTI_CONFIG.scalar,
      disableForReducedMotion: true,
    });
  }, [origin]);

  useEffect(() => {
    // Fire only on rising edge (false → true)
    if (trigger && !prevTrigger.current) {
      fire();
    }
    prevTrigger.current = trigger;
  }, [trigger, fire]);

  // canvas-confetti creates its own global canvas; no DOM element needed
  return null;
}
