"use client";
import React, { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { WeeklyStandingRow } from "@/lib/types";

interface RaceSceneProps {
  topThree: WeeklyStandingRow[];
  scrollProgress: number;
  pointerX: number;
  pointerY: number;
}

function Trophy() {
  const ref = useRef<THREE.Group>(null);

  const goldMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color().setRGB(
          1.0,
          0.76,
          0.26,
          THREE.LinearSRGBColorSpace
        ),
        metalness: 1.0,
        roughness: 0.11,
        envMapIntensity: 3.0,
      }),
    []
  );

  const baseMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1e293b",
        metalness: 0.9,
        roughness: 0.2,
      }),
    []
  );

  const cupGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.42, 0),
      new THREE.Vector2(0.44, 0.08),
      new THREE.Vector2(0.22, 0.2),
      new THREE.Vector2(0.13, 0.42),
      new THREE.Vector2(0.11, 0.68),
      new THREE.Vector2(0.22, 0.9),
      new THREE.Vector2(0.52, 1.24),
      new THREE.Vector2(0.68, 1.62),
      new THREE.Vector2(0.72, 2.0),
      new THREE.Vector2(0.63, 2.0),
      new THREE.Vector2(0.58, 1.65),
      new THREE.Vector2(0.44, 1.26),
      new THREE.Vector2(0.16, 0.95),
      new THREE.Vector2(0.09, 0.72),
      new THREE.Vector2(0.09, 0.42),
      new THREE.Vector2(0, 0.42),
    ];
    return new THREE.LatheGeometry(pts, 60);
  }, []);

  const handleGeo = useMemo(() => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.68, 1.62, 0),
      new THREE.Vector3(1.08, 1.75, 0),
      new THREE.Vector3(0.68, 0.9, 0)
    );
    return new THREE.TubeGeometry(curve, 24, 0.055, 12, false);
  }, []);

  useFrame((state) => {
    if (ref.current)
      ref.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.4) * 0.1;
  });

  return (
    <group ref={ref} position={[0, -0.85, -3.5]} scale={[0.72, 0.72, 0.72]}>
      <mesh geometry={cupGeo} material={goldMat} />
      <mesh geometry={handleGeo} material={goldMat} />
      <mesh
        geometry={handleGeo}
        material={goldMat}
        rotation={[0, Math.PI, 0]}
      />
      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[0.52, 0.6, 0.12, 48]} />
        <primitive object={baseMat} attach="material" />
      </mesh>
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.36, 0.42, 0.22, 48]} />
        <primitive object={goldMat} attach="material" />
      </mesh>
      <mesh position={[0, 0.21, 0]}>
        <cylinderGeometry args={[0.07, 0.1, 0.42, 20]} />
        <primitive object={goldMat} attach="material" />
      </mesh>
      {/* Trophy glow */}
      <pointLight
        position={[0, 1.2, 0.5]}
        color="#ffd970"
        intensity={2.5}
        distance={4}
        decay={2}
      />
    </group>
  );
}

function SpeedPod({
  color,
  startZ,
  targetZ,
  laneX,
  scrollProgress,
  rank,
}: {
  color: string;
  startZ: number;
  targetZ: number;
  laneX: number;
  scrollProgress: number;
  rank: number;
}) {
  const podRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const smoothZ = useRef(startZ);

  const arrowGeo = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.72);
    shape.lineTo(0.28, -0.34);
    shape.lineTo(0, -0.1);
    shape.lineTo(-0.28, -0.34);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  const trailMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.6,
        metalness: 0.75,
        roughness: 0.2,
        transparent: true,
        opacity: 0,
      }),
    [color]
  );

  useFrame((state, delta) => {
    const tZ = THREE.MathUtils.lerp(startZ, targetZ, scrollProgress);
    smoothZ.current += (tZ - smoothZ.current) * (1 - Math.pow(0.88, delta * 60));
    const vis = Math.min(1, scrollProgress * 3.0);

    if (podRef.current) {
      podRef.current.position.z = smoothZ.current;
      podRef.current.position.y =
        Math.sin(state.clock.elapsedTime * 1.4 + rank) * 0.035 - 0.5;
      podRef.current.visible = scrollProgress > 0.01;
    }
    if (trailRef.current) {
      const len = Math.max(0.4, 0.75 + scrollProgress * 0.5);
      trailRef.current.scale.set(1, len, 1);
      trailMat.opacity = vis * 0.92;
    }
    if (lightRef.current) {
      lightRef.current.intensity = vis * 2.8;
    }
  });

  return (
    <group ref={podRef} position={[laneX, -0.5, startZ]} scale={1.15} visible={false}>
      <mesh
        ref={trailRef}
        geometry={arrowGeo}
        material={trailMat}
        position={[0, 0, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      />
      <pointLight ref={lightRef} color={color} intensity={0} distance={2.5} decay={2} />
    </group>
  );
}

function GlowTrack() {
  const mat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2563eb",
        emissive: "#1d4ed8",
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0.18,
        roughness: 1,
      }),
    []
  );
  return (
    <group position={[0, -0.62, 0]}>
      {[-0.95, 0, 0.95].map((x, i) => (
        <mesh key={i} position={[x, 0, -1]} material={mat}>
          <boxGeometry args={[0.008, 0.002, 10]} />
        </mesh>
      ))}
    </group>
  );
}

