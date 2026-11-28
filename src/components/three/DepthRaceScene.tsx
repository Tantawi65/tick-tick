"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

interface DepthRaceSceneProps {
  topThree: WeeklyStandingRow[];
  pointerX: number;
  pointerY: number;
  hoveredRank: number | null;
  onHoverRank: (rank: number | null) => void;
  scrollProgress: number; // 0.0 to 1.0 scrubbed from pinned section
}

// Classical World Cup Trophy that zooms forward, descends down, and widens with scroll
function CinematicWorldCup({
  smoothX,
  smoothY,
  scrollProgress,
}: {
  smoothX: number;
  smoothY: number;
  scrollProgress: number;
}) {
  const trophyRef = useRef<THREE.Group>(null);

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(1.0, 0.78, 0.32, THREE.LinearSRGBColorSpace),
        metalness: 0.98,
        roughness: 0.15,
        envMapIntensity: 2.0,
      }),
    []
  );

  const plinthMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.3,
        metalness: 0.8,
      }),
    []
  );

  const cupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.5, 0.0),
      new THREE.Vector2(0.48, 0.12),
      new THREE.Vector2(0.25, 0.22),
      new THREE.Vector2(0.15, 0.45),
      new THREE.Vector2(0.12, 0.72),
      new THREE.Vector2(0.24, 0.95),
      new THREE.Vector2(0.56, 1.3),
      new THREE.Vector2(0.72, 1.7),
      new THREE.Vector2(0.76, 2.05),
      new THREE.Vector2(0.68, 2.05),
      new THREE.Vector2(0.62, 1.7),
      new THREE.Vector2(0.48, 1.34),
      new THREE.Vector2(0.2, 0.98),
      new THREE.Vector2(0.0, 0.9),
    ];
    return new THREE.LatheGeometry(pts, 44);
  }, []);

  useFrame((state, delta) => {
    if (!trophyRef.current) return;
    const t = state.clock.getElapsedTime();

    // Scroll interpolation:
    // As user scrolls, the trophy advances from far Z (-5.2) to near Z (-3.4),
    // descends from Y = 0.1 down to Y = -1.15, and scales from 0.95 to 1.35
    // so the entire trophy (base, handles, rim, crown ring) stays 100% inside view without top clipping
    const targetZ = THREE.MathUtils.lerp(-5.2, -3.4, scrollProgress);
    const targetY = THREE.MathUtils.lerp(0.1, -1.15, scrollProgress);
    const targetScale = THREE.MathUtils.lerp(0.95, 1.35, scrollProgress);

    trophyRef.current.position.z = THREE.MathUtils.damp(
      trophyRef.current.position.z,
      targetZ,
      6,
      delta
    );
    trophyRef.current.position.y = THREE.MathUtils.damp(
      trophyRef.current.position.y,
      targetY + Math.sin(t * 1.2) * 0.04,
      6,
      delta
    );
    trophyRef.current.scale.setScalar(
      THREE.MathUtils.damp(trophyRef.current.scale.x, targetScale, 6, delta)
    );

    // Dynamic rotation: base continuous spin + scroll scrub rotation + pointer lean
    const scrollRotY = scrollProgress * Math.PI * 1.2;
    trophyRef.current.rotation.y = t * 0.25 + scrollRotY + smoothX * 0.3;
    trophyRef.current.rotation.x = Math.sin(t * 0.4) * 0.06 + smoothY * 0.15;
  });

  return (
    <group ref={trophyRef} position={[0, 0.1, -5.2]} scale={0.95}>
      {/* Plinth Base */}
      <mesh position={[0, -0.9, 0]} material={plinthMat} castShadow>
        <cylinderGeometry args={[0.82, 0.92, 0.3, 40]} />
      </mesh>
      <mesh position={[0, -0.72, 0]} material={goldMat} castShadow>
        <cylinderGeometry args={[0.7, 0.76, 0.08, 40]} />
      </mesh>
      <mesh position={[0, -0.58, 0]} material={plinthMat} castShadow>
        <cylinderGeometry args={[0.58, 0.65, 0.22, 40]} />
      </mesh>

      {/* Gold Chalice */}
      <mesh geometry={cupGeo} material={goldMat} position={[0, -0.48, 0]} castShadow />

      {/* Handles */}
      <mesh position={[-0.66, 0.52, 0]} rotation={[0, 0, Math.PI / 8]} material={goldMat} castShadow>
        <torusGeometry args={[0.38, 0.05, 16, 32, Math.PI * 1.15]} />
      </mesh>
      <mesh position={[0.66, 0.52, 0]} rotation={[0, 0, -Math.PI / 8]} material={goldMat} castShadow>
        <torusGeometry args={[0.38, 0.05, 16, 32, Math.PI * 1.15]} />
      </mesh>

      {/* Floating Crown Ring above rim */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.2}>
        <mesh position={[0, 1.62, 0]} material={goldMat}>
          <torusGeometry args={[0.72, 0.025, 20, 60]} />
        </mesh>
      </Float>

      {/* Golden Finish-Line Beacon */}
      <pointLight position={[0, 1.2, 0]} intensity={3.0} distance={10} color="#fef08a" />
    </group>
  );
}

