"use client";

import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, MeshDistortMaterial } from "@react-three/drei";
import * as THREE from "three";

interface OrbSceneProps {
  colorBands: Array<{ color: string; weight: number }>;
  size: number;
  interactive: boolean;
}

/**
 * Glowing orb mesh that slowly auto-rotates.
 * Color is the dominant band's color; emissive glow adds depth.
 */
function GlowingOrb({
  colorBands,
}: {
  colorBands: Array<{ color: string; weight: number }>;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  // Determine the dominant color (highest weight band)
  const { mainColor, emissiveColor } = useMemo(() => {
    const sorted = [...colorBands].sort((a, b) => b.weight - a.weight);
    const main = sorted[0]?.color ?? "#6366F1";
    // Secondary color for emissive glow
    const secondary = sorted[1]?.color ?? main;
    return { mainColor: main, emissiveColor: secondary };
  }, [colorBands]);

  // Slow auto-rotation
  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.3;
      meshRef.current.rotation.x += delta * 0.1;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.2, 64, 64]} />
      <MeshDistortMaterial
        color={mainColor}
        emissive={emissiveColor}
        emissiveIntensity={0.3}
        roughness={0.3}
        metalness={0.6}
        distort={0.25}
        speed={1.5}
        transparent
        opacity={0.9}
      />
    </mesh>
  );
}

/**
 * Inner glow sphere for the bloom/haze effect.
 */
function InnerGlow({ color }: { color: string }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y -= delta * 0.15;
    }
  });

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[1.0, 32, 32]} />
      <meshBasicMaterial
        color={color}
        transparent
        opacity={0.15}
      />
    </mesh>
  );
}

export default function OrbScene({
  colorBands,
  size,
  interactive,
}: OrbSceneProps) {
  const dominantColor = colorBands[0]?.color ?? "#6366F1";

  return (
    <Canvas
      camera={{ position: [0, 0, 3.5], fov: 45 }}
      style={{ width: size, height: size }}
      gl={{ antialias: true, alpha: true }}
    >
      {/* Lighting */}
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1} color="#ffffff" />
      <pointLight
        position={[-3, -3, 2]}
        intensity={0.6}
        color={dominantColor}
      />

      {/* Orb meshes */}
      <InnerGlow color={dominantColor} />
      <GlowingOrb colorBands={colorBands} />

      {/* Interactive controls */}
      {interactive && (
        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate={false}
          dampingFactor={0.1}
          rotateSpeed={0.5}
        />
      )}
    </Canvas>
  );
}
