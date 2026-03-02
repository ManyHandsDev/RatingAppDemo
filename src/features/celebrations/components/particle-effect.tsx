"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  HEART_CONFIG,
  SPARKLE_CONFIG,
  STAR_CONFIG,
  getParticleCount,
} from "@/features/celebrations/lib/particles";

type ParticleType = "hearts" | "sparkles" | "stars";

interface ParticleEffectProps {
  type: ParticleType;
  trigger: boolean;
  origin?: { x: number; y: number }; // px coordinates relative to viewport
}

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  dx: number; // horizontal drift
  dy: number; // vertical travel
  rotation: number;
  delay: number;
}

let particleIdCounter = 0;

function createParticles(
  type: ParticleType,
  originX: number,
  originY: number
): Particle[] {
  const particles: Particle[] = [];

  if (type === "hearts") {
    const count = getParticleCount(HEART_CONFIG.count);
    for (let i = 0; i < count; i++) {
      particles.push({
        id: ++particleIdCounter,
        x: originX,
        y: originY,
        size:
          HEART_CONFIG.size.min +
          Math.random() * (HEART_CONFIG.size.max - HEART_CONFIG.size.min),
        color:
          HEART_CONFIG.colors[Math.floor(Math.random() * HEART_CONFIG.colors.length)],
        dx: (Math.random() - 0.5) * HEART_CONFIG.driftRange * 2,
        dy: -(HEART_CONFIG.riseHeight * (0.5 + Math.random() * 0.5)),
        rotation: (Math.random() - 0.5) * 30,
        delay: Math.random() * 0.15,
      });
    }
  } else if (type === "sparkles") {
    const count = getParticleCount(SPARKLE_CONFIG.count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const radius =
        SPARKLE_CONFIG.burstRadius * (0.5 + Math.random() * 0.5);
      particles.push({
        id: ++particleIdCounter,
        x: originX,
        y: originY,
        size:
          SPARKLE_CONFIG.size.min +
          Math.random() * (SPARKLE_CONFIG.size.max - SPARKLE_CONFIG.size.min),
        color:
          SPARKLE_CONFIG.colors[
            Math.floor(Math.random() * SPARKLE_CONFIG.colors.length)
          ],
        dx: Math.cos(angle) * radius,
        dy: Math.sin(angle) * radius,
        rotation: Math.random() * 360,
        delay: Math.random() * 0.1,
      });
    }
  } else {
    // stars
    const count = getParticleCount(STAR_CONFIG.count);
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const radius =
        STAR_CONFIG.burstRadius * (0.5 + Math.random() * 0.5);
      particles.push({
        id: ++particleIdCounter,
        x: originX,
        y: originY,
        size:
          STAR_CONFIG.size.min +
          Math.random() * (STAR_CONFIG.size.max - STAR_CONFIG.size.min),
        color:
          STAR_CONFIG.colors[
            Math.floor(Math.random() * STAR_CONFIG.colors.length)
          ],
        dx: Math.cos(angle) * radius,
        dy: Math.sin(angle) * radius - 20, // slight upward bias
        rotation: Math.random() * 360,
        delay: Math.random() * 0.1,
      });
    }
  }

  return particles;
}

function getDuration(type: ParticleType): number {
  switch (type) {
    case "hearts":
      return HEART_CONFIG.duration / 1000;
    case "sparkles":
      return SPARKLE_CONFIG.duration / 1000;
    case "stars":
      return STAR_CONFIG.duration / 1000;
  }
}

function getEmoji(type: ParticleType): string {
  switch (type) {
    case "hearts":
      return "❤";
    case "sparkles":
      return "✦";
    case "stars":
      return "★";
  }
}

export function ParticleEffect({ type, trigger, origin }: ParticleEffectProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const prevTrigger = useRef(false);

  const fire = useCallback(() => {
    const ox = origin?.x ?? (typeof window !== "undefined" ? window.innerWidth / 2 : 0);
    const oy = origin?.y ?? (typeof window !== "undefined" ? window.innerHeight / 2 : 0);

    const newParticles = createParticles(type, ox, oy);
    setParticles(newParticles);

    // Clean up after animation completes
    const totalDuration = getDuration(type) * 1000 + 200;
    setTimeout(() => {
      setParticles([]);
    }, totalDuration);
  }, [type, origin]);

  useEffect(() => {
    if (trigger && !prevTrigger.current) {
      fire();
    }
    prevTrigger.current = trigger;
  }, [trigger, fire]);

  const duration = getDuration(type);
  const emoji = getEmoji(type);

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      <AnimatePresence>
        {particles.map((p) => (
          <motion.div
            key={p.id}
            initial={{
              x: p.x,
              y: p.y,
              scale: 0,
              opacity: 1,
              rotate: 0,
            }}
            animate={{
              x: p.x + p.dx,
              y: p.y + p.dy,
              scale: 1,
              opacity: 0,
              rotate: p.rotation,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration,
              delay: p.delay,
              ease: type === "hearts" ? "easeOut" : [0.16, 1, 0.3, 1],
            }}
            className="absolute"
            style={{
              fontSize: p.size,
              color: p.color,
              willChange: "transform, opacity",
            }}
          >
            {emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