// Simulated Sleek Aerodynamic Runner Model that widens outward and animates with scroll
function SimulatedRunner({
  rank,
  color,
  basePosition,
  isHovered,
  scrollProgress,
  onHover,
  onUnhover,
}: {
  rank: number;
  color: string;
  basePosition: [number, number, number];
  isHovered: boolean;
  scrollProgress: number;
  onHover: () => void;
  onUnhover: () => void;
}) {
  const runnerRef = useRef<THREE.Group>(null);
  const thrusterRef = useRef<THREE.Mesh>(null);
  const glowLightRef = useRef<THREE.PointLight>(null);

  const chassisMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.2,
        metalness: 0.85,
        envMapIntensity: 1.5,
      }),
    [color]
  );

  const obsidianMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.35,
        metalness: 0.7,
      }),
    []
  );

  const neonMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: color,
        transparent: true,
        opacity: 0.85,
      }),
    [color]
  );

  useFrame((state, delta) => {
    if (!runnerRef.current) return;
    const t = state.clock.getElapsedTime();

    // As user scrolls down, runners fan out / widen across the stage ("widen with the runners")
    // Rank 1 fans to left, Rank 2 fans to right, Rank 3 fans further left
    const widenFactor = 1 + scrollProgress * 0.9;
    const wideX = basePosition[0] * widenFactor;

    // Advance forward with scroll
    const scrollZ = basePosition[2] + scrollProgress * 0.8;

    const targetY = isHovered ? basePosition[1] + 0.26 : basePosition[1];
    const targetZ = isHovered ? scrollZ - 0.4 : scrollZ;
    const targetRotX = isHovered ? -0.25 : -0.12;
    const targetScale = isHovered ? 1.15 : 1.0;

    runnerRef.current.position.x = THREE.MathUtils.damp(
      runnerRef.current.position.x,
      wideX,
      6,
      delta
    );
    runnerRef.current.position.y = THREE.MathUtils.damp(
      runnerRef.current.position.y,
      targetY,
      8,
      delta
    );
    runnerRef.current.position.z = THREE.MathUtils.damp(
      runnerRef.current.position.z,
      targetZ,
      6,
      delta
    );

    runnerRef.current.rotation.x = THREE.MathUtils.damp(
      runnerRef.current.rotation.x,
      targetRotX,
      8,
      delta
    );

    runnerRef.current.scale.setScalar(
      THREE.MathUtils.damp(runnerRef.current.scale.x, targetScale, 8, delta)
    );

    if (thrusterRef.current) {
      thrusterRef.current.scale.z = isHovered
        ? 1.0 + Math.sin(t * 12) * 0.3
        : scrollProgress * 0.4;
    }
    if (glowLightRef.current) {
      glowLightRef.current.intensity = isHovered ? 2.5 : 0.4 + scrollProgress * 0.6;
    }
  });

  return (
    <group
      ref={runnerRef}
      position={[basePosition[0], basePosition[1], basePosition[2]]}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover();
      }}
      onPointerOut={() => onUnhover()}
    >
      {/* Aerodynamic Forward-Leaning Sprinter Body */}
      <mesh castShadow position={[0, 0.18, 0]}>
        <coneGeometry args={[0.26, 0.72, 5]} />
        <primitive object={chassisMat} attach="material" />
      </mesh>

      {/* Athletic Cockpit */}
      <mesh position={[0, 0.26, -0.08]} material={obsidianMat} castShadow>
        <sphereGeometry args={[0.13, 20, 20]} />
      </mesh>

      {/* Dual Aerofoils */}
      <mesh position={[-0.24, 0.14, 0.12]} rotation={[0, 0, -0.3]} material={chassisMat} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.42]} />
      </mesh>
      <mesh position={[0.24, 0.14, 0.12]} rotation={[0, 0, 0.3]} material={chassisMat} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.42]} />
      </mesh>

      {/* Illuminated Racing Stripe */}
      <mesh position={[0, 0.24, 0.15]} material={neonMat}>
        <boxGeometry args={[0.06, 0.18, 0.35]} />
      </mesh>

      {/* Thruster Jet Tail */}
      <mesh ref={thrusterRef} position={[0, 0.16, 0.42]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.1, 0.45, 12]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>

      <pointLight ref={glowLightRef} position={[0, -0.1, 0]} distance={2.5} color={color} />

      {/* Invisible Interactive Hit Collider */}
      <mesh visible={false}>
        <boxGeometry args={[1.0, 1.0, 1.4]} />
      </mesh>
    </group>
  );
}

