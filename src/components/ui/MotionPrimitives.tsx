"use client";

import React, { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

/**
 * Light-mode magnetic reticle + warm radial pointer spotlight across paper surfaces.
 */
export function AmbientCursorSpotlight() {
  const spotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const rawX = useMotionValue(-1000);
  const rawY = useMotionValue(-1000);
  const rawScale = useMotionValue(1);

  const springX = useSpring(rawX, { stiffness: 440, damping: 32, mass: 0.35 });
  const springY = useSpring(rawY, { stiffness: 440, damping: 32, mass: 0.35 });
  const springScale = useSpring(rawScale, { stiffness: 280, damping: 24 });

  useEffect(() => {
    if (reduced) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(pointer: coarse)").matches
    ) {
      return;
    }

    let rafId = 0;
    let lx = -1000;
    let ly = -1000;

    const commit = () => {
      rafId = 0;
      if (spotRef.current) {
        spotRef.current.style.setProperty("--cx", `${lx}px`);
        spotRef.current.style.setProperty("--cy", `${ly}px`);
        spotRef.current.style.opacity = "1";
      }
      if (ringRef.current) ringRef.current.style.opacity = "1";
    };

    const onMove = (e: PointerEvent) => {
      lx = e.clientX;
      ly = e.clientY;
      rawX.set(e.clientX - 16);
      rawY.set(e.clientY - 16);

      const interactive = (e.target as HTMLElement | null)?.closest(
        "button, a, [role='button'], [data-paper-interactive]"
      );
      rawScale.set(interactive ? 1.5 : 1);

      if (!rafId) rafId = requestAnimationFrame(commit);
    };

    const onLeave = () => {
      if (spotRef.current) spotRef.current.style.opacity = "0";
      if (ringRef.current) ringRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reduced, rawX, rawY, rawScale]);

  if (reduced) return null;

  return (
    <>
      <div
        ref={spotRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20 opacity-0 transition-opacity duration-300"
        style={{
          background:
            "radial-gradient(480px circle at var(--cx, -1000px) var(--cy, -1000px), rgba(200, 75, 36, 0.05), rgba(181, 129, 5, 0.03) 45%, transparent 70%)",
        }}
      />
      <motion.div
        ref={ringRef}
        aria-hidden="true"
        style={{ x: springX, y: springY, scale: springScale }}
        className="pointer-events-none fixed top-0 left-0 z-50 hidden h-8 w-8 items-center justify-center rounded-full border border-[#c84b24]/45 bg-[#c84b24]/5 opacity-0 lg:flex"
      >
        <span className="h-1 w-1 rounded-full bg-[#c84b24]" />
      </motion.div>
    </>
  );
}

interface PaperTiltCardProps {
  children: React.ReactNode;
  className?: string;
  spotColor?: string;
  spotFill?: string;
  maxTilt?: number;
  disableTilt?: boolean;
  onClick?: () => void;
}

/**
 * Tactile warm-paper card with 3D perspective tilt & hairline border spotlight.
 */
export function PaperTiltCard({
  children,
  className,
  spotColor = "rgba(200, 75, 36, 0.65)",
  spotFill = "rgba(200, 75, 36, 0.055)",
  maxTilt = 6,
  disableTilt = false,
  onClick,
}: PaperTiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springCfg = { stiffness: 170, damping: 22, mass: 0.5 };
  const rotateX = useSpring(
    useTransform(rawY, [-0.5, 0.5], [maxTilt, -maxTilt]),
    springCfg
  );
  const rotateY = useSpring(
    useTransform(rawX, [-0.5, 0.5], [-maxTilt, maxTilt]),
    springCfg
  );

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el || reduced) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    el.style.setProperty("--spot-x", `${x}px`);
    el.style.setProperty("--spot-y", `${y}px`);
    el.style.setProperty("--spot-opacity", "1");

    if (!disableTilt && e.pointerType !== "touch") {
      rawX.set(x / rect.width - 0.5);
      rawY.set(y / rect.height - 0.5);
    }
  };

  const handlePointerLeave = () => {
    if (cardRef.current) {
      cardRef.current.style.setProperty("--spot-opacity", "0");
    }
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <div style={{ perspective: 1000 }}>
      <motion.div
        ref={cardRef}
        data-paper-interactive
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX: reduced || disableTilt ? 0 : rotateX,
          rotateY: reduced || disableTilt ? 0 : rotateY,
          transformStyle: "preserve-3d",
          ["--spot-color" as string]: spotColor,
          ["--spot-fill" as string]: spotFill,
        }}
        className={cn(
          "paper-card paper-spotlight relative overflow-hidden rounded-2xl transition-colors",
          onClick && "cursor-pointer",
          className
        )}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface MagneticButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  pullStrength?: number;
}

export function MagneticButton({
  children,
  className,
  pullStrength = 6,
  onClick,
  type = "button",
  disabled,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const reduced = useReducedMotion();

  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const springX = useSpring(tx, { stiffness: 200, damping: 18 });
  const springY = useSpring(ty, { stiffness: 200, damping: 18 });

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduced || disabled || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    tx.set(((e.clientX - rect.left) / rect.width - 0.5) * pullStrength * 2);
    ty.set(((e.clientY - rect.top) / rect.height - 0.5) * pullStrength * 2);
  };

  const handlePointerLeave = () => {
    tx.set(0);
    ty.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      style={{ x: reduced ? 0 : springX, y: reduced ? 0 : springY }}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c84b24] disabled:pointer-events-none disabled:opacity-50",
        className
      )}
      {...(rest as Record<string, unknown>)}
    >
      {children}
    </motion.button>
  );
}

export function RollingNumber({
  value,
  decimals = 0,
  suffix = "",
  className,
}: {
  value: number;
  decimals?: number;
  suffix?: string;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement>(null);
  const motionVal = useMotionValue(value);
  const springVal = useSpring(motionVal, {
    stiffness: 120,
    damping: 22,
    mass: 0.65,
  });

  useEffect(() => {
    motionVal.set(value);
  }, [value, motionVal]);

  useEffect(() => {
    if (reduced && spanRef.current) {
      spanRef.current.textContent = `${value.toFixed(decimals)}${suffix}`;
      return;
    }

    const unsubscribe = springVal.on("change", (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = `${latest.toFixed(decimals)}${suffix}`;
      }
    });
    return () => unsubscribe();
  }, [springVal, decimals, suffix, reduced, value]);

  return (
    <span ref={spanRef} className={cn("font-mono tabular-nums", className)}>
      {value.toFixed(decimals)}
      {suffix}
    </span>
  );
}
