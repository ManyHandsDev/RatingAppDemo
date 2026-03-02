/**
 * Particle Configuration Presets
 *
 * Shared config objects for confetti and particle effects.
 * Used by confetti-burst.tsx and particle-effect.tsx.
 */

/** Colors matching the app's design tokens (HSL → hex for canvas-confetti) */
const PRIMARY_COLOR = "#6366F1"; // --primary (indigo)
const ACCENT_COLOR = "#E11D48"; // --accent (hot rose)
const STAR_COLOR = "#F59E0B"; // --star (amber gold)
const SUCCESS_COLOR = "#10B981"; // --success (emerald)

/** Confetti burst configuration presets */
export const CONFETTI_CONFIG = {
  colors: [PRIMARY_COLOR, ACCENT_COLOR, STAR_COLOR, SUCCESS_COLOR, "#A78BFA"],
  particleCount: {
    mobile: 50,
    tablet: 80,
    desktop: 100,
  },
  spread: 70,
  gravity: 1.2,
  ticks: 100,
  decay: 0.94,
  startVelocity: 30,
  scalar: 1,
} as const;

/** Heart particle configuration for like/love interactions */
export const HEART_CONFIG = {
  count: {
    mobile: 5,
    desktop: 8,
  },
  driftRange: 40, // px horizontal drift
  riseHeight: 120, // px upward travel
  duration: 1200, // ms lifetime
  size: {
    min: 14,
    max: 22,
  },
  colors: [ACCENT_COLOR, "#F472B6", "#FB7185", "#FDA4AF"],
} as const;

/** Sparkle particle configuration for achievement effects */
export const SPARKLE_CONFIG = {
  count: {
    mobile: 6,
    desktop: 10,
  },
  burstRadius: 60, // px outward travel
  duration: 800, // ms lifetime
  size: {
    min: 6,
    max: 12,
  },
  colors: [STAR_COLOR, "#FBBF24", PRIMARY_COLOR, "#A78BFA", "#FDE68A"],
} as const;

/** Star particle configuration for rating celebrations */
export const STAR_CONFIG = {
  count: {
    mobile: 5,
    desktop: 8,
  },
  burstRadius: 50,
  duration: 1000,
  size: {
    min: 10,
    max: 18,
  },
  colors: [STAR_COLOR, "#FBBF24", "#FDE68A"],
} as const;

/**
 * Get device-appropriate particle count.
 * Uses window.innerWidth for responsive behavior.
 */
export function getParticleCount(config: {
  mobile: number;
  tablet?: number;
  desktop: number;
}): number {
  if (typeof window === "undefined") return config.desktop;
  const width = window.innerWidth;
  if (width < 768) return config.mobile;
  if (width < 1024 && config.tablet) return config.tablet;
  return config.desktop;
}
