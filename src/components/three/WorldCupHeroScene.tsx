"use client";

import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

interface WorldCupHeroSceneProps {
  topThree: WeeklyStandingRow[];
  pointerX: number;
  pointerY: number;
}

// Iconic Football / World Championship Cup
function WorldChampionshipCup({ smoothX, smoothY }: { smoothX: number; smoothY: number }) {
  const trophyGroupRef = useRef<THREE.Group>(null);
  const cupMeshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  // Linear F0 conductor gold per 3d-metal-material skill
  const goldMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(1.0, 0.76, 0.32, THREE.LinearSRGBColorSpace),
        metalness: 0.98,
        roughness: 0.16,
        envMapIntensity: 1.5,
      }),
    []
  );

  const darkPlinthMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.35,
        metalness: 0.7,
      }),
    []
  );

  const silverRibbonMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#f1f5f9",
        metalness: 0.95,
        roughness: 0.14,
      }),
    []
  );

  // Sculpted Classical Championship Cup via LatheGeometry
  const chaliceGeo = useMemo(() => {
    const points = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.48, 0.0),
      new THREE.Vector2(0.46, 0.12),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.14, 0.44),
      new THREE.Vector2(0.12, 0.7),
      new THREE.Vector2(0.22, 0.92),
      new THREE.Vector2(0.54, 1.25),
      new THREE.Vector2(0.68, 1.65),
      new THREE.Vector2(0.72, 1.95),
      new THREE.Vector2(0.64, 1.95),
      new THREE.Vector2(0.58, 1.62),
      new THREE.Vector2(0.44, 1.28),
      new THREE.Vector2(0.18, 0.94),
      new THREE.Vector2(0.0, 0.88),
    ];
    return new THREE.LatheGeometry(points, 48);
  }, []);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (trophyGroupRef.current) {
      trophyGroupRef.current.rotation.y = t * 0.35 + smoothX * 0.4;
      trophyGroupRef.current.rotation.x = Math.sin(t * 0.4) * 0.08 + smoothY * 0.2;
    }
    if (ringRef.current) {
      ringRef.current.rotation.y = -t * 0.45;
      ringRef.current.rotation.x = Math.cos(t * 0.3) * 0.2;
    }
  });

  return (
    <group ref={trophyGroupRef} position={[0, -0.15, 0]}>
      {/* Multi-Tier Prestigious Plinth Base */}
      <mesh position={[0, -0.9, 0]} material={darkPlinthMaterial} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.88, 0.28, 48]} />
      </mesh>
      <mesh position={[0, -0.72, 0]} material={goldMaterial} castShadow>
        <cylinderGeometry args={[0.66, 0.72, 0.08, 48]} />
      </mesh>
      <mesh position={[0, -0.58, 0]} material={darkPlinthMaterial} castShadow>
        <cylinderGeometry args={[0.55, 0.62, 0.2, 48]} />
      </mesh>

      {/* Fluted Gold Stem & Cup Bowl */}
      <mesh
        ref={cupMeshRef}
        geometry={chaliceGeo}
        material={goldMaterial}
        position={[0, -0.48, 0]}
        castShadow
        receiveShadow
      />

      {/* Sweeping Championship Handles (Left & Right) */}
      <group position={[0, 0.46, 0]}>
        {/* Left Curved Handle */}
        <mesh position={[-0.64, 0, 0]} rotation={[0, 0, Math.PI / 8]} material={goldMaterial} castShadow>
          <torusGeometry args={[0.38, 0.052, 16, 32, Math.PI * 1.15]} />
        </mesh>
        {/* Right Curved Handle */}
        <mesh position={[0.64, 0, 0]} rotation={[0, 0, -Math.PI / 8]} material={goldMaterial} castShadow>
          <torusGeometry args={[0.38, 0.052, 16, 32, Math.PI * 1.15]} />
        </mesh>
      </group>

      {/* Floating Crown Ribbon Ring */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
        <mesh ref={ringRef} position={[0, 1.48, 0]} material={silverRibbonMaterial} castShadow>
          <torusGeometry args={[0.68, 0.024, 24, 64]} />
        </mesh>
      </Float>

      {/* Internal Warm Gold Glow */}
      <pointLight position={[0, 1.1, 0]} intensity={1.8} distance={3} color="#fef08a" />
    </group>
  );
}