// 3 Running Track Lanes that dynamically widen with scroll
function PerspectiveTrackLanes({ scrollProgress }: { scrollProgress: number }) {
  const lanes = useMemo(() => {
    return [-1.2, 0.0, 1.2].map((xOffset, i) => {
      const p1 = new THREE.Vector3(xOffset * 1.6, -0.65, 2.4);
      const p2 = new THREE.Vector3(xOffset * 0.32, -0.45, -5.2);
      const curve = new THREE.LineCurve3(p1, p2);
      const geo = new THREE.TubeGeometry(curve, 32, 0.022, 8, false);
      return { id: i, geo };
    });
  }, []);

  return (
    <group>
      {lanes.map((lane) => (
        <mesh key={lane.id} geometry={lane.geo}>
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.4}
            metalness={0.6}
            transparent
            opacity={0.45}
          />
        </mesh>
      ))}

      {/* Ground Shadow Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.68, -1.5]} receiveShadow>
        <planeGeometry args={[24, 24]} />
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
}: DepthRaceSceneProps) {
  const smoothRef = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const alpha = 1 - Math.pow(1 - 0.065, dt * 60);
    smoothRef.current.x += (pointerX - smoothRef.current.x) * alpha;
    smoothRef.current.y += (pointerY - smoothRef.current.y) * alpha;

    // Camera framing: elevated and looking slightly down so the trophy stays centered and framed
    const camY = 0.85 + smoothRef.current.y * 0.45;
    const camZ = 4.2;
    state.camera.position.x = -smoothRef.current.x * 1.2;
    state.camera.position.y = camY;
    state.camera.position.z = camZ;
    state.camera.lookAt(0, -0.2, -3.0);
  });

  const runnerPlacements: {
    basePosition: [number, number, number];
    defaultColor: string;
  }[] = [
    { basePosition: [-0.75, -0.42, 1.0], defaultColor: "#e5b84c" }, // #1 Nearest
    { basePosition: [0.75, -0.46, -0.9], defaultColor: "#2563eb" },  // #2 Mid
    { basePosition: [-0.55, -0.5, -2.7], defaultColor: "#059669" },  // #3 Furthest
  ];

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 12, 6]} intensity={2.2} castShadow />
      <directionalLight position={[-6, 6, -3]} intensity={0.8} color="#93c5fd" />
      <pointLight position={[0, 4, 1]} intensity={0.6} color="#ffffff" />

      {/* Cinematic World Cup that descends and widens with scroll */}
      <CinematicWorldCup
        smoothX={smoothRef.current.x}
        smoothY={smoothRef.current.y}
        scrollProgress={scrollProgress}
      />

      <PerspectiveTrackLanes scrollProgress={scrollProgress} />

      {topThree.map((player, idx) => {
        const rank = idx + 1;
        const config = runnerPlacements[idx] || runnerPlacements[0];
        const isHovered = hoveredRank === rank;

        return (
          <SimulatedRunner
            key={player.playerId}
            rank={rank}
            color={player.color || config.defaultColor}
            basePosition={config.basePosition}
            isHovered={isHovered}
            scrollProgress={scrollProgress}
            onHover={() => onHoverRank(rank)}
            onUnhover={() => onHoverRank(null)}
          />
        );
      })}
    </>
  );
}

export default function DepthRaceScene({
  topThree,
  pointerX,
  pointerY,
  hoveredRank,
  onHoverRank,
  scrollProgress = 0,
}: DepthRaceSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0.85, 4.2], fov: 42 }}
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
