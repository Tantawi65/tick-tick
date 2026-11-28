"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Environment,
  Float,
  Grid,
  Lightformer,
  RoundedBox,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

export interface OrbitTarget {
  x: number;
  y: number;
}

interface SceneProps {
  standings: WeeklyStandingRow[];
  selectedPlayerId: string | null;
  onSelectPlayer: (playerId: string) => void;
  reigningChampionTrophies: number;
  reducedMotion: boolean;
  pointerTargetRef: React.RefObject<OrbitTarget>;
  keyboardBias: OrbitTarget;
}

function getPlinthAccent(row: WeeklyStandingRow): string {
  if (row.zone === "champion") return "#B58105";
  if (row.zone === "relegation") return "#BE123C";
  if (row.zone === "podium") return "#15803D";
  return "#78716C";
}

function StudioChampionshipTrophy({
  trophyCount,
  reducedMotion,
}: {
  trophyCount: number;
  reducedMotion: boolean;
}) {
  const cupGroupRef = useRef<THREE.Group>(null);
  const crownHaloRef = useRef<THREE.Group>(null);

  // Linear F0 conductor colors per 3d-metal-material skill
  const goldF0 = useMemo(
    () => new THREE.Color().setRGB(1.0, 0.71, 0.29, THREE.LinearSRGBColorSpace),
    []
  );
  const bronzeF0 = useMemo(
    () => new THREE.Color().setRGB(0.89, 0.72, 0.36, THREE.LinearSRGBColorSpace),
    []
  );

  const chaliceGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.36, 0.0),
      new THREE.Vector2(0.34, 0.08),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.11, 0.26),
      new THREE.Vector2(0.08, 0.45),
      new THREE.Vector2(0.15, 0.58),
      new THREE.Vector2(0.39, 0.84),
      new THREE.Vector2(0.47, 1.13),
      new THREE.Vector2(0.49, 1.24),
      new THREE.Vector2(0.43, 1.24),
      new THREE.Vector2(0.4, 1.1),
      new THREE.Vector2(0.28, 0.83),
      new THREE.Vector2(0.0, 0.72),
    ];
    return new THREE.LatheGeometry(pts, 52);
  }, []);

  useEffect(() => {
    return () => {
      chaliceGeo.dispose();
    };
  }, [chaliceGeo]);

  useFrame((_, delta) => {
    if (reducedMotion || document.hidden) return;
    const dt = Math.min(delta, 1 / 30);
    if (cupGroupRef.current) {
      cupGroupRef.current.rotation.y += dt * 0.34;
    }
    if (crownHaloRef.current) {
      crownHaloRef.current.rotation.y -= dt * 0.46;
    }
  });

  const starCount = Math.max(1, Math.min(8, trophyCount));

  return (
    <group position={[0, -0.05, -0.25]}>
      {/* Warm Architectural Sandstone Pedestal */}
      <RoundedBox
        args={[1.15, 0.9, 1.15]}
        radius={0.05}
        smoothness={4}
        position={[0, -0.45, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial color="#FAF7F0" roughness={0.62} metalness={0.04} />
      </RoundedBox>

      {/* Brushed Brass Collar Plate */}
      <RoundedBox
        args={[1.2, 0.06, 1.2]}
        radius={0.015}
        smoothness={3}
        position={[0, 0.01, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={bronzeF0}
          metalness={1}
          roughness={0.22}
          envMapIntensity={1.15}
        />
      </RoundedBox>

      <Float
        speed={reducedMotion ? 0 : 1.75}
        rotationIntensity={reducedMotion ? 0 : 0.06}
        floatIntensity={reducedMotion ? 0 : 0.14}
      >
        <group position={[0, 0.16, 0]} scale={0.95}>
          <group ref={cupGroupRef}>
            {/* Dark stone base collar */}
            <mesh position={[0, -0.04, 0]} castShadow>
              <cylinderGeometry args={[0.38, 0.43, 0.12, 42]} />
              <meshStandardMaterial
                color="#262421"
                roughness={0.42}
                metalness={0.25}
              />
            </mesh>

            {/* Conductor Gold Chalice */}
            <mesh geometry={chaliceGeo} castShadow receiveShadow>
              <meshStandardMaterial
                color={goldF0}
                metalness={1}
                roughness={0.17}
                envMapIntensity={1.25}
              />
            </mesh>

            {/* Handles */}
            {[-1, 1].map((side) => (
              <mesh
                key={side}
                position={[side * 0.43, 0.96, 0]}
                rotation={[0, 0, side * -0.18]}
                castShadow
              >
                <torusGeometry args={[0.16, 0.025, 16, 36, Math.PI * 1.18]} />
                <meshStandardMaterial
                  color={goldF0}
                  metalness={1}
                  roughness={0.19}
                  envMapIntensity={1.2}
                />
              </mesh>
            ))}
          </group>

          {/* Orbiting Championship Stars (All-Time League Titles) */}
          <group ref={crownHaloRef} position={[0, 1.5, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.012, 12, 48]} />
              <meshStandardMaterial
                color={goldF0}
                metalness={1}
                roughness={0.16}
                envMapIntensity={1.25}
              />
            </mesh>
            {Array.from({ length: starCount }).map((_, idx) => {
              const angle = (idx / starCount) * Math.PI * 2;
              return (
                <mesh
                  key={idx}
                  position={[
                    Math.cos(angle) * 0.42,
                    Math.sin(angle * 2) * 0.035,
                    Math.sin(angle) * 0.42,
                  ]}
                  castShadow
                >
                  <octahedronGeometry args={[0.06, 0]} />
                  <meshStandardMaterial
                    color={goldF0}
                    metalness={1}
                    roughness={0.12}
                    envMapIntensity={1.35}
                  />
                </mesh>
              );
            })}
          </group>
        </group>
      </Float>
    </group>
  );
}

function PlayerArchitecturalPlinth({
  row,
  position,
  height,
  isSelected,
  onSelect,
  reducedMotion,
}: {
  row: WeeklyStandingRow;
  position: [number, number, number];
  height: number;
  isSelected: boolean;
  onSelect: () => void;
  reducedMotion: boolean;
}) {
  const totemRef = useRef<THREE.Group>(null);
  const gemRef = useRef<THREE.Mesh>(null);
  const accentHex = getPlinthAccent(row);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const targetLift = isSelected ? 0.24 : 0;
    if (totemRef.current) {
      if (reducedMotion) {
        totemRef.current.position.y = height + targetLift;
      } else {
        totemRef.current.position.y = THREE.MathUtils.damp(
          totemRef.current.position.y,
          height + targetLift,
          6,
          dt
        );
      }
    }
    if (gemRef.current && !reducedMotion && !document.hidden) {
      gemRef.current.rotation.y = state.clock.elapsedTime * 0.85;
    }
  });

  const starCount = Math.min(row.allTimeTrophies, 5);

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "auto";
      }}
    >
      {/* Stepped Ceramic / Limestone Plinth */}
      <RoundedBox
        args={[0.74, height, 0.74]}
        radius={0.04}
        smoothness={4}
        position={[0, height / 2 - 0.9, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={isSelected ? "#FFFFFF" : "#F5F1E8"}
          roughness={0.55}
          metalness={0.05}
        />
      </RoundedBox>

      {/* Architectural Accent Trim Cap */}
      <RoundedBox
        args={[0.78, 0.055, 0.78]}
        radius={0.015}
        smoothness={3}
        position={[0, height - 0.89, 0]}
        castShadow
      >
        <meshStandardMaterial
          color={accentHex}
          metalness={0.55}
          roughness={0.28}
        />
      </RoundedBox>

      {/* Active Selection Ring on Floor */}
      <mesh position={[0, -0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, isSelected ? 0.024 : 0.012, 12, 40]} />
        <meshStandardMaterial
          color={isSelected ? "#C84B24" : accentHex}
          roughness={0.35}
          metalness={0.4}
        />
      </mesh>

      {/* Lifted / Inspectable Geometric Player Totem */}
      <group ref={totemRef} position={[0, height, 0]}>
        <mesh ref={gemRef} position={[0, -0.52, 0]} castShadow>
          <icosahedronGeometry args={[isSelected ? 0.21 : 0.165, 0]} />
          <meshStandardMaterial
            color={row.color}
            metalness={0.42}
            roughness={0.28}
            flatShading
          />
        </mesh>

        {/* Crown Ring for Leader or Reigning Champion */}
        {(row.rank === 1 || row.isReigningChampion) && (
          <mesh position={[0, -0.26, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.18, 0.016, 10, 32]} />
            <meshStandardMaterial
              color="#B58105"
              metalness={0.95}
              roughness={0.18}
              envMapIntensity={1.2}
            />
          </mesh>
        )}
      </group>

      {/* Engraved Brass Championship Star Pip Gems on Plinth Front */}
      {starCount > 0 &&
        Array.from({ length: starCount }).map((_, idx) => {
          const xOff = (idx - (starCount - 1) / 2) * 0.13;
          return (
            <mesh key={idx} position={[xOff, height - 1.04, 0.38]}>
              <octahedronGeometry args={[0.036, 0]} />
              <meshStandardMaterial
                color="#B58105"
                metalness={0.95}
                roughness={0.18}
              />
            </mesh>
          );
        })}
    </group>
  );
}

