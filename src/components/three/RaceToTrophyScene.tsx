"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

interface RaceToTrophySceneProps {
  topThree: WeeklyStandingRow[];
  pointerX: number;
  pointerY: number;
}

// Sleek Center Trophy
function CenterpieceTrophy({ smoothX, smoothY }: { smoothX: number; smoothY: number }) {
  const trophyRef = useRef<THREE.Group>(null);
  const knotRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 1 / 30);

    if (knotRef.current) {
      knotRef.current.rotation.y = t * 0.4 + smoothX * 0.3;
      knotRef.current.rotation.x = Math.sin(t * 0.5) * 0.15 + smoothY * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.y = -t * 0.25 - smoothX * 0.2;
      ringRef.current.rotation.z = Math.cos(t * 0.4) * 0.15;
    }
  });

  return (
    <group ref={trophyRef} position={[0, -0.2, -0.6]}>
      {/* Central Floating Championship Knot */}
      <Float speed={2.5} rotationIntensity={0.25} floatIntensity={0.4}>
        <mesh ref={knotRef} castShadow receiveShadow>
          <torusKnotGeometry args={[0.75, 0.22, 128, 32, 2, 3]} />
          <meshStandardMaterial
            color="#e5b84c"
            roughness={0.2}
            metalness={0.88}
            envMapIntensity={1.3}
          />
        </mesh>

        {/* Chrome Halo Ring */}
        <mesh ref={ringRef} castShadow>
          <torusGeometry args={[1.35, 0.032, 32, 100]} />
          <meshStandardMaterial
            color="#e2e8f0"
            roughness={0.15}
            metalness={0.95}
          />
        </mesh>
      </Float>

      {/* Floating Center Core Light */}
      <pointLight position={[0, 0, 0]} intensity={1.5} distance={3} color="#fef08a" />
    </group>
  );
}

