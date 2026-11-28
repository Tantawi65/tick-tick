"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

interface FlightToTrophySceneProps {
  topThree: WeeklyStandingRow[];
  pointerX: number;
  pointerY: number;
  hoveredRank: number | null;
  onHoverRank: (rank: number | null) => void;
  scrollProgress: number; // 0.0 to 1.0 (drives camera dolly towards trophy)
}

// Iconic Classical World Cup / Football Trophy (Anchored firmly in world space at finish line)
function AnchoredWorldCup({ smoothX, smoothY }: { smoothX: number; smoothY: number }) {
  const trophyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Conductor Gold Material (Apple-grade PBR)
  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(1.0, 0.78, 0.32, THREE.LinearSRGBColorSpace),
        metalness: 0.98,
        roughness: 0.16,
        envMapIntensity: 2.2,
      }),
    []
  );

  const obsidianMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.28,
        metalness: 0.8,
      }),
    []
  );

  // Classical Chalice Lathe Geometry
  const cupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.48, 0.0),
      new THREE.Vector2(0.46, 0.12),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.14, 0.45),
      new THREE.Vector2(0.12, 0.72),
      new THREE.Vector2(0.24, 0.95),
      new THREE.Vector2(0.56, 1.3),
      new THREE.Vector2(0.72, 1.7),
      new THREE.Vector2(0.76, 2.05),
      new THREE.Vector2(0.66, 2.05),
      new THREE.Vector2(0.6, 1.7),
      new THREE.Vector2(0.46, 1.32),
      new THREE.Vector2(0.18, 0.96),
      new THREE.Vector2(0.0, 0.88),
    ];
    return new THREE.LatheGeometry(pts, 48);
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (trophyRef.current) {
      // Gentle continuous spin + subtle mouse lean
      trophyRef.current.rotation.y = t * 0.3 + smoothX * 0.2;
      trophyRef.current.rotation.x = Math.sin(t * 0.4) * 0.04 + smoothY * 0.1;
    }
    if (ringRef.current) {
      ringRef.current.rotation.y = -t * 0.45;
    }
  });

  return (
    // Anchored at finish line in 3D world space
    <group ref={trophyRef} position={[0, -0.15, -1.6]} scale={1.2}>
      {/* Multi-Tier Obsidian & Gold Base Plinth */}
      <mesh position={[0, -0.88, 0]} material={obsidianMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.88, 0.26, 48]} />
      </mesh>
      <mesh position={[0, -0.72, 0]} material={goldMat} castShadow>
        <cylinderGeometry args={[0.66, 0.72, 0.08, 48]} />
      </mesh>
      <mesh position={[0, -0.58, 0]} material={obsidianMat} castShadow>
        <cylinderGeometry args={[0.55, 0.62, 0.2, 48]} />
      </mesh>

      {/* Fluted Gold Stem & Chalice Body */}
      <mesh geometry={cupGeo} material={goldMat} position={[0, -0.48, 0]} castShadow receiveShadow />

      {/* Sweeping Championship Handles (Left & Right) */}
      <group position={[0, 0.48, 0]}>
        <mesh position={[-0.66, 0, 0]} rotation={[0, 0, Math.PI / 8]} material={goldMat} castShadow>
          <torusGeometry args={[0.38, 0.052, 16, 32, Math.PI * 1.15]} />
        </mesh>
        <mesh position={[0.66, 0, 0]} rotation={[0, 0, -Math.PI / 8]} material={goldMat} castShadow>
          <torusGeometry args={[0.38, 0.052, 16, 32, Math.PI * 1.15]} />
        </mesh>
      </group>

      {/* Floating Crown Ribbon Ring right above the rim */}
      <Float speed={2} rotationIntensity={0.15} floatIntensity={0.15}>
        <mesh ref={ringRef} position={[0, 1.15, 0]} material={goldMat}>
          <torusGeometry args={[0.54, 0.02, 20, 60]} />
        </mesh>
      </Float>

      {/* Warm Golden Core Radiance */}
      <pointLight position={[0, 1.0, 0]} intensity={2.4} distance={6} color="#fef08a" />
    </group>
  );
}

