"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { LiveLeaguePayload } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface ProductTablet3DSceneProps {
  payload: LiveLeaguePayload;
  pointerX: number;
  pointerY: number;
}

function generateDashboardTexture(payload: LiveLeaguePayload): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1200;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(canvas);

  const W = canvas.width;
  const H = canvas.height;

  // Background: Deep sleek obsidian glass with subtle top-to-bottom radial gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, "#0b0f19");
  bgGrad.addColorStop(0.5, "#080c14");
  bgGrad.addColorStop(1, "#03060c");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle interior grid
  ctx.strokeStyle = "rgba(255, 255, 255, 0.025)";
  ctx.lineWidth = 1;
  const gridSize = 64;
  for (let x = 0; x < W; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y < H; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Window Top Bar
  const topBarH = 80;
  ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
  ctx.fillRect(0, 0, W, topBarH);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.beginPath();
  ctx.moveTo(0, topBarH);
  ctx.lineTo(W, topBarH);
  ctx.stroke();

  // Window controls (macOS style clean dots)
  const dotY = 40;
  const dots = ["#ef4444", "#f59e0b", "#10b981"];
  dots.forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(50 + i * 26, dotY, 7, 0, Math.PI * 2);
    ctx.fill();
  });

  // Center title
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(
    `STUDY LEAGUE — WEEK ${payload.currentSeason.weekNumber} SPRINT`,
    W / 2,
    48
  );

  // Right status indicator
  ctx.textAlign = "right";
  ctx.fillStyle = "#10b981";
  ctx.beginPath();
  ctx.arc(W - 240, dotY, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255, 255, 255, 0.75)";
  ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("LIVE • TICKTICK SYNC", W - 40, 47);

  // Content Area Layout
  const margin = 50;
  const contentY = topBarH + 40;

  // Compute Total Squad Hours
  const totalSeconds = payload.standings.reduce(
    (acc, row) => acc + row.weeklyFocusSeconds,
    0
  );
  const totalHours = Math.round(totalSeconds / 3600);

  // ==========================================
  // TOP ROW: Two Metric / Chart Cards
  // ==========================================
  const colWidth = (W - margin * 3) / 2;
  const topCardH = 460;

  // Helper: Rounded Rect
  function drawRoundedRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    fill: string,
    stroke?: string
  ) {
    if (!ctx) return;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // CARD 1: Squad Weekly Focus Metric
  drawRoundedRect(
    margin,
    contentY,
    colWidth,
    topCardH,
    20,
    "rgba(15, 23, 42, 0.6)",
    "rgba(255, 255, 255, 0.09)"
  );

  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
  ctx.font = "600 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("SQUAD WEEKLY FOCUS", margin + 35, contentY + 50);

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 72px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(`${totalHours}h`, margin + 35, contentY + 135);

  ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
  ctx.font = "400 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText(
    `${payload.players.filter((p) => p.active).length} active members tracking focus momentum`,
    margin + 35,
    contentY + 175
  );

  // Sparkline Chart inside Card 1
  const sparkX = margin + 35;
  const sparkY = contentY + 220;
  const sparkW = colWidth - 70;
  const sparkH = 190;

  // Background subtle guide line
  ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
  ctx.beginPath();
  ctx.moveTo(sparkX, sparkY + sparkH);
  ctx.lineTo(sparkX + sparkW, sparkY + sparkH);
  ctx.stroke();

  // Synthetic smooth weekly accumulation curve
  const points = [
    { x: sparkX, y: sparkY + sparkH * 0.95 },
    { x: sparkX + sparkW * 0.18, y: sparkY + sparkH * 0.8 },
    { x: sparkX + sparkW * 0.36, y: sparkY + sparkH * 0.65 },
    { x: sparkX + sparkW * 0.54, y: sparkY + sparkH * 0.52 },
    { x: sparkX + sparkW * 0.72, y: sparkY + sparkH * 0.32 },
    { x: sparkX + sparkW * 0.88, y: sparkY + sparkH * 0.18 },
    { x: sparkX + sparkW, y: sparkY + sparkH * 0.08 },
  ];

  // Fill gradient
  const sparkGrad = ctx.createLinearGradient(0, sparkY, 0, sparkY + sparkH);
  sparkGrad.addColorStop(0, "rgba(37, 99, 235, 0.35)");
  sparkGrad.addColorStop(1, "rgba(37, 99, 235, 0.0)");

  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const cx = (points[i - 1].x + points[i].x) / 2;
    const cy = (points[i - 1].y + points[i].y) / 2;
    ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, cx, cy);
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
  ctx.lineTo(sparkX + sparkW, sparkY + sparkH);
  ctx.lineTo(sparkX, sparkY + sparkH);
  ctx.closePath();
  ctx.fillStyle = sparkGrad;
  ctx.fill();

  // Line stroke
  ctx.strokeStyle = "#3b82f6";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const cx = (points[i - 1].x + points[i].x) / 2;
    const cy = (points[i - 1].y + points[i].y) / 2;
    ctx.quadraticCurveTo(points[i - 1].x, points[i - 1].y, cx, cy);
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y);
  ctx.stroke();

  // Glowing tip dot
  const lastPt = points[points.length - 1];
  ctx.fillStyle = "#60a5fa";
  ctx.beginPath();
  ctx.arc(lastPt.x, lastPt.y, 7, 0, Math.PI * 2);
  ctx.fill();

  // CARD 2: 7-Day Matchday Distribution
  const card2X = margin + colWidth + margin;
  drawRoundedRect(
    card2X,
    contentY,
    colWidth,
    topCardH,
    20,
    "rgba(15, 23, 42, 0.6)",
    "rgba(255, 255, 255, 0.09)"
  );

  ctx.fillStyle = "rgba(148, 163, 184, 0.9)";
  ctx.font = "600 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("7-DAY MATCHDAY CADENCE", card2X + 35, contentY + 50);

  ctx.fillStyle = "#ffffff";
  ctx.font = "600 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
  ctx.fillText("Weekly Rhythm", card2X + 35, contentY + 105);

  // 7 Bars
  const matchdays = payload.seasonMatchdays;
  const barChartW = colWidth - 70;
  const barW = 38;
  const barGap = (barChartW - barW * 7) / 6;
  const barBaseY = contentY + 390;
  const maxBarH = 210;

  const sampleHours = [24, 31, 28, 35, 44, 26, 12];
  const maxSample = 44;

  for (let i = 0; i < 7; i++) {
    const md = matchdays[i];
    const hrs = sampleHours[i];
    const bHeight = Math.max(30, (hrs / maxSample) * maxBarH);
    const bx = card2X + 35 + i * (barW + barGap);
    const by = barBaseY - bHeight;
    const isPeak = i === 4; // Friday peak
    const isToday = md?.isToday ?? i === 3;

    // Bar fill
    let barGrad = ctx.createLinearGradient(0, by, 0, barBaseY);
    if (isPeak) {
      barGrad.addColorStop(0, "#60a5fa");
      barGrad.addColorStop(1, "#2563eb");
    } else if (isToday) {
      barGrad.addColorStop(0, "#38bdf8");
      barGrad.addColorStop(1, "#0284c7");
    } else {
      barGrad.addColorStop(0, "rgba(148, 163, 184, 0.35)");
      barGrad.addColorStop(1, "rgba(51, 65, 85, 0.2)");
    }

    drawRoundedRect(
      bx,
      by,
      barW,
      bHeight,
      8,
      barGrad as unknown as string,
      isPeak ? "rgba(96, 165, 250, 0.6)" : undefined
    );

    // Value label
    ctx.textAlign = "center";
    ctx.fillStyle = isPeak ? "#60a5fa" : "rgba(255, 255, 255, 0.6)";
    ctx.font = "600 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`${hrs}h`, bx + barW / 2, by - 12);

    // Day letter
    const days = ["M", "T", "W", "T", "F", "S", "S"];
    ctx.fillStyle = isToday ? "#38bdf8" : "rgba(148, 163, 184, 0.65)";
    ctx.font = isToday ? "700 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" : "500 18px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(days[i], bx + barW / 2, barBaseY + 30);
  }

  // ==========================================
  // BOTTOM ROW: 3 Leaderboard Player Cards
  // ==========================================
  const bottomY = contentY + topCardH + 35;
  const bottomCardW = (W - margin * 4) / 3;
  const bottomCardH = 480;

  const top3 = payload.standings.slice(0, 3);
  const ranksMeta = [
    {
      label: "#1 LEADER",
      badgeBg: "rgba(245, 158, 11, 0.2)",
      badgeColor: "#fbbf24",
      borderColor: "rgba(245, 158, 11, 0.35)",
      accentGrad: "#e5b84c",
    },
    {
      label: "#2 CHASING",
      badgeBg: "rgba(59, 130, 246, 0.2)",
      badgeColor: "#60a5fa",
      borderColor: "rgba(59, 130, 246, 0.3)",
      accentGrad: "#2563eb",
    },
    {
      label: "#3 PODIUM",
      badgeBg: "rgba(16, 185, 129, 0.2)",
      badgeColor: "#34d399",
      borderColor: "rgba(16, 185, 129, 0.3)",
      accentGrad: "#059669",
    },
  ];

  top3.forEach((player, idx) => {
    const meta = ranksMeta[idx];
    const bx = margin + idx * (bottomCardW + margin);

    drawRoundedRect(
      bx,
      bottomY,
      bottomCardW,
      bottomCardH,
      20,
      "rgba(15, 23, 42, 0.65)",
      meta.borderColor
    );

    // Rank pill badge
    const badgeW = 125;
    const badgeH = 34;
    drawRoundedRect(
      bx + 30,
      bottomY + 35,
      badgeW,
      badgeH,
      8,
      meta.badgeBg,
      meta.borderColor
    );
    ctx.textAlign = "center";
    ctx.fillStyle = meta.badgeColor;
    ctx.font = "700 16px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(meta.label, bx + 30 + badgeW / 2, bottomY + 58);

    // Player Initials Avatar
    const avatarR = 36;
    const avatarX = bx + 30 + avatarR;
    const avatarY = bottomY + 130;
    ctx.fillStyle = player.color || meta.accentGrad;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 24px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(
      player.initials || player.name.slice(0, 2).toUpperCase(),
      avatarX,
      avatarY + 8
    );

    // Player Name
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 32px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(player.name, bx + 30, bottomY + 225);

    // Focus Time
    ctx.fillStyle = "rgba(148, 163, 184, 0.75)";
    ctx.font = "500 20px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("Focus Accumulated", bx + 30, bottomY + 270);

    ctx.fillStyle = "#ffffff";
    ctx.font = "700 46px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(formatHoursMinutes(player.weeklyFocusSeconds), bx + 30, bottomY + 325);

    // Points & Stats
    ctx.fillStyle = meta.badgeColor;
    ctx.font = "600 22px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText(`${player.weeklyPoints} League Points`, bx + 30, bottomY + 375);

    // Mini progress line
    const progW = bottomCardW - 60;
    const progY = bottomY + 415;
    drawRoundedRect(bx + 30, progY, progW, 8, 4, "rgba(255, 255, 255, 0.08)");
    const pct = Math.min(1, player.weeklyFocusSeconds / (50 * 3600));
    drawRoundedRect(
      bx + 30,
      progY,
      Math.max(16, progW * pct),
      8,
      4,
      meta.accentGrad
    );
  });

  // Specular sheen across glass front
  const sheenGrad = ctx.createLinearGradient(0, 0, W, H);
  sheenGrad.addColorStop(0, "rgba(255, 255, 255, 0.08)");
  sheenGrad.addColorStop(0.35, "rgba(255, 255, 255, 0.02)");
  sheenGrad.addColorStop(0.65, "rgba(255, 255, 255, 0.0)");
  ctx.fillStyle = sheenGrad;
  ctx.fillRect(0, 0, W, H);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  return texture;
}