// Procedural Stylized Athletic Human Runner (Full Sprint Gait)
function HumanSprintRunner({
  color,
  runCycleSpeed = 7.5,
  scale = 1.0,
}: {
  color: string;
  runCycleSpeed?: number;
  scale?: number;
}) {
  const runnerRootRef = useRef<THREE.Group>(null);
  const leftHipRef = useRef<THREE.Group>(null);
  const rightHipRef = useRef<THREE.Group>(null);
  const leftKneeRef = useRef<THREE.Group>(null);
  const rightKneeRef = useRef<THREE.Group>(null);
  const leftShoulderRef = useRef<THREE.Group>(null);
  const rightShoulderRef = useRef<THREE.Group>(null);

  const runnerMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.25,
        metalness: 0.6,
      }),
    [color]
  );

  const jointMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.3,
        metalness: 0.7,
      }),
    []
  );

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    const cycle = t * runCycleSpeed;

    // Athletic sprint bounce & forward lean
    if (runnerRootRef.current) {
      runnerRootRef.current.position.y = Math.abs(Math.sin(cycle * 2)) * 0.05;
    }

    // Leg stride mechanics
    if (leftHipRef.current) {
      leftHipRef.current.rotation.x = Math.sin(cycle) * 0.85;
    }
    if (rightHipRef.current) {
      rightHipRef.current.rotation.x = -Math.sin(cycle) * 0.85;
    }

    // Knee flexion during recovery phase
    if (leftKneeRef.current) {
      leftKneeRef.current.rotation.x = Math.max(0, -Math.sin(cycle) * 1.15);
    }
    if (rightKneeRef.current) {
      rightKneeRef.current.rotation.x = Math.max(0, Math.sin(cycle) * 1.15);
    }

    // Arm drive mechanics (opposite to leg swing)
    if (leftShoulderRef.current) {
      leftShoulderRef.current.rotation.x = -Math.sin(cycle) * 0.75;
    }
    if (rightShoulderRef.current) {
      rightShoulderRef.current.rotation.x = Math.sin(cycle) * 0.75;
    }
  });

  return (
    <group scale={scale}>
      <group ref={runnerRootRef}>
        {/* Torso & Head (Leaning forward at sprint angle) */}
        <group rotation={[0.32, 0, 0]}>
          {/* Head with athletic visor/face angle */}
          <mesh position={[0, 0.44, 0.06]} material={runnerMat} castShadow>
            <sphereGeometry args={[0.11, 24, 24]} />
          </mesh>

          {/* Athletic Torso / Chest */}
          <mesh position={[0, 0.16, 0]} material={runnerMat} castShadow>
            <cylinderGeometry args={[0.11, 0.08, 0.34, 16]} />
          </mesh>

          {/* Waist Joint */}
          <mesh position={[0, -0.04, 0]} material={jointMat}>
            <sphereGeometry args={[0.08, 16, 16]} />
          </mesh>

          {/* Left Arm & Shoulder */}
          <group ref={leftShoulderRef} position={[-0.14, 0.28, 0]}>
            <mesh material={jointMat}>
              <sphereGeometry args={[0.045, 12, 12]} />
            </mesh>
            {/* Upper Arm */}
            <mesh position={[0, -0.11, 0.02]} rotation={[0.4, 0, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.035, 0.03, 0.2, 12]} />
            </mesh>
            {/* Forearm bent forward at elbow */}
            <mesh position={[0, -0.22, 0.09]} rotation={[0.9, 0, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.03, 0.026, 0.18, 12]} />
            </mesh>
          </group>

          {/* Right Arm & Shoulder */}
          <group ref={rightShoulderRef} position={[0.14, 0.28, 0]}>
            <mesh material={jointMat}>
              <sphereGeometry args={[0.045, 12, 12]} />
            </mesh>
            {/* Upper Arm */}
            <mesh position={[0, -0.11, 0.02]} rotation={[0.4, 0, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.035, 0.03, 0.2, 12]} />
            </mesh>
            {/* Forearm bent forward at elbow */}
            <mesh position={[0, -0.22, 0.09]} rotation={[0.9, 0, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.03, 0.026, 0.18, 12]} />
            </mesh>
          </group>
        </group>

        {/* Pelvis & Lower Body */}
        <group position={[0, -0.04, 0]}>
          {/* Left Leg Hip */}
          <group ref={leftHipRef} position={[-0.08, 0, 0]}>
            <mesh material={jointMat}>
              <sphereGeometry args={[0.045, 12, 12]} />
            </mesh>
            {/* Thigh */}
            <mesh position={[0, -0.14, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.042, 0.035, 0.24, 12]} />
            </mesh>
            {/* Knee & Calf */}
            <group ref={leftKneeRef} position={[0, -0.26, 0]}>
              <mesh material={jointMat}>
                <sphereGeometry args={[0.038, 12, 12]} />
              </mesh>
              <mesh position={[0, -0.13, 0]} material={runnerMat} castShadow>
                <cylinderGeometry args={[0.035, 0.028, 0.24, 12]} />
              </mesh>
              {/* Foot */}
              <mesh position={[0, -0.25, 0.04]} material={jointMat}>
                <boxGeometry args={[0.05, 0.04, 0.12]} />
              </mesh>
            </group>
          </group>

          {/* Right Leg Hip */}
          <group ref={rightHipRef} position={[0.08, 0, 0]}>
            <mesh material={jointMat}>
              <sphereGeometry args={[0.045, 12, 12]} />
            </mesh>
            {/* Thigh */}
            <mesh position={[0, -0.14, 0]} material={runnerMat} castShadow>
              <cylinderGeometry args={[0.042, 0.035, 0.24, 12]} />
            </mesh>
            {/* Knee & Calf */}
            <group ref={rightKneeRef} position={[0, -0.26, 0]}>
              <mesh material={jointMat}>
                <sphereGeometry args={[0.038, 12, 12]} />
              </mesh>
              <mesh position={[0, -0.13, 0]} material={runnerMat} castShadow>
                <cylinderGeometry args={[0.035, 0.028, 0.24, 12]} />
              </mesh>
              {/* Foot */}
              <mesh position={[0, -0.25, 0.04]} material={jointMat}>
                <boxGeometry args={[0.05, 0.04, 0.12]} />
              </mesh>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

// Running Lane with Active Human Sprinting Toward Trophy
function RunnerLane({
  startPoint,
  midPoint,
  endPoint,
  color,
  progress,
  rank,
}: {
  startPoint: [number, number, number];
  midPoint: [number, number, number];
  endPoint: [number, number, number];
  color: string;
  progress: number;
  rank: number;
}) {
  const runnerAnchorRef = useRef<THREE.Group>(null);

  const { curve, tubeGeo } = useMemo(() => {
    const v0 = new THREE.Vector3(...startPoint);
    const v1 = new THREE.Vector3(...midPoint);
    const v2 = new THREE.Vector3(...endPoint);
    const c = new THREE.QuadraticBezierCurve3(v0, v1, v2);
    const geo = new THREE.TubeGeometry(c, 48, 0.025, 8, false);
    return { curve: c, tubeGeo: geo };
  }, [startPoint, midPoint, endPoint]);

  useFrame((state) => {
    if (!runnerAnchorRef.current) return;
    const t = state.clock.getElapsedTime();
    // Subtle race sprint surge along track
    const surge = Math.sin(t * 3.5 + rank) * 0.025;
    const clampedProgress = Math.max(0.12, Math.min(0.9, progress + surge));

    // Get position and forward tangent along curve so runner faces the trophy
    const pos = curve.getPointAt(clampedProgress);
    const tangent = curve.getTangentAt(clampedProgress).normalize();

    runnerAnchorRef.current.position.copy(pos);
    // Orient runner toward travel direction
    const targetPos = pos.clone().add(tangent);
    runnerAnchorRef.current.lookAt(targetPos);
  });

  return (
    <group>
      {/* Illuminated Race Lane */}
      <mesh geometry={tubeGeo}>
        <meshStandardMaterial
          color={color}
          roughness={0.25}
          metalness={0.8}
          transparent
          opacity={0.4}
        />
      </mesh>

      {/* Human Runner Oriented Along Track */}
      <group ref={runnerAnchorRef}>
        <HumanSprintRunner color={color} runCycleSpeed={8.0 + rank * 0.5} scale={1.15} />

        {/* Dynamic Light Aura Under Runner */}
        <pointLight position={[0, -0.3, 0]} intensity={0.9} distance={1.8} color={color} />
      </group>
    </group>
  );
}

function SceneContent({
  topThree,
  pointerX,
  pointerY,
}: WorldCupHeroSceneProps) {
  const smoothRef = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const alpha = 1 - Math.pow(1 - 0.065, dt * 60);
    smoothRef.current.x += (pointerX - smoothRef.current.x) * alpha;
    smoothRef.current.y += (pointerY - smoothRef.current.y) * alpha;

    // Cinematic camera translation & lookAt per add-mouse-driven-orbit skill
    state.camera.position.x = -smoothRef.current.x * 1.1;
    state.camera.position.y = smoothRef.current.y * 0.6 + 0.4;
    state.camera.lookAt(0, 0.1, 0);
  });

  // Sprint lanes converging directly to World Cup Trophy at [0, -0.15, 0]
  const laneConfigs = [
    {
      startPoint: [3.8, 0.7, 0.6] as [number, number, number],
      midPoint: [2.2, 0.3, 0.3] as [number, number, number],
      endPoint: [0.95, -0.05, 0.1] as [number, number, number],
      defaultColor: "#e5b84c", // Gold for #1
      defaultProgress: 0.82,
    },
    {
      startPoint: [-3.8, 0.6, 0.5] as [number, number, number],
      midPoint: [-2.1, 0.2, 0.25] as [number, number, number],
      endPoint: [-0.95, -0.05, 0.1] as [number, number, number],
      defaultColor: "#2563eb", // Blue for #2
      defaultProgress: 0.68,
    },
    {
      startPoint: [-1.6, -1.8, -0.5] as [number, number, number],
      midPoint: [-0.9, -0.9, -0.2] as [number, number, number],
      endPoint: [-0.4, -0.35, 0.0] as [number, number, number],
      defaultColor: "#059669", // Emerald for #3
      defaultProgress: 0.52,
    },
  ];

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[6, 9, 6]} intensity={2.2} castShadow />
      <directionalLight position={[-6, 5, -4]} intensity={0.8} color="#93c5fd" />
      <pointLight position={[0, -2, 3]} intensity={0.6} color="#e2e8f0" />

      {/* The World Championship Cup in the Center */}
      <WorldChampionshipCup
        smoothX={smoothRef.current.x}
        smoothY={smoothRef.current.y}
      />

      {/* Human Runners Sprinting In From Left, Right & Depth */}
      {topThree.map((player, idx) => {
        const config = laneConfigs[idx] || laneConfigs[0];
        const leaderPoints = Math.max(1, topThree[0]?.weeklyPoints || 1);
        const playerPoints = player.weeklyPoints || 0;
        const relativeRatio = playerPoints / leaderPoints;
        const computedProgress = Math.max(
          0.38,
          Math.min(0.88, config.defaultProgress * (0.65 + 0.35 * relativeRatio))
        );

        return (
          <RunnerLane
            key={player.playerId}
            startPoint={config.startPoint}
            midPoint={config.midPoint}
            endPoint={config.endPoint}
            color={player.color || config.defaultColor}
            progress={computedProgress}
            rank={idx + 1}
          />
        );
      })}

      {/* Clean Floor Shadow Plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.2, 0]} receiveShadow>
        <planeGeometry args={[16, 16]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </>
  );
}

export default function WorldCupHeroScene({
  topThree,
  pointerX,
  pointerY,
}: WorldCupHeroSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0.4, 5.6], fov: 42 }}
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