// Professional Architectural Player Monolith (Precision Titanium / Gold Pillars)
function PlayerMonolith({
  rank,
  name,
  color,
  position,
  isHovered,
  onHover,
  onUnhover,
}: {
  rank: number;
  name: string;
  color: string;
  position: [number, number, number];
  isHovered: boolean;
  onHover: () => void;
  onUnhover: () => void;
}) {
  const monolithRef = useRef<THREE.Group>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);

  // Precision Chamfered Metallic Pillar
  const pillarMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.18,
        metalness: 0.88,
        envMapIntensity: 1.6,
      }),
    [color]
  );

  const crownMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        roughness: 0.1,
        metalness: 0.95,
      }),
    []
  );

  useFrame((state, delta) => {
    if (!monolithRef.current) return;
    const t = state.clock.getElapsedTime();

    // Hover response: pillar lifts and pulses with light
    const targetY = isHovered ? position[1] + 0.28 : position[1];
    const targetScale = isHovered ? 1.12 : 1.0;

    monolithRef.current.position.y = THREE.MathUtils.damp(
      monolithRef.current.position.y,
      targetY + Math.sin(t * 1.5 + rank) * 0.02,
      8,
      delta
    );

    monolithRef.current.scale.setScalar(
      THREE.MathUtils.damp(monolithRef.current.scale.x, targetScale, 8, delta)
    );

    if (glowLightRef.current) {
      glowLightRef.current.intensity = isHovered ? 2.8 : 0.6;
    }
  });

  return (
    <group
      ref={monolithRef}
      position={[position[0], position[1], position[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover();
      }}
      onPointerOut={() => onUnhover()}
    >
      {/* Sleek Architectural Monolith Pillar */}
      <mesh position={[0, 0.45, 0]} material={pillarMat} castShadow receiveShadow>
        <cylinderGeometry args={[0.22, 0.26, 0.9, 32]} />
      </mesh>

      {/* Polished Chrome Crown Plate */}
      <mesh position={[0, 0.91, 0]} material={crownMat} castShadow>
        <cylinderGeometry args={[0.23, 0.23, 0.03, 32]} />
      </mesh>

      {/* Floating Rank Emblem Ring */}
      <mesh position={[0, 1.08, 0]} material={pillarMat}>
        <torusGeometry args={[0.16, 0.025, 16, 32]} />
      </mesh>

      {/* Interactive Aura Light */}
      <pointLight ref={glowLightRef} position={[0, 0.5, 0]} distance={2.4} color={color} />

      {/* Interactive Raycast Collider */}
      <mesh visible={false}>
        <cylinderGeometry args={[0.4, 0.4, 1.4, 16]} />
      </mesh>
    </group>
  );
}