function ProductTablet({
  payload,
  pointerX,
  pointerY,
}: {
  payload: LiveLeaguePayload;
  pointerX: number;
  pointerY: number;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const smoothPointer = useRef({ x: 0, y: 0 });

  const texture = useMemo(
    () => generateDashboardTexture(payload),
    [payload]
  );

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  // Frame loop: ONLY this 3D tablet tilts with restrained, smooth inertia
  useFrame((state, delta) => {
    const dt = Math.min(delta, 1 / 30);
    const alpha = 1 - Math.pow(1 - 0.08, dt * 60);

    smoothPointer.current.x += (pointerX - smoothPointer.current.x) * alpha;
    smoothPointer.current.y += (pointerY - smoothPointer.current.y) * alpha;

    if (groupRef.current) {
      // Restrained tilt: max ±0.14 rad (~8 deg) horizontally, ±0.10 rad (~6 deg) vertically
      const targetRotY = smoothPointer.current.x * 0.14;
      const targetRotX = -smoothPointer.current.y * 0.10;

      // Subtle, calm breathing float
      const time = state.clock.getElapsedTime();
      const hoverY = Math.sin(time * 0.75) * 0.035;

      groupRef.current.rotation.y = THREE.MathUtils.damp(
        groupRef.current.rotation.y,
        targetRotY,
        5,
        delta
      );
      groupRef.current.rotation.x = THREE.MathUtils.damp(
        groupRef.current.rotation.x,
        targetRotX,
        5,
        delta
      );
      groupRef.current.position.y = hoverY;
    }
  });

  // Physical Tablet Dimensions: 4.1 × 2.45 × 0.12 (16:9.6 proportion)
  const chassisW = 4.1;
  const chassisH = 2.45;
  const chassisD = 0.12;

  const screenW = 3.96;
  const screenH = 2.32;

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      {/* 1. Anodized Aluminum / Titanium Chassis with Rounded Chamfers */}
      <RoundedBox
        args={[chassisW, chassisH, chassisD]}
        radius={0.14}
        smoothness={8}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#cbd5e1"
          metalness={0.88}
          roughness={0.22}
          envMapIntensity={1.8}
        />
      </RoundedBox>

      {/* 2. Dark Micro-Bezel Border */}
      <RoundedBox
        args={[chassisW - 0.06, chassisH - 0.06, chassisD + 0.005]}
        radius={0.11}
        smoothness={6}
      >
        <meshStandardMaterial color="#0b1120" roughness={0.4} />
      </RoundedBox>

      {/* 3. Screen Face with High-DPI Study League UI Texture */}
      <mesh position={[0, 0, chassisD / 2 + 0.004]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.15}
          metalness={0.08}
          toneMapped={false}
        />
      </mesh>

      {/* 4. Translucent Protective Glass Layer (Catches Specular Light Glints) */}
      <mesh position={[0, 0, chassisD / 2 + 0.007]}>
        <planeGeometry args={[screenW, screenH]} />
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={0.85}
          roughness={0.06}
          ior={1.48}
          transparent
          opacity={0.3}
          reflectivity={0.9}
        />
      </mesh>
    </group>
  );
}