function DaylightTrophyStudio({
  standings,
  selectedPlayerId,
  onSelectPlayer,
  reigningChampionTrophies,
  reducedMotion,
  pointerTargetRef,
  keyboardBias,
}: SceneProps) {
  const nearGroupRef = useRef<THREE.Group>(null);
  const farGroupRef = useRef<THREE.Group>(null);
  const smoothRef = useRef({ x: 0.28, y: -0.12 });

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);

    // Combine pointer target & keyboard scrub controls
    const goalX = THREE.MathUtils.clamp(
      (pointerTargetRef.current?.x ?? 0) + keyboardBias.x,
      -1,
      1
    );
    const goalY = THREE.MathUtils.clamp(
      (pointerTargetRef.current?.y ?? 0) + keyboardBias.y,
      -1,
      1
    );

    if (reducedMotion) {
      smoothRef.current.x =
        goalX === 0 && goalY === 0 ? 0.28 : goalX;
      smoothRef.current.y =
        goalX === 0 && goalY === 0 ? -0.12 : goalY;
    } else {
      // Exact frame-rate-independent damping from add-mouse-driven-orbit skill
      const alpha = 1 - Math.pow(1 - 0.055, dt * 60);
      smoothRef.current.x += (goalX - smoothRef.current.x) * alpha;
      smoothRef.current.y += (goalY - smoothRef.current.y) * alpha;
    }

    const sx = smoothRef.current.x;
    const sy = smoothRef.current.y;

    // Opposing split layers (camera shallow arc + 42% lookAt carry + near/far rotation split)
    state.camera.position.x = -sx * 0.95;
    state.camera.position.y = 2.15 + sy * 0.55;
    state.camera.lookAt(
      state.camera.position.x * 0.42,
      (state.camera.position.y - 2.15) * 0.42 + 0.12,
      0
    );

    if (nearGroupRef.current) {
      nearGroupRef.current.rotation.y = sx * 0.14;
      nearGroupRef.current.rotation.x = sy * 0.06;
    }
    if (farGroupRef.current) {
      farGroupRef.current.rotation.y = sx * 0.075;
    }
  });

  const n = standings.length;
  const maxPts = Math.max(1, ...standings.map((s) => s.weeklyPoints));
  const arcRadius = n <= 3 ? 2.15 : Math.min(3.15, 2.0 + n * 0.17);

  return (
    <>
      <color attach="background" args={["#EFECE3"]} />
      <fog attach="fog" args={["#EFECE3", 10.5, 22]} />

      <hemisphereLight args={["#fffdf8", "#cfc7b7", 0.9]} />
      <directionalLight
        position={[4.5, 6.5, 4.5]}
        intensity={2.4}
        color="#fffbf0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-normalBias={0.02}
      />
      <directionalLight
        position={[-4.5, 2.5, -3.5]}
        intensity={0.95}
        color="#e0ecf8"
      />

      {/* Contrasting dark studio room with bright window Lightformers so conductor gold gleams */}
      <Environment resolution={128} frames={1}>
        <color attach="background" args={["#111111"]} />
        <Lightformer
          form="rect"
          intensity={3.6}
          color="#fff6e0"
          scale={[3.2, 3.8, 1]}
          position={[-4.5, 4.0, 4.5]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.9}
          color="#dcebf7"
          scale={[3.0, 4.5, 1]}
          position={[5.2, 2.0, 2.0]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={1.6}
          color="#ffebc7"
          scale={[2.4, 4.0, 1]}
          position={[2.5, 2.5, -5.0]}
          target={[0, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={0.75}
          color="#f6f3ec"
          scale={[8, 8, 1]}
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
      </Environment>

      {/* Architectural Daylight Floor & Drafting Grid */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.9, 0]}
        receiveShadow
      >
        <planeGeometry args={[24, 24]} />
        <shadowMaterial opacity={0.14} />
      </mesh>
      <Grid
        position={[0, -0.905, 0]}
        args={[24, 24]}
        cellSize={0.75}
        cellThickness={0.6}
        cellColor="#d9d2c4"
        sectionSize={3.0}
        sectionThickness={1.1}
        sectionColor="#b8ad99"
        fadeDistance={14}
        fadeStrength={1.5}
      />

      {!reducedMotion && (
        <Sparkles
          count={45}
          scale={[7.5, 4.2, 6]}
          size={1.8}
          speed={0.25}
          opacity={0.45}
          color="#B58105"
        />
      )}

      {/* Near layer: Hero Championship Trophy */}
      <group ref={nearGroupRef}>
        <StudioChampionshipTrophy
          trophyCount={Math.max(
            reigningChampionTrophies,
            standings[0]?.allTimeTrophies ?? 1
          )}
          reducedMotion={reducedMotion}
        />
      </group>

      {/* Far layer: Stepped Contender Plinths spaced around the trophy without blocking center collar */}
      <group ref={farGroupRef}>
        {standings.map((row, idx) => {
          const span = Math.PI * 0.96;
          const t = n <= 1 ? 0.5 : idx / (n - 1);
          const angle = -span / 2 + t * span;
          const x = Math.sin(angle) * arcRadius;
          const z = Math.cos(angle) * arcRadius * 0.56 + 0.32;
          const ratio = maxPts > 0 ? row.weeklyPoints / maxPts : 0.35;
          const plinthHeight = 0.42 + ratio * 0.85;

          return (
            <PlayerArchitecturalPlinth
              key={row.playerId}
              row={row}
              position={[x, 0, z]}
              height={plinthHeight}
              isSelected={selectedPlayerId === row.playerId}
              onSelect={() => onSelectPlayer(row.playerId)}
              reducedMotion={reducedMotion}
            />
          );
        })}
      </group>
    </>
  );
}

export default function LeagueHeroScene(props: SceneProps) {
  return (
    <Canvas
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ position: [0, 2.15, 6.4], fov: 36 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      className="h-full w-full"
    >
      <DaylightTrophyStudio {...props} />
    </Canvas>
  );
}
