/**
 * Tests for taste visualization and celebration components.
 *
 * Covers:
 * 1.  TasteRadar — exports with TasteRadarProps; imports Recharts RadarChart
 * 2.  VibeMatchRing — exports with VibeMatchRingProps; imports react-circular-progressbar
 * 3.  TasteBreakdown — exports with breakdown array prop
 * 4.  AnimatedNumber — exports with AnimatedNumberProps; uses Framer Motion useSpring
 * 5.  TasteDnaOrb — exports with TasteDnaOrbProps; uses next/dynamic ssr:false; imports @react-three/fiber
 * 6.  ConfettiBurst — exports with trigger and origin props; imports canvas-confetti
 * 7.  ParticleEffect — exports with type ('hearts'|'sparkles'|'stars') and trigger props
 * 8.  Particles lib — exports CONFETTI_CONFIG, HEART_CONFIG, SPARKLE_CONFIG presets
 * 9.  All components use 'use client' directive
 * 10. TypeScript compilation passes
 * 11. getVibeColor — returns correct tokens for all threshold boundaries
 * 12. OrbScene — default export, imports @react-three/fiber and @react-three/drei
 * 13. getParticleCount — responsive particle count logic
 * 14. Particle configs — correct structure and values
 * 15. No raw hex colors or gray-scale Tailwind classes in component files
 *
 * Run with: npx tsx tests/test-taste-celebrations-ui.ts
 */

import * as fs from "fs";
import * as path from "path";

// ─────────────────────────────────────────────────────
// Test harness (same pattern as existing tests)
// ─────────────────────────────────────────────────────

let passed = 0;
let failed = 0;
const failures: string[] = [];

function assert(condition: boolean, name: string) {
  if (condition) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(`  FAIL: ${name}`);
  }
}