// Clean Architectural Flight Corridor / Perspective Lanes
function FlightCorridor() {
  const guidelines = useMemo(() => {
    return [-1.8, -0.6, 0.6, 1.8].map((x, i) => {
      const p1 = new THREE.Vector3(x * 1.6, -1.05, 9.0);
      const p2 = new THREE.Vector3(x * 0.5, -0.85, -4.0);
      const curve = new THREE.LineCurve3(p1, p2);
      const geo = new THREE.TubeGeometry(curve, 32, 0.018, 8, false);
      return { id: i, geo };
    });
  }, []);

  return (
    <group>
      {guidelines.map((line) => (
        <mesh key={line.id} geometry={line.geo}>
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.3}
            metalness={0.7}
            transparent
            opacity={0.45}
          />
        </mesh>
      ))}

      {/* Ground Contact Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.06, 2.0]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <shadowMaterial opacity={0.08} />
      </mesh>
    </group>
  );
}

function SceneContent({
  topThree,
  pointerX,
  pointerY,
  hoveredRank,
  onHoverRank,
  scrollProgress,
}: FlightToTrophySceneProps) {
  const smoothRef = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const alpha = 1 - Math.pow(1 - 0.065, dt * 60);
    smoothRef.current.x += (pointerX - smoothRef.current.x) * alpha;
    smoothRef.current.y += (pointerY - smoothRef.current.y) * alpha;

    // THE CORE MECHANIC: SCROLL DOLLIES THE CAMERA FORWARD TOWARDS THE TROPHY
    // At scrollProgress = 0.0: Camera is far back (Z = 8.2, Y = 1.6), looking down the corridor at distant cup
    // At scrollProgress = 1.0: Camera has traveled forward to (Z = 3.8, Y = 0.75), framing the grand cup up close with generous headroom!
    const targetCamZ = THREE.MathUtils.lerp(8.2, 3.8, scrollProgress);
    const targetCamY = THREE.MathUtils.lerp(1.6, 0.75, scrollProgress);
    const lookAtY = THREE.MathUtils.lerp(0.45, 0.15, scrollProgress);
    const lookAtZ = -1.6;

    // Subtle pointer parallax added to camera
    state.camera.position.x = -smoothRef.current.x * 1.1;
    state.camera.position.y = targetCamY + smoothRef.current.y * 0.35;
    state.camera.position.z = THREE.MathUtils.damp(
      state.camera.position.z,
      targetCamZ,
      6,
      delta
    );

    state.camera.lookAt(0, lookAtY, lookAtZ);
  });

  // Staged along the corridor leading to the trophy at Z = -1.6:
  // Rank 1: Closest to the trophy (Z = 0.8, leading the flight)
  // Rank 2: Mid corridor (Z = 2.6)
  // Rank 3: Further back along corridor (Z = 4.8)
  const pillarConfigs: {
    position: [number, number, number];
    defaultColor: string;
  }[] = [
    { position: [-1.0, -1.05, 0.8], defaultColor: "#e5b84c" }, // #1 Gold (Prominently visible beside #1 badge)
    { position: [1.0, -1.05, 2.6], defaultColor: "#2563eb" },  // #2 Titanium Blue
    { position: [-1.15, -1.05, 4.8], defaultColor: "#059669" },  // #3 Emerald
  ];

  return (
    <>
      <ambientLight intensity={1.1} />
      {/* Front-Facing Key Light for Rich Champagne-Gold Specular Highlights */}
      <directionalLight position={[0, 3, 5]} intensity={2.8} color="#fffbeb" castShadow />
      <directionalLight position={[7, 12, 7]} intensity={2.2} castShadow />
      <directionalLight position={[-7, 7, -3]} intensity={1.0} color="#93c5fd" />
      <pointLight position={[0, 1.2, 0.5]} intensity={1.2} distance={5} color="#fef08a" />

      {/* Anchored World Cup Trophy at the destination */}
      <AnchoredWorldCup
        smoothX={smoothRef.current.x}
        smoothY={smoothRef.current.y}
      />

      {/* Perspective Flight Corridor */}
      <FlightCorridor />

      {/* Professional Architectural Player Monoliths */}
      {topThree.map((player, idx) => {
        const rank = idx + 1;
        const config = pillarConfigs[idx] || pillarConfigs[0];
        const isHovered = hoveredRank === rank;

        return (
          <PlayerMonolith
            key={player.playerId}
            rank={rank}
            name={player.name}
            color={player.color || config.defaultColor}
            position={config.position}
            isHovered={isHovered}
            onHover={() => onHoverRank(rank)}
            onUnhover={() => onHoverRank(null)}
          />
        );
      })}
    </>
  );
}

export default function FlightToTrophyScene({
  topThree,
  pointerX,
  pointerY,
  hoveredRank,
  onHoverRank,
  scrollProgress = 0,
}: FlightToTrophySceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 1.6, 8.0], fov: 42 }}
        shadows
        gl={{ antialias: true, alpha: true }}
      >
        <SceneContent
          topThree={topThree}
          pointerX={pointerX}
          pointerY={pointerY}
          hoveredRank={hoveredRank}
          onHoverRank={onHoverRank}
          scrollProgress={scrollProgress}
        />
      </Canvas>
    </div>
  );
}