function SceneInner({
  topThree,
  scrollProgress,
  pointerX,
  pointerY,
}: {
  topThree: WeeklyStandingRow[];
  scrollProgress: number;
  pointerX: number;
  pointerY: number;
}) {
  const smoothPointer = useRef({ x: 0, y: 0 });
  const maxSec = topThree[0]?.weeklyFocusSeconds ?? 1;
  const ratios = topThree.map((p) =>
    Math.max(0.18, p.weeklyFocusSeconds / maxSec)
  );
  const lanes = [
    { x: -0.95, color: "#e5b84c" },
    { x: 0, color: "#2563eb" },
    { x: 0.95, color: "#10b981" },
  ];

  useFrame((state, delta) => {
    const alpha = 1 - Math.pow(0.9, delta * 60);
    smoothPointer.current.x +=
      (pointerX - smoothPointer.current.x) * alpha;
    smoothPointer.current.y +=
      (pointerY - smoothPointer.current.y) * alpha;
    state.camera.position.x = THREE.MathUtils.damp(
      state.camera.position.x,
      smoothPointer.current.x * 0.55,
      4,
      delta
    );
    state.camera.position.y = THREE.MathUtils.damp(
      state.camera.position.y,
      0.5 + smoothPointer.current.y * 0.18,
      4,
      delta
    );
    state.camera.lookAt(0, -0.4, -1.5);
  });

  const arrowSlots =
    topThree.length > 0
      ? topThree.slice(0, 3).map((player, idx) => ({
          key: player.playerId,
          color: player.color || (lanes[idx] ?? lanes[0]).color,
          ratio: ratios[idx] ?? 0.5,
        }))
      : lanes.map((lane, idx) => ({
          key: `slot-${idx + 1}`,
          color: lane.color,
          ratio: idx === 0 ? 1.0 : idx === 1 ? 0.78 : 0.58,
        }));

  return (
    <>
      <ambientLight intensity={0.35} />
      <directionalLight
        position={[3, 8, 4]}
        intensity={4.0}
        color="#fff8e7"
        castShadow
      />
      <directionalLight position={[-5, 3, 2]} intensity={1.5} color="#93c5fd" />
      <directionalLight
        position={[0, 2, -6]}
        intensity={2.0}
        color="#f1f5f9"
      />
      <directionalLight
        position={[0, 1, 5]}
        intensity={1.8}
        color="#fffbeb"
      />
      <Trophy />
      <GlowTrack />
      {arrowSlots.map((slot, idx) => {
        const lane = lanes[idx] ?? lanes[0];
        return (
          <SpeedPod
            key={slot.key}
            color={slot.color}
            startZ={2.8 + idx * 0.35}
            targetZ={-1.7 + (1 - slot.ratio) * 2.2}
            laneX={lane.x}
            scrollProgress={scrollProgress}
            rank={idx + 1}
          />
        );
      })}
    </>
  );
}

export default function RaceToTrophyHero({
  topThree,
  scrollProgress,
  pointerX,
  pointerY,
}: RaceSceneProps) {
  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        camera={{ position: [0, 0.5, 5.8], fov: 40 }}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        <SceneInner
          topThree={topThree}
          scrollProgress={scrollProgress}
          pointerX={pointerX}
          pointerY={pointerY}
        />
      </Canvas>
    </div>
  );
}
