"use client";

import React, { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface MomentumRingSceneProps {
  scrollProgress: number; // 0 → 1
  pointerX: number;
  pointerY: number;
}

/** Three nested torus rings at different axes — a gyroscopic momentum glyph */
function MomentumGlyph({
  scrollProgress,
  pointerX,
  pointerY,
}: {
  scrollProgress: number;
  pointerX: number;
  pointerY: number;
}) {
  const outerRef = useRef<THREE.Mesh>(null);
  const midRef = useRef<THREE.Mesh>(null);
  const innerRef = useRef<THREE.Mesh>(null);
  const groupRef = useRef<THREE.Group>(null);

  const smoothScroll = useRef(0);
  const smoothPointer = useRef({ x: 0, y: 0 });

  // Shared conductor gold material
  const goldMat = useRef(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(1.0, 0.76, 0.27, THREE.LinearSRGBColorSpace),
      metalness: 1.0,
      roughness: 0.12,
      envMapIntensity: 2.5,
    })
  );

  const silverMat = useRef(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color().setRGB(0.78, 0.84, 0.92, THREE.LinearSRGBColorSpace),
      metalness: 0.95,
      roughness: 0.18,
      envMapIntensity: 2.2,
    })
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);

    // Smooth scroll progress
    smoothScroll.current += (scrollProgress - smoothScroll.current) * (1 - Math.pow(0.92, dt * 60));

    // Smooth pointer (only used for the glyph tilt)
    const pAlpha = 1 - Math.pow(0.88, dt * 60);
    smoothPointer.current.x += (pointerX - smoothPointer.current.x) * pAlpha;
    smoothPointer.current.y += (pointerY - smoothPointer.current.y) * pAlpha;

    const sp = smoothScroll.current;
    const time = state.clock.getElapsedTime();

    if (groupRef.current) {
      // Scroll: scale from 0.72 → 1.0, rise slightly
      const targetScale = 0.72 + sp * 0.28;
      groupRef.current.scale.setScalar(
        THREE.MathUtils.damp(groupRef.current.scale.x, targetScale, 5, delta)
      );

      // Scroll: rotate from edge-on (tilt 1.1 rad) → face-on (0.0 rad)
      const targetTiltX = 1.1 - sp * 1.1;
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        targetTiltX + smoothPointer.current.y * -0.08,
        5,
        delta
      );
      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        smoothPointer.current.x * 0.10,
        5,
        delta
      );

      // Slow continuous Z spin
      groupRef.current.rotation.z += delta * 0.08;
    }

    // Each ring spins independently on its own axis
    if (outerRef.current) {
      outerRef.current.rotation.y += delta * 0.22;
    }
    if (midRef.current) {
      midRef.current.rotation.x += delta * -0.30;
    }
    if (innerRef.current) {
      innerRef.current.rotation.z += delta * 0.44;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* Outer ring: large, gold, horizontal */}
      <mesh ref={outerRef} rotation={[Math.PI / 2, 0, 0]} material={goldMat.current}>
        <torusGeometry args={[1.72, 0.095, 32, 128]} />
      </mesh>

      {/* Mid ring: slightly smaller, tilted 60°, silver */}
      <mesh ref={midRef} rotation={[Math.PI / 3, 0.4, 0]} material={silverMat.current}>
        <torusGeometry args={[1.38, 0.075, 28, 100]} />
      </mesh>

      {/* Inner ring: compact, face-on, gold */}
      <mesh ref={innerRef} rotation={[0.2, Math.PI / 5, 0]} material={goldMat.current}>
        <torusGeometry args={[0.98, 0.065, 24, 80]} />
      </mesh>

      {/* Central sphere: polished obsidian core */}
      <mesh>
        <sphereGeometry args={[0.26, 48, 48]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.95}
          roughness={0.08}
          envMapIntensity={3.0}
        />
      </mesh>

      {/* Thin equatorial accent ring (very slim) */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.72, 0.018, 16, 128]} />
        <meshStandardMaterial
          color="#e2e8f0"
          metalness={0.6}
          roughness={0.3}
          transparent
          opacity={0.55}
        />
      </mesh>
    </group>
  );
}

export default function MomentumRingScene({
  scrollProgress,
  pointerX,
  pointerY,
}: MomentumRingSceneProps) {
  return (
    <div className="absolute inset-0 w-full h-full">
      <Canvas
        camera={{ position: [0, 0, 4.2], fov: 44 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        {/* Pure, balanced studio lighting for maximum specular clarity on gold */}
        <ambientLight intensity={0.6} />

        {/* Top-right warm key (champagne specular) */}
        <directionalLight
          position={[5, 8, 5]}
          intensity={3.2}
          color="#fff8e7"
        />
        {/* Left cool fill */}
        <directionalLight
          position={[-6, 2, 3]}
          intensity={1.4}
          color="#bfdbfe"
        />
        {/* Back rim: separates the ring from background */}
        <directionalLight
          position={[1, -4, -6]}
          intensity={1.8}
          color="#f8fafc"
        />
        {/* Under fill for base ring  */}
        <pointLight position={[0, -3, 2]} intensity={1.0} color="#fef3c7" distance={8} />

        <MomentumGlyph
          scrollProgress={scrollProgress}
          pointerX={pointerX}
          pointerY={pointerY}
        />
      </Canvas>
    </div>
  );
}