// 3D Race Track Curve for each runner converging toward center trophy
function RunnerTrack({
  startPoint,
  midPoint,
  endPoint,
  color,
  progress,
  rank,
  initials,
}: {
  startPoint: [number, number, number];
  midPoint: [number, number, number];
  endPoint: [number, number, number];
  color: string;
  progress: number; // 0 to 1 along curve
  rank: number;
  initials: string;
}) {
  const runnerGroupRef = useRef<THREE.Group>(null);

  // Quadratic Bezier Curve
  const { curve, tubeGeo } = useMemo(() => {
    const v0 = new THREE.Vector3(...startPoint);
    const v1 = new THREE.Vector3(...midPoint);
    const v2 = new THREE.Vector3(...endPoint);
    const c = new THREE.QuadraticBezierCurve3(v0, v1, v2);
    const geo = new THREE.TubeGeometry(c, 48, 0.02, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [startPoint, midPoint, endPoint]);

  // Position runner on curve with subtle running oscillation
  useFrame((state) => {
    if (!runnerGroupRef.current) return;
    const t = state.clock.getElapsedTime();
    // runner pulses slightly forward and back around their progress point
    const osc = Math.sin(t * 2.5 + rank) * 0.03;
    const effectiveProgress = Math.max(0.1, Math.min(0.92, progress + osc));

    const pos = curve.getPointAt(effectiveProgress);
    runnerGroupRef.current.position.copy(pos);
  });

  return (
    <group>
      {/* Visual Track Line */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.5}
          transparent
          opacity={0.35}
        />
      </mesh>

      {/* Runner Moving Along Track */}
      <group ref={runnerGroupRef}>
        {/* Core Glowing Orb */}
        <mesh castShadow>
          <sphereGeometry args={[0.22, 24, 24]} />
          <meshStandardMaterial
            color={color}
            roughness={0.2}
            metalness={0.8}
            emissive={color}
            emissiveIntensity={0.5}
          />
        </mesh>

        {/* Outer Orbital Pulse Ring */}
        <mesh>
          <ringGeometry args={[0.28, 0.33, 32]} />
          <meshBasicMaterial
            color={color}
            side={THREE.DoubleSide}
            transparent
            opacity={0.6}
          />
        </mesh>
      </group>
    </group>
  );
}

function SceneContent({
  topThree,
  pointerX,
  pointerY,
}: RaceToTrophySceneProps) {
  const smoothRef = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const alpha = 1 - Math.pow(1 - 0.06, dt * 60);
    smoothRef.current.x += (pointerX - smoothRef.current.x) * alpha;
    smoothRef.current.y += (pointerY - smoothRef.current.y) * alpha;

    // Cinematic camera translation & lookAt per add-mouse-driven-orbit skill
    state.camera.position.x = -smoothRef.current.x * 0.9;
    state.camera.position.y = smoothRef.current.y * 0.6 + 0.3;
    state.camera.lookAt(0, 0, 0);
  });

  // Track configs for up to 3 runners converging towards center [0, 0.1, 0]
  // #1 comes from right-front (closest to trophy, e.g. 85%)
  // #2 comes from left-front (chasing, e.g. 70%)
  // #3 comes from deep bottom-left/back (e.g. 52%)
  const trackConfigs = [
    {
      startPoint: [3.4, 0.8, 0.8] as [number, number, number],
      midPoint: [2.0, 0.4, 0.4] as [number, number, number],
      endPoint: [0.65, 0.15, 0.1] as [number, number, number],
      defaultColor: "#e5b84c", // Gold for #1
      defaultProgress: 0.84,
    },
    {
      startPoint: [-3.2, 0.6, 0.5] as [number, number, number],
      midPoint: [-1.8, 0.2, 0.3] as [number, number, number],
      endPoint: [-0.65, 0.12, 0.1] as [number, number, number],
      defaultColor: "#2563eb", // Blue for #2
      defaultProgress: 0.68,
    },
    {
      startPoint: [-1.8, -1.6, -0.6] as [number, number, number],
      midPoint: [-0.9, -0.9, -0.3] as [number, number, number],
      endPoint: [-0.3, -0.3, -0.05] as [number, number, number],
      defaultColor: "#059669", // Emerald for #3
      defaultProgress: 0.52,
    },
  ];

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 5]} intensity={2.0} castShadow />
      <directionalLight position={[-5, 4, -3]} intensity={0.7} color="#93c5fd" />
      <pointLight position={[0, -2, 2]} intensity={0.5} color="#e2e8f0" />

      {/* Central Trophy */}
      <CenterpieceTrophy
        smoothX={smoothRef.current.x}
        smoothY={smoothRef.current.y}
      />

      {/* Converging Runner Tracks */}
      {topThree.map((player, idx) => {
        const config = trackConfigs[idx] || trackConfigs[0];
        // Dynamic progress based on rank points relative to leader
        const leaderPoints = Math.max(1, topThree[0]?.weeklyPoints || 1);
        const playerPoints = player.weeklyPoints || 0;
        const relativeRatio = playerPoints / leaderPoints;
        const computedProgress = Math.max(
          0.35,
          Math.min(0.88, config.defaultProgress * (0.6 + 0.4 * relativeRatio))
        );

        return (
          <RunnerTrack
            key={player.playerId}
            startPoint={config.startPoint}
            midPoint={config.midPoint}
            endPoint={config.endPoint}
            color={player.color || config.defaultColor}
            progress={computedProgress}
            rank={idx + 1}
            initials={player.initials || player.name.slice(0, 2).toUpperCase()}
          />
        );
      })}
    </>
  );
}

export default function RaceToTrophyScene({
  topThree,
  pointerX,
  pointerY,
}: RaceToTrophySceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0.1, 5.6], fov: 42 }}
        shadows
        gl={{ antialias: true, alpha: true }}
      >
        <SceneContent
          topThree={topThree}
          pointerX={pointerX}
          pointerY={pointerY}
        />
      </Canvas>
    </div>
  );
}