export default function ProductTablet3DScene({
  payload,
  pointerX,
  pointerY,
}: ProductTablet3DSceneProps) {
  return (
    <div className="relative h-full w-full select-none">
      <Canvas
        camera={{ position: [0, 0, 4.3], fov: 38 }}
        shadows
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: "high-performance",
        }}
      >
        {/* Balanced Studio Lighting for Crisp Metal Bevels & Glass Specular Highlights */}
        <ambientLight intensity={1.2} />
        {/* Key Light from top-left */}
        <directionalLight
          position={[4, 6, 5]}
          intensity={2.4}
          color="#ffffff"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        {/* Soft fill light from bottom-left */}
        <directionalLight
          position={[-4, -2, 3]}
          intensity={0.8}
          color="#93c5fd"
        />
        {/* Subtle rim light from back-right */}
        <directionalLight
          position={[3, 2, -3]}
          intensity={1.0}
          color="#cbd5e1"
        />

        {/* Floating 3D Product Tablet */}
        <ProductTablet
          payload={payload}
          pointerX={pointerX}
          pointerY={pointerY}
        />

        {/* Soft, Realistic Ambient Contact Shadow on the Floor */}
        <ContactShadows
          position={[0, -1.45, 0]}
          opacity={0.4}
          scale={7}
          blur={2.4}
          far={3.5}
          color="#0f172a"
        />
      </Canvas>
    </div>
  );
}