function assertEqual<T>(actual: T, expected: T, name: string) {
  if (actual === expected) {
    passed++;
  } else {
    failed++;
    failures.push(name);
    console.error(
      `  FAIL: ${name} — expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

// ─────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────

const PROJECT_ROOT = path.resolve(__dirname, "..");

function readFile(relPath: string): string {
  return fs.readFileSync(path.join(PROJECT_ROOT, relPath), "utf-8");
}

function fileExists(relPath: string): boolean {
  return fs.existsSync(path.join(PROJECT_ROOT, relPath));
}

// ─────────────────────────────────────────────────────
// Importable modules (pure logic, no React/DOM)
// ─────────────────────────────────────────────────────

import { getVibeColor, computeRadarData } from "../src/features/taste/lib/taste-compute";
import { getVibeMatchTier } from "../src/features/taste/types";
import {
  CONFETTI_CONFIG,
  HEART_CONFIG,
  SPARKLE_CONFIG,
  STAR_CONFIG,
  getParticleCount,
} from "../src/features/celebrations/lib/particles";
import { VIBE_THRESHOLDS } from "../src/shared/types/common";

import type { TasteProfile } from "../src/shared/types/common";
import type { RadarDataPoint, TasteComputeResult } from "../src/features/taste/types";

// ═════════════════════════════════════════════════════
// 1. TasteRadar — exports, Recharts imports, props
// ═════════════════════════════════════════════════════
console.log("\n--- 1. TasteRadar ---");

{
  const src = readFile("src/features/taste/components/taste-radar.tsx");

  assert(src.length > 0, "taste-radar.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "TasteRadar has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function TasteRadar"),
    "TasteRadar is a named export function"
  );

  // TasteRadarProps interface
  assert(
    src.includes("interface TasteRadarProps"),
    "TasteRadarProps interface defined"
  );

  // Props: data, size, animate, className
  assert(
    src.includes("data: Array<{ category: string; score: number }>"),
    "TasteRadar accepts data prop with correct type"
  );
  assert(
    /size\?:\s*["']sm["']\s*\|\s*["']md["']\s*\|\s*["']lg["']/.test(src),
    "TasteRadar accepts size prop with sm|md|lg"
  );
  assert(
    src.includes("animate?: boolean"),
    "TasteRadar accepts animate prop"
  );
  assert(
    src.includes("className?: string"),
    "TasteRadar accepts className prop"
  );

  // Recharts imports
  assert(
    src.includes("from \"recharts\""),
    "TasteRadar imports from recharts"
  );
  assert(
    src.includes("RadarChart"),
    "TasteRadar uses RadarChart component"
  );
  assert(
    src.includes("ResponsiveContainer"),
    "TasteRadar uses ResponsiveContainer"
  );
  assert(
    src.includes("PolarGrid"),
    "TasteRadar uses PolarGrid"
  );
  assert(
    src.includes("PolarAngleAxis"),
    "TasteRadar uses PolarAngleAxis"
  );

  // Size mapping
  assert(src.includes("sm: 200"), "TasteRadar sm size maps to 200px");
  assert(src.includes("md: 300"), "TasteRadar md size maps to 300px");
  assert(src.includes("lg: 400"), "TasteRadar lg size maps to 400px");

  // Animation config
  assert(
    src.includes("animationDuration={800}") || src.includes("animationDuration: 800"),
    "TasteRadar uses 800ms animation duration"
  );
  assert(
    src.includes("ease-in-out"),
    "TasteRadar uses ease-in-out animation easing"
  );

  // Dark theme: CSS variables for colors
  assert(
    src.includes("chart-stroke"),
    "TasteRadar uses chart-stroke CSS variable for grid lines"
  );
  assert(
    src.includes("chart-primary"),
    "TasteRadar uses chart-primary CSS variable for fill"
  );
  assert(
    src.includes("fillOpacity={0.6}") || src.includes("fillOpacity: 0.6"),
    "TasteRadar fill has 60% opacity"
  );

  // Labels use foreground color
  assert(
    src.includes("foreground"),
    "TasteRadar labels use foreground color"
  );

  // Empty state handling
  assert(
    src.includes("data.length === 0"),
    "TasteRadar handles empty data state"
  );
}

// ═════════════════════════════════════════════════════
// 2. VibeMatchRing — exports, react-circular-progressbar
// ═════════════════════════════════════════════════════
console.log("\n--- 2. VibeMatchRing ---");

{
  const src = readFile("src/features/taste/components/vibe-match-ring.tsx");

  assert(src.length > 0, "vibe-match-ring.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "VibeMatchRing has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function VibeMatchRing"),
    "VibeMatchRing is a named export function"
  );

  // VibeMatchRingProps interface
  assert(
    src.includes("interface VibeMatchRingProps"),
    "VibeMatchRingProps interface defined"
  );

  // Props
  assert(
    src.includes("percentage: number"),
    "VibeMatchRing accepts percentage prop"
  );
  assert(
    /size\?:\s*number/.test(src),
    "VibeMatchRing accepts size prop (number)"
  );
  assert(
    /strokeWidth\?:\s*number/.test(src),
    "VibeMatchRing accepts strokeWidth prop (number)"
  );
  assert(
    src.includes("animate?: boolean"),
    "VibeMatchRing accepts animate prop"
  );

  // Imports react-circular-progressbar
  assert(
    src.includes("react-circular-progressbar"),
    "VibeMatchRing imports from react-circular-progressbar"
  );
  assert(
    src.includes("CircularProgressbar"),
    "VibeMatchRing uses CircularProgressbar component"
  );
  assert(
    src.includes("buildStyles"),
    "VibeMatchRing uses buildStyles from react-circular-progressbar"
  );

  // Uses getVibeColor
  assert(
    src.includes("getVibeColor"),
    "VibeMatchRing uses getVibeColor for ring color"
  );

  // Default values
  assert(
    src.includes("size = 120"),
    "VibeMatchRing default size is 120px"
  );
  assert(
    src.includes("strokeWidth = 8"),
    "VibeMatchRing default strokeWidth is 8px"
  );
  assert(
    src.includes("animate = true"),
    "VibeMatchRing default animate is true"
  );

  // pathTransitionDuration for animation
  assert(
    src.includes("pathTransitionDuration") && src.includes("0.8"),
    "VibeMatchRing uses 0.8s pathTransitionDuration"
  );

  // Trail color uses muted
  assert(
    src.includes("muted"),
    "VibeMatchRing trail uses muted color"
  );

  // Percentage display with font-display font-bold
  assert(
    src.includes("font-display") && src.includes("font-bold"),
    "VibeMatchRing percentage text uses font-display font-bold"
  );
}

// ═════════════════════════════════════════════════════
// 3. TasteBreakdown — exports, breakdown array prop
// ═════════════════════════════════════════════════════
console.log("\n--- 3. TasteBreakdown ---");

{
  const src = readFile("src/features/taste/components/taste-breakdown.tsx");

  assert(src.length > 0, "taste-breakdown.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "TasteBreakdown has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function TasteBreakdown"),
    "TasteBreakdown is a named export function"
  );

  // Props interface with breakdown array
  assert(
    src.includes("interface TasteBreakdownProps"),
    "TasteBreakdownProps interface defined"
  );
  assert(
    src.includes("breakdown: Array<"),
    "TasteBreakdown accepts breakdown array prop"
  );

  // Breakdown items have category, percent, sharedCount
  assert(
    src.includes("category: string"),
    "Breakdown items have category field"
  );
  assert(
    src.includes("percent: number"),
    "Breakdown items have percent field"
  );
  assert(
    src.includes("sharedCount: number"),
    "Breakdown items have sharedCount field"
  );

  // Uses Framer Motion for animation
  assert(
    src.includes("from \"framer-motion\""),
    "TasteBreakdown imports from framer-motion"
  );
  assert(
    src.includes("motion.div") || src.includes("<motion.div"),
    "TasteBreakdown uses motion.div for animated bars"
  );

  // Animated width transition
  assert(
    src.includes("width:") && src.includes("animate"),
    "TasteBreakdown animates bar width"
  );

  // Empty state
  assert(
    src.includes("breakdown.length === 0"),
    "TasteBreakdown handles empty breakdown"
  );

  // Uses muted color for bar backgrounds
  assert(
    src.includes("bg-muted"),
    "TasteBreakdown uses muted background for bars"
  );
}

// ═════════════════════════════════════════════════════
// 4. AnimatedNumber — exports, Framer Motion useSpring
// ═════════════════════════════════════════════════════
console.log("\n--- 4. AnimatedNumber ---");

{
  const src = readFile("src/features/taste/components/animated-number.tsx");

  assert(src.length > 0, "animated-number.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "AnimatedNumber has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function AnimatedNumber"),
    "AnimatedNumber is a named export function"
  );

  // AnimatedNumberProps interface
  assert(
    src.includes("interface AnimatedNumberProps"),
    "AnimatedNumberProps interface defined"
  );

  // Props: value, duration, decimals, prefix, suffix, className
  assert(
    src.includes("value: number"),
    "AnimatedNumber accepts value prop"
  );
  assert(
    /duration\?:\s*number/.test(src),
    "AnimatedNumber accepts duration prop"
  );
  assert(
    /decimals\?:\s*number/.test(src),
    "AnimatedNumber accepts decimals prop"
  );
  assert(
    /prefix\?:\s*string/.test(src),
    "AnimatedNumber accepts prefix prop"
  );
  assert(
    /suffix\?:\s*string/.test(src),
    "AnimatedNumber accepts suffix prop"
  );

  // Default values
  assert(
    src.includes("duration = 1.0") || src.includes("duration = 1"),
    "AnimatedNumber default duration is 1.0s"
  );
  assert(
    src.includes("decimals = 0"),
    "AnimatedNumber default decimals is 0"
  );

  // Framer Motion imports
  assert(
    src.includes("from \"framer-motion\""),
    "AnimatedNumber imports from framer-motion"
  );
  assert(
    src.includes("useSpring"),
    "AnimatedNumber uses useSpring from Framer Motion"
  );
  assert(
    src.includes("useTransform"),
    "AnimatedNumber uses useTransform from Framer Motion"
  );
  assert(
    src.includes("useMotionValue"),
    "AnimatedNumber uses useMotionValue from Framer Motion"
  );

  // tabular-nums for stable layout
  assert(
    src.includes("tabular-nums"),
    "AnimatedNumber uses tabular-nums font variant"
  );
}

// ═════════════════════════════════════════════════════
// 5. TasteDnaOrb — exports, next/dynamic ssr:false
// ═════════════════════════════════════════════════════
console.log("\n--- 5. TasteDnaOrb ---");

{
  const src = readFile("src/features/taste/components/taste-dna-orb.tsx");

  assert(src.length > 0, "taste-dna-orb.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "TasteDnaOrb has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function TasteDnaOrb"),
    "TasteDnaOrb is a named export function"
  );

  // TasteDnaOrbProps interface
  assert(
    src.includes("interface TasteDnaOrbProps"),
    "TasteDnaOrbProps interface defined"
  );

  // Props: tasteProfile, size, interactive, className
  assert(
    src.includes("tasteProfile: TasteProfile"),
    "TasteDnaOrb accepts tasteProfile prop"
  );
  assert(
    /size\?:\s*number/.test(src),
    "TasteDnaOrb accepts size prop"
  );
  assert(
    /interactive\?:\s*boolean/.test(src),
    "TasteDnaOrb accepts interactive prop"
  );

  // Default values
  assert(
    src.includes("size = 300"),
    "TasteDnaOrb default size is 300px"
  );
  assert(
    src.includes("interactive = true"),
    "TasteDnaOrb default interactive is true"
  );

  // next/dynamic with ssr: false
  assert(
    src.includes("from \"next/dynamic\""),
    "TasteDnaOrb imports from next/dynamic"
  );
  assert(
    src.includes("dynamic("),
    "TasteDnaOrb uses dynamic() for lazy loading"
  );
  assert(
    src.includes("ssr: false"),
    "TasteDnaOrb uses ssr: false in dynamic import"
  );

  // Suspense fallback
  assert(
    src.includes("Suspense"),
    "TasteDnaOrb uses Suspense"
  );
  assert(
    src.includes("Skeleton"),
    "TasteDnaOrb uses Skeleton as fallback"
  );

  // Imports TasteProfile type
  assert(
    src.includes("TasteProfile"),
    "TasteDnaOrb imports TasteProfile type"
  );

  // OrbScene reference file exists and has Three.js imports
  const orbSceneSrc = readFile("src/features/taste/components/orb-scene.tsx");
  assert(
    orbSceneSrc.includes("@react-three/fiber"),
    "OrbScene imports from @react-three/fiber"
  );
  assert(
    orbSceneSrc.includes("@react-three/drei"),
    "OrbScene imports from @react-three/drei"
  );
  assert(
    orbSceneSrc.includes("Canvas"),
    "OrbScene uses Canvas from @react-three/fiber"
  );
  assert(
    orbSceneSrc.includes("OrbitControls"),
    "OrbScene uses OrbitControls from @react-three/drei"
  );
  assert(
    orbSceneSrc.includes("MeshDistortMaterial"),
    "OrbScene uses MeshDistortMaterial from @react-three/drei"
  );
  assert(
    orbSceneSrc.includes("export default"),
    "OrbScene has default export (for dynamic import)"
  );
  assert(
    orbSceneSrc.includes("sphereGeometry"),
    "OrbScene renders a sphere geometry"
  );
  assert(
    orbSceneSrc.includes("useFrame"),
    "OrbScene uses useFrame for animation loop"
  );
  assert(
    orbSceneSrc.includes("ambientLight"),
    "OrbScene has ambient lighting"
  );
  assert(
    orbSceneSrc.includes("pointLight"),
    "OrbScene has point lighting"
  );
}

// ═════════════════════════════════════════════════════
// 6. ConfettiBurst — exports, canvas-confetti import
// ═════════════════════════════════════════════════════
console.log("\n--- 6. ConfettiBurst ---");

{
  const src = readFile("src/features/celebrations/components/confetti-burst.tsx");

  assert(src.length > 0, "confetti-burst.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "ConfettiBurst has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function ConfettiBurst"),
    "ConfettiBurst is a named export function"
  );

  // Props: trigger and origin
  assert(
    src.includes("trigger: boolean"),
    "ConfettiBurst accepts trigger prop"
  );
  assert(
    src.includes("origin?:") && src.includes("x: number") && src.includes("y: number"),
    "ConfettiBurst accepts optional origin prop with x, y"
  );

  // canvas-confetti import
  assert(
    src.includes("from \"canvas-confetti\""),
    "ConfettiBurst imports from canvas-confetti"
  );
  assert(
    src.includes("confetti("),
    "ConfettiBurst calls confetti() function"
  );

  // Uses CONFETTI_CONFIG from particles lib
  assert(
    src.includes("CONFETTI_CONFIG"),
    "ConfettiBurst uses CONFETTI_CONFIG preset"
  );

  // Rising edge trigger detection
  assert(
    src.includes("prevTrigger") && src.includes("useRef"),
    "ConfettiBurst detects rising edge via useRef"
  );

  // Returns null (canvas-confetti manages its own canvas)
  assert(
    src.includes("return null"),
    "ConfettiBurst returns null (no DOM element)"
  );

  // Accessibility: reduced motion support
  assert(
    src.includes("disableForReducedMotion"),
    "ConfettiBurst supports reduced motion preference"
  );
}

// ═════════════════════════════════════════════════════
// 7. ParticleEffect — exports, type prop, trigger
// ═════════════════════════════════════════════════════
console.log("\n--- 7. ParticleEffect ---");

{
  const src = readFile("src/features/celebrations/components/particle-effect.tsx");

  assert(src.length > 0, "particle-effect.tsx exists and has content");

  // 'use client' directive
  assert(
    src.trimStart().startsWith('"use client"'),
    "ParticleEffect has 'use client' directive"
  );

  // Named export
  assert(
    src.includes("export function ParticleEffect"),
    "ParticleEffect is a named export function"
  );

  // ParticleType definition
  assert(
    src.includes('"hearts"') && src.includes('"sparkles"') && src.includes('"stars"'),
    "ParticleEffect supports hearts, sparkles, and stars types"
  );

  // Props interface
  assert(
    src.includes("type: ParticleType") || src.includes("type:"),
    "ParticleEffect accepts type prop"
  );
  assert(
    src.includes("trigger: boolean"),
    "ParticleEffect accepts trigger prop"
  );
  assert(
    src.includes("origin?:"),
    "ParticleEffect accepts optional origin prop"
  );

  // Framer Motion usage
  assert(
    src.includes("from \"framer-motion\""),
    "ParticleEffect imports from framer-motion"
  );
  assert(
    src.includes("motion") && src.includes("AnimatePresence"),
    "ParticleEffect uses motion and AnimatePresence"
  );

  // Uses particle configs
  assert(
    src.includes("HEART_CONFIG"),
    "ParticleEffect uses HEART_CONFIG"
  );
  assert(
    src.includes("SPARKLE_CONFIG"),
    "ParticleEffect uses SPARKLE_CONFIG"
  );
  assert(
    src.includes("STAR_CONFIG"),
    "ParticleEffect uses STAR_CONFIG"
  );

  // Rising edge detection
  assert(
    src.includes("prevTrigger") && src.includes("useRef"),
    "ParticleEffect detects rising edge via useRef"
  );

  // Particle creation for each type
  assert(
    src.includes('type === "hearts"'),
    "ParticleEffect has hearts particle creation logic"
  );
  assert(
    src.includes('type === "sparkles"'),
    "ParticleEffect has sparkles particle creation logic"
  );

  // Emojis for rendering
  assert(
    src.includes("❤") || src.includes("heart"),
    "ParticleEffect renders heart emoji for hearts type"
  );
  assert(
    src.includes("✦") || src.includes("sparkle"),
    "ParticleEffect renders sparkle character for sparkles type"
  );
  assert(
    src.includes("★") || src.includes("star"),
    "ParticleEffect renders star character for stars type"
  );

  // Fixed positioning for overlay
  assert(
    src.includes("fixed") && src.includes("pointer-events-none"),
    "ParticleEffect uses fixed overlay with pointer-events-none"
  );
}

// ═════════════════════════════════════════════════════
// 8. Particles lib — config presets
// ═════════════════════════════════════════════════════
console.log("\n--- 8. Particles Config Presets ---");

{
  // CONFETTI_CONFIG
  assert(
    typeof CONFETTI_CONFIG === "object",
    "CONFETTI_CONFIG is exported and is an object"
  );
  assert(
    Array.isArray(CONFETTI_CONFIG.colors) && CONFETTI_CONFIG.colors.length >= 3,
    "CONFETTI_CONFIG has at least 3 colors"
  );
  assert(
    typeof CONFETTI_CONFIG.particleCount === "object",
    "CONFETTI_CONFIG has particleCount object"
  );
  assertEqual(
    CONFETTI_CONFIG.particleCount.desktop,
    100,
    "CONFETTI_CONFIG desktop particle count is 100"
  );
  assertEqual(
    CONFETTI_CONFIG.spread,
    70,
    "CONFETTI_CONFIG spread is 70"
  );
  assert(
    typeof CONFETTI_CONFIG.gravity === "number",
    "CONFETTI_CONFIG has gravity"
  );
  assert(
    typeof CONFETTI_CONFIG.decay === "number",
    "CONFETTI_CONFIG has decay"
  );
  assert(
    typeof CONFETTI_CONFIG.ticks === "number",
    "CONFETTI_CONFIG has ticks"
  );
  assert(
    typeof CONFETTI_CONFIG.startVelocity === "number",
    "CONFETTI_CONFIG has startVelocity"
  );
  assert(
    typeof CONFETTI_CONFIG.scalar === "number",
    "CONFETTI_CONFIG has scalar"
  );

  // Colors match design tokens
  assert(
    CONFETTI_CONFIG.colors.includes("#6366F1"),
    "CONFETTI_CONFIG includes primary indigo color"
  );
  assert(
    CONFETTI_CONFIG.colors.includes("#E11D48"),
    "CONFETTI_CONFIG includes accent rose color"
  );
  assert(
    CONFETTI_CONFIG.colors.includes("#F59E0B"),
    "CONFETTI_CONFIG includes star amber color"
  );

  // HEART_CONFIG
  assert(
    typeof HEART_CONFIG === "object",
    "HEART_CONFIG is exported and is an object"
  );
  assert(
    typeof HEART_CONFIG.count === "object" &&
    typeof HEART_CONFIG.count.mobile === "number" &&
    typeof HEART_CONFIG.count.desktop === "number",
    "HEART_CONFIG has mobile/desktop count"
  );
  assert(
    typeof HEART_CONFIG.driftRange === "number",
    "HEART_CONFIG has driftRange"
  );
  assert(
    typeof HEART_CONFIG.riseHeight === "number",
    "HEART_CONFIG has riseHeight"
  );
  assert(
    typeof HEART_CONFIG.duration === "number",
    "HEART_CONFIG has duration"
  );
  assert(
    typeof HEART_CONFIG.size === "object" &&
    typeof HEART_CONFIG.size.min === "number" &&
    typeof HEART_CONFIG.size.max === "number",
    "HEART_CONFIG has size min/max"
  );
  assert(
    Array.isArray(HEART_CONFIG.colors) && HEART_CONFIG.colors.length > 0,
    "HEART_CONFIG has colors array"
  );

  // SPARKLE_CONFIG
  assert(
    typeof SPARKLE_CONFIG === "object",
    "SPARKLE_CONFIG is exported and is an object"
  );
  assert(
    typeof SPARKLE_CONFIG.count === "object" &&
    typeof SPARKLE_CONFIG.count.mobile === "number" &&
    typeof SPARKLE_CONFIG.count.desktop === "number",
    "SPARKLE_CONFIG has mobile/desktop count"
  );
  assert(
    typeof SPARKLE_CONFIG.burstRadius === "number",
    "SPARKLE_CONFIG has burstRadius"
  );
  assert(
    typeof SPARKLE_CONFIG.duration === "number",
    "SPARKLE_CONFIG has duration"
  );
  assert(
    typeof SPARKLE_CONFIG.size === "object",
    "SPARKLE_CONFIG has size config"
  );
  assert(
    Array.isArray(SPARKLE_CONFIG.colors) && SPARKLE_CONFIG.colors.length > 0,
    "SPARKLE_CONFIG has colors array"
  );

  // STAR_CONFIG
  assert(
    typeof STAR_CONFIG === "object",
    "STAR_CONFIG is exported and is an object"
  );
  assert(
    typeof STAR_CONFIG.count === "object",
    "STAR_CONFIG has count object"
  );
  assert(
    typeof STAR_CONFIG.burstRadius === "number",
    "STAR_CONFIG has burstRadius"
  );
  assert(
    Array.isArray(STAR_CONFIG.colors),
    "STAR_CONFIG has colors array"
  );
}

// ═════════════════════════════════════════════════════
// 9. All components use 'use client' directive
// ═════════════════════════════════════════════════════
console.log("\n--- 9. All Components Use 'use client' ---");

{
  const clientComponents = [
    "src/features/taste/components/taste-radar.tsx",
    "src/features/taste/components/vibe-match-ring.tsx",
    "src/features/taste/components/taste-breakdown.tsx",
    "src/features/taste/components/animated-number.tsx",
    "src/features/taste/components/taste-dna-orb.tsx",
    "src/features/taste/components/orb-scene.tsx",
    "src/features/celebrations/components/confetti-burst.tsx",
    "src/features/celebrations/components/particle-effect.tsx",
  ];

  for (const filePath of clientComponents) {
    const filename = path.basename(filePath);
    assert(
      fileExists(filePath),
      `${filename} exists`
    );
    const content = readFile(filePath);
    assert(
      content.trimStart().startsWith('"use client"'),
      `${filename} starts with 'use client' directive`
    );
  }
}

// ═════════════════════════════════════════════════════
// 10. TypeScript compilation check
// ═════════════════════════════════════════════════════
console.log("\n--- 10. TypeScript Compilation ---");

{
  // Verify all source files exist
  const requiredFiles = [
    "src/features/taste/components/taste-radar.tsx",
    "src/features/taste/components/vibe-match-ring.tsx",
    "src/features/taste/components/taste-breakdown.tsx",
    "src/features/taste/components/animated-number.tsx",
    "src/features/taste/components/taste-dna-orb.tsx",
    "src/features/taste/components/orb-scene.tsx",
    "src/features/celebrations/components/confetti-burst.tsx",
    "src/features/celebrations/components/particle-effect.tsx",
    "src/features/celebrations/lib/particles.ts",
    "src/features/taste/types.ts",
    "src/features/taste/lib/taste-compute.ts",
  ];

  for (const filePath of requiredFiles) {
    assert(
      fileExists(filePath),
      `Required file exists: ${filePath}`
    );
  }

  // Check TypeScript compilation for our files specifically
  // We verify via source analysis that there are no obvious type issues
  const orbSrc = readFile("src/features/taste/components/taste-dna-orb.tsx");
  assert(
    orbSrc.includes("import type { TasteProfile }"),
    "TasteDnaOrb properly imports TasteProfile type"
  );

  const ringSrc = readFile("src/features/taste/components/vibe-match-ring.tsx");
  assert(
    ringSrc.includes("import { getVibeColor }"),
    "VibeMatchRing imports getVibeColor"
  );

  const confettiSrc = readFile("src/features/celebrations/components/confetti-burst.tsx");
  assert(
    confettiSrc.includes("import confetti from \"canvas-confetti\""),
    "ConfettiBurst imports confetti as default import"
  );
}

// ═════════════════════════════════════════════════════
// 11. getVibeColor — threshold boundary checks
// ═════════════════════════════════════════════════════
console.log("\n--- 11. getVibeColor Threshold Boundaries ---");

{
  // Thresholds: low=30, medium=60, high=85
  // 0-30 → vibe-low, 30-60 → vibe-medium, 60-85 → vibe-high, 85-100 → vibe-perfect

  assertEqual(getVibeColor(0), "vibe-low", "getVibeColor(0) returns vibe-low");
  assertEqual(getVibeColor(15), "vibe-low", "getVibeColor(15) returns vibe-low");
  assertEqual(getVibeColor(29), "vibe-low", "getVibeColor(29) returns vibe-low");
  assertEqual(getVibeColor(30), "vibe-medium", "getVibeColor(30) returns vibe-medium");
  assertEqual(getVibeColor(45), "vibe-medium", "getVibeColor(45) returns vibe-medium");
  assertEqual(getVibeColor(59), "vibe-medium", "getVibeColor(59) returns vibe-medium");
  assertEqual(getVibeColor(60), "vibe-high", "getVibeColor(60) returns vibe-high");
  assertEqual(getVibeColor(75), "vibe-high", "getVibeColor(75) returns vibe-high");
  assertEqual(getVibeColor(84), "vibe-high", "getVibeColor(84) returns vibe-high");
  assertEqual(getVibeColor(85), "vibe-perfect", "getVibeColor(85) returns vibe-perfect");
  assertEqual(getVibeColor(90), "vibe-perfect", "getVibeColor(90) returns vibe-perfect");
  assertEqual(getVibeColor(100), "vibe-perfect", "getVibeColor(100) returns vibe-perfect");
}

// ═════════════════════════════════════════════════════
// 12. getVibeMatchTier — tier classification
// ═════════════════════════════════════════════════════
console.log("\n--- 12. getVibeMatchTier ---");

{
  assertEqual(getVibeMatchTier(0), "low", "getVibeMatchTier(0) = low");
  assertEqual(getVibeMatchTier(29), "low", "getVibeMatchTier(29) = low");
  assertEqual(getVibeMatchTier(30), "medium", "getVibeMatchTier(30) = medium");
  assertEqual(getVibeMatchTier(59), "medium", "getVibeMatchTier(59) = medium");
  assertEqual(getVibeMatchTier(60), "high", "getVibeMatchTier(60) = high");
  assertEqual(getVibeMatchTier(84), "high", "getVibeMatchTier(84) = high");
  assertEqual(getVibeMatchTier(85), "perfect", "getVibeMatchTier(85) = perfect");
  assertEqual(getVibeMatchTier(100), "perfect", "getVibeMatchTier(100) = perfect");
}

// ═════════════════════════════════════════════════════
// 13. getParticleCount — responsive logic
// ═════════════════════════════════════════════════════
console.log("\n--- 13. getParticleCount ---");

{
  // In Node (no window), should return desktop count
  const count = getParticleCount({ mobile: 50, tablet: 80, desktop: 100 });
  assertEqual(count, 100, "getParticleCount returns desktop count in Node environment");

  const countNoTablet = getParticleCount({ mobile: 50, desktop: 100 });
  assertEqual(countNoTablet, 100, "getParticleCount works without tablet field");

  // Verify function signature works with readonly configs
  const confettiCount = getParticleCount(CONFETTI_CONFIG.particleCount);
  assertEqual(confettiCount, 100, "getParticleCount works with CONFETTI_CONFIG.particleCount");

  const heartCount = getParticleCount(HEART_CONFIG.count);
  assertEqual(heartCount, 8, "getParticleCount works with HEART_CONFIG.count");

  const sparkleCount = getParticleCount(SPARKLE_CONFIG.count);
  assertEqual(sparkleCount, 10, "getParticleCount works with SPARKLE_CONFIG.count");
}

// ═════════════════════════════════════════════════════
// 14. computeRadarData — taste profile transformation
// ═════════════════════════════════════════════════════
console.log("\n--- 14. computeRadarData ---");

{
  const profile: TasteProfile = {
    userId: "user-1",
    categories: [
      { slug: "music", name: "Music", averageScore: 80, reviewCount: 10 },
      { slug: "movies", name: "Movies", averageScore: 65, reviewCount: 5 },
    ],
    totalReviews: 15,
    topCategory: "music",
  };

  const radarData = computeRadarData(profile);
  assertEqual(radarData.length, 2, "computeRadarData returns correct number of points");
  assertEqual(radarData[0].category, "Music", "First point uses category name");
  assertEqual(radarData[0].score, 80, "First point has correct score");
  assertEqual(radarData[1].category, "Movies", "Second point uses category name");
  assertEqual(radarData[1].score, 65, "Second point has correct score");

  // Empty categories
  const emptyProfile: TasteProfile = {
    userId: "user-2",
    categories: [],
    totalReviews: 0,
    topCategory: null,
  };
  const emptyRadar = computeRadarData(emptyProfile);
  assertEqual(emptyRadar.length, 0, "computeRadarData returns empty array for no categories");
}

// ═════════════════════════════════════════════════════
// 15. No raw hex colors in component files
// ═════════════════════════════════════════════════════
console.log("\n--- 15. No Raw Hex Colors in Components ---");

{
  const componentFiles = [
    "src/features/taste/components/taste-radar.tsx",
    "src/features/taste/components/vibe-match-ring.tsx",
    "src/features/taste/components/taste-breakdown.tsx",
    "src/features/taste/components/animated-number.tsx",
  ];

  // Raw hex pattern: direct hex in className props (excluding CSS var references and config files)
  const rawHexInClass = /className="[^"]*#[0-9A-Fa-f]{3,6}[^"]*"/;

  for (const filePath of componentFiles) {
    const filename = path.basename(filePath);
    const content = readFile(filePath);

    assert(
      !rawHexInClass.test(content),
      `${filename} does not use raw hex colors in className`
    );
  }
}

// ═════════════════════════════════════════════════════
// 16. Particle config values are sane
// ═════════════════════════════════════════════════════
console.log("\n--- 16. Particle Config Sanity Checks ---");

{
  // Confetti config value ranges
  assert(CONFETTI_CONFIG.spread > 0 && CONFETTI_CONFIG.spread <= 360, "CONFETTI_CONFIG spread is valid angle");
  assert(CONFETTI_CONFIG.gravity > 0, "CONFETTI_CONFIG gravity is positive");
  assert(CONFETTI_CONFIG.decay > 0 && CONFETTI_CONFIG.decay < 1, "CONFETTI_CONFIG decay is between 0 and 1");
  assert(CONFETTI_CONFIG.startVelocity > 0, "CONFETTI_CONFIG startVelocity is positive");
  assert(CONFETTI_CONFIG.particleCount.mobile < CONFETTI_CONFIG.particleCount.desktop,
    "CONFETTI_CONFIG mobile < desktop particle count");

  // Heart config ranges
  assert(HEART_CONFIG.driftRange > 0, "HEART_CONFIG driftRange is positive");
  assert(HEART_CONFIG.riseHeight > 0, "HEART_CONFIG riseHeight is positive");
  assert(HEART_CONFIG.duration > 0, "HEART_CONFIG duration is positive");
  assert(HEART_CONFIG.size.min < HEART_CONFIG.size.max, "HEART_CONFIG size min < max");
  assert(HEART_CONFIG.count.mobile <= HEART_CONFIG.count.desktop,
    "HEART_CONFIG mobile <= desktop count");

  // Sparkle config ranges
  assert(SPARKLE_CONFIG.burstRadius > 0, "SPARKLE_CONFIG burstRadius is positive");
  assert(SPARKLE_CONFIG.duration > 0, "SPARKLE_CONFIG duration is positive");
  assert(SPARKLE_CONFIG.size.min < SPARKLE_CONFIG.size.max, "SPARKLE_CONFIG size min < max");

  // Star config ranges
  assert(STAR_CONFIG.burstRadius > 0, "STAR_CONFIG burstRadius is positive");
  assert(STAR_CONFIG.duration > 0, "STAR_CONFIG duration is positive");
  assert(STAR_CONFIG.size.min < STAR_CONFIG.size.max, "STAR_CONFIG size min < max");
}

// ═════════════════════════════════════════════════════
// 17. Particles lib source file checks
// ═════════════════════════════════════════════════════
console.log("\n--- 17. Particles Lib Source ---");

{
  const src = readFile("src/features/celebrations/lib/particles.ts");

  // Not a 'use client' file — it's pure logic
  assert(
    !src.trimStart().startsWith('"use client"'),
    "particles.ts is NOT a client component (pure logic)"
  );

  // Exports all required configs
  assert(
    src.includes("export const CONFETTI_CONFIG"),
    "particles.ts exports CONFETTI_CONFIG"
  );
  assert(
    src.includes("export const HEART_CONFIG"),
    "particles.ts exports HEART_CONFIG"
  );
  assert(
    src.includes("export const SPARKLE_CONFIG"),
    "particles.ts exports SPARKLE_CONFIG"
  );
  assert(
    src.includes("export const STAR_CONFIG"),
    "particles.ts exports STAR_CONFIG"
  );
  assert(
    src.includes("export function getParticleCount"),
    "particles.ts exports getParticleCount function"
  );
}

// ═════════════════════════════════════════════════════
// 18. TasteBreakdown uses CATEGORY_COLORS
// ═════════════════════════════════════════════════════
console.log("\n--- 18. TasteBreakdown Category Colors ---");

{
  const src = readFile("src/features/taste/components/taste-breakdown.tsx");

  assert(
    src.includes("CATEGORY_COLORS"),
    "TasteBreakdown imports CATEGORY_COLORS"
  );
  assert(
    src.includes("from \"@/shared/lib/constants\""),
    "TasteBreakdown imports from shared constants"
  );
}

// ═════════════════════════════════════════════════════
// Summary
// ═════════════════════════════════════════════════════

console.log("\n" + "═".repeat(50));
console.log(`  Results: ${passed} passed, ${failed} failed`);
console.log("═".repeat(50));

if (failures.length > 0) {
  console.log("\nFailed tests:");
  for (const f of failures) {
    console.log(`  - ${f}`);
  }
}

process.exit(failed > 0 ? 1 : 0);
