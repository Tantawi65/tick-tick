"use client";

import React, { useRef, useState, useEffect } from "react";
import dynamic from "next/dynamic";

const ModernHeroScene = dynamic(() => import("./ModernHeroScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-slate-50">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
    </div>
  ),
});

export function ModernHero3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      // Calculate normalized offset from center [-1, 1]
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      // Clamped to avoid extreme values when mouse is outside
      setPointer({
        x: Math.max(-1.5, Math.min(1.5, nx)),
        y: Math.max(-1.5, Math.min(1.5, ny)),
      });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative h-[340px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 sm:h-[400px] lg:h-[440px]"
    >
      <ModernHeroScene pointerX={pointer.x} pointerY={pointer.y} />

      {/* Subtle, clean bottom caption bar */}
      <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-center justify-between border-t border-slate-200/80 bg-white/80 px-4 py-2 text-xs text-slate-500 backdrop-blur-xs">
        <span className="font-semibold text-slate-700">Championship Trophy</span>
        <span className="text-[11px] text-slate-400">Interactive 3D • Move cursor to orbit</span>
      </div>
    </div>
  );
}
