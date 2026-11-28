"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import * as THREE from "three";

interface ModernHeroSceneProps {
  pointerX: number;
  pointerY: number;
}

function ModernSculpture({ pointerX, pointerY }: { pointerX: number; pointerY: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const knotRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 1 / 30);
    if (knotRef.current) {
      knotRef.current.rotation.y += dt * 0.45;
      knotRef.current.rotation.x += dt * 0.15;
    }
    if (ringRef.current) {
      ringRef.current.rotation.y -= dt * 0.25;
      ringRef.current.rotation.z += dt * 0.1;
    }
    if (groupRef.current) {
      // Smoothly interpolate group rotation toward mouse pointer
      const targetRotX = pointerY * 0.35;
      const targetRotY = pointerX * 0.55;
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        0.06
      );
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        0.06
      );
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.18, 0]}>
      {/* Sleek Minimalist Pedestal Base */}
      <mesh position={[0, -1.25, 0]} receiveShadow>
        <cylinderGeometry args={[1.0, 1.15, 0.2, 48]} />
        <meshStandardMaterial
          color="#1e293b"
          roughness={0.4}
          metalness={0.6}
        />
      </mesh>

      <mesh position={[0, -1.12, 0]} receiveShadow>
        <cylinderGeometry args={[0.9, 0.98, 0.06, 48]} />
        <meshStandardMaterial
          color="#334155"
          roughness={0.2}
          metalness={0.8}
        />
      </mesh>

      {/* Floating Centerpiece: Sleek Satin-Gold Sculptural Knot */}
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
        <mesh ref={knotRef} castShadow receiveShadow position={[0, 0.05, 0]}>
          <torusKnotGeometry args={[0.7, 0.22, 128, 32, 2, 3]} />
          <meshStandardMaterial
            color="#e2b34a"
            roughness={0.25}
            metalness={0.85}
            envMapIntensity={1.2}
          />
        </mesh>

        {/* Delicate Outer Orbital Ring */}
        <mesh ref={ringRef} castShadow position={[0, 0.05, 0]}>
          <torusGeometry args={[1.25, 0.035, 24, 64]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.2}
            metalness={0.9}
          />
        </mesh>
      </Float>

      {/* Soft Contact Shadow Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -1.48, 0]}
        receiveShadow
      >
        <planeGeometry args={[10, 10]} />
        <shadowMaterial opacity={0.12} />
      </mesh>
    </group>
  );
}

export default function ModernHeroScene({
  pointerX,
  pointerY,
}: ModernHeroSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0.3, 4.8], fov: 38 }}
        shadows
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.9} />
        <directionalLight
          position={[4, 6, 4]}
          intensity={1.8}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={0.5}
          shadow-camera-far={15}
          shadow-bias={-0.0005}
        />
        <directionalLight position={[-4, 3, -2]} intensity={0.6} color="#93c5fd" />
        <pointLight position={[0, -1, 2]} intensity={0.4} color="#fef08a" />

        <ModernSculpture pointerX={pointerX} pointerY={pointerY} />
      </Canvas>
    </div>
  );
}
