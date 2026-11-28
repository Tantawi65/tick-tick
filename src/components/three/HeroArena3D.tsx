"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  CalendarBlank,
  Compass,
  Crown,
  Flame,
  Sparkle,
  Trophy,
} from "@phosphor-icons/react";
import type { LiveLeaguePayload, WeeklyStandingRow } from "@/lib/types";
import { formatDecimalHours, formatHoursMinutes } from "@/lib/dates";
import {
  cn,
  MagneticButton,
  RollingNumber,
} from "@/components/ui/MotionPrimitives";
import { SeasonCountdown } from "@/components/league/SeasonCountdown";
import type { OrbitTarget } from "./LeagueHeroScene";

const LeagueHeroScene = dynamic(() => import("./LeagueHeroScene"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#efece3]">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="h-12 w-12 animate-pulse rounded-full border-2 border-[#c84b24]/40 bg-[#c84b24]/10" />
        <span className="font-mono text-xs tracking-widest text-[#5c574f] uppercase">
          Preparing 3D Daylight Studio
        </span>
      </div>
    </div>
  ),
});

interface HeroArena3DProps {
  payload: LiveLeaguePayload;
  onInspectMatchday: () => void;
  onOpenHallOfFame: () => void;
}

function subscribeReducedMotion(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const noopSubscribe = () => () => {};

function getWebGLSnapshot() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

export function HeroArena3D({
  payload,
  onInspectMatchday,
  onOpenHallOfFame,
}: HeroArena3DProps) {
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false
  );
  const webglSupported = useSyncExternalStore(
    noopSubscribe,
    getWebGLSnapshot,
    () => true
  );

  const standings = payload.standings;
  const [selectedId, setSelectedId] = useState<string | null>(
    standings[0]?.playerId ?? null
  );
  const [keyboardBias, setKeyboardBias] = useState<OrbitTarget>({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<{ left: number; top: number; width: number; height: number }>({
    left: 0,
    top: 0,
    width: 1,
    height: 1,
  });
  const pointerTargetRef = useRef<OrbitTarget>({ x: 0, y: 0 });

  // Cache stage bounding rect via ResizeObserver (add-mouse-driven-orbit skill)
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const updateRect = () => {
      const r = el.getBoundingClientRect();
      rectRef.current = {
        left: r.left,
        top: r.top,
        width: Math.max(1, r.width),
        height: Math.max(1, r.height),
      };
    };

    updateRect();
    const ro = new ResizeObserver(updateRect);
    ro.observe(el);
    window.addEventListener("scroll", updateRect, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", updateRect);
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const r = rectRef.current;
    pointerTargetRef.current.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerTargetRef.current.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
  };

  const focusedRow: WeeklyStandingRow | undefined =
    standings.find((s) => s.playerId === selectedId) ?? standings[0];

  const totalTodaySeconds = standings.reduce(
    (sum, r) => sum + r.todayFocusSeconds,
    0
  );
  const totalWeekSeconds = standings.reduce(
    (sum, r) => sum + r.weeklyFocusSeconds,
    0
  );

  return (
    <section aria-label="Daylight 3D Championship Studio" className="space-y-5">
      {/* Centered Editorial Paper Hero Header */}
      <div className="mx-auto max-w-3xl space-y-3 text-center">
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <SeasonCountdown
            weekNumber={payload.currentSeason.weekNumber}
            currentDayNumber={payload.currentSeason.currentDayNumber}
            endsAt={payload.currentSeason.endsAt}
            startsDate={payload.currentSeason.startsDate}
            endsDate={payload.currentSeason.endsDate}
          />
        </div>

        <h1 className="font-[family-name:var(--font-serif)] text-4xl leading-[0.98] tracking-tight text-[#181715] sm:text-5xl">
          The Weekly{" "}
          <span className="italic text-[#c84b24]">Focus</span>{" "}
          Championship
        </h1>

        <p className="mx-auto max-w-[58ch] text-sm leading-relaxed text-[#5c574f]">
          Automatic TickTick Pomodoro &amp; Stopwatch telemetry ranks all{" "}
          {standings.length} contenders across a 7-day cycle. Outscore the
          ledger, unlock Hat-Tricks (&gt;6h), and claim the brass title trophy.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-0.5">
          <MagneticButton
            onClick={onInspectMatchday}
            className="bg-[#181715] px-5 py-2.5 text-xs font-semibold text-[#faf8f3] hover:bg-[#2c2a26]"
          >
            <CalendarBlank size={15} weight="duotone" />
            <span>Inspect Daily Matchday</span>
            <ArrowRight size={14} />
          </MagneticButton>

          <MagneticButton
            onClick={onOpenHallOfFame}
            className="border border-[#d8d1c4] bg-[#faf8f3] px-5 py-2.5 text-xs font-semibold text-[#181715] hover:border-[#b58105] hover:text-[#b58105]"
          >
            <Trophy size={15} weight="duotone" className="text-[#b58105]" />
            <span>Hall of Fame Archive</span>
          </MagneticButton>
        </div>
      </div>

      {/* Framed Architectural 3D Gallery Stage + Specimen Telemetry Strip */}
      <div className="corner-brackets overflow-hidden rounded-[22px] border border-[#d8d1c4] bg-[#efece3] shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]">
        {/* Top Stage Registration Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d8d1c4] bg-[#faf8f3]/80 px-5 py-3">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[#5c574f]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#181715]">
              <Compass size={14} className="text-[#c84b24]" />
              FIG 01 — 3D STUDIO PODIUM ({standings.length} PLINTHS)
            </span>
            <span className="hidden text-[#b4aa99] sm:inline">|</span>
            <span className="hidden sm:inline">
              Today Squad: {formatHoursMinutes(totalTodaySeconds)} • Week:{" "}
              {formatHoursMinutes(totalWeekSeconds)}
            </span>
          </div>

          {payload.reigningChampion && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b58105]/35 bg-[#fef7e0] px-3 py-1 font-mono text-[11px] font-semibold text-[#8c6200]">
              <Crown size={13} weight="fill" className="text-[#b58105]" />
              Reigning: {payload.reigningChampion.name} (
              {payload.reigningChampion.allTimeTrophies}{" "}
              {payload.reigningChampion.allTimeTrophies === 1
                ? "Title"
                : "Titles"}
              )
            </span>
          )}
        </div>

        {/* Interactive 3D Canvas Stage */}
        <div
          ref={stageRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={handlePointerLeave}
          className="relative h-[340px] w-full select-none touch-pan-y sm:h-[395px]"
        >
          {webglSupported ? (
            <LeagueHeroScene
              standings={standings}
              selectedPlayerId={focusedRow?.playerId ?? null}
              onSelectPlayer={(id) => setSelectedId(id)}
              reigningChampionTrophies={
                payload.reigningChampion?.allTimeTrophies ?? 0
              }
              reducedMotion={reducedMotion}
              pointerTargetRef={pointerTargetRef}
              keyboardBias={keyboardBias}
            />
          ) : (
            <div className="flex h-full items-center justify-center p-6 text-center text-sm text-[#5c574f]">
              WebGL preview unavailable in this browser context. All live
              standings and matchdays remain fully active below.
            </div>
          )}

          {/* Keyboard-Operable Orbit Controls (solid surface avoids Chromium WebGL scroll blur artifact) */}
          <div className="transform-gpu absolute right-4 bottom-3 z-10 hidden items-center gap-3 rounded-xl border border-[#d8d1c4] bg-[#faf8f3] px-3 py-1.5 shadow-sm md:flex">
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-[#5c574f]">
              <span>PAN</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={keyboardBias.x}
                aria-label="Horizontal 3D camera orbit"
                onChange={(e) =>
                  setKeyboardBias((prev) => ({
                    ...prev,
                    x: Number(e.target.value),
                  }))
                }
                className="h-1 w-16 accent-[#c84b24]"
              />
            </label>
            <label className="flex items-center gap-1.5 font-mono text-[10px] text-[#5c574f]">
              <span>TILT</span>
              <input
                type="range"
                min={-1}
                max={1}
                step={0.05}
                value={keyboardBias.y}
                aria-label="Vertical 3D camera orbit"
                onChange={(e) =>
                  setKeyboardBias((prev) => ({
                    ...prev,
                    y: Number(e.target.value),
                  }))
                }
                className="h-1 w-16 accent-[#c84b24]"
              />
            </label>
          </div>
        </div>

        {/* Interactive Contender Specimen Bar + Quick Plinth Switcher */}
        <div className="border-t border-[#d8d1c4] bg-[#faf8f3] p-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Quick Contender Selector Pills */}
            <div
              role="tablist"
              aria-label="Inspect contender plinth in 3D"
              className="flex flex-wrap items-center gap-1.5"
            >
              {standings.map((row) => {
                const active = focusedRow?.playerId === row.playerId;
                return (
                  <button
                    key={row.playerId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedId(row.playerId)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                      active
                        ? "border-[#181715] bg-[#181715] text-[#faf8f3]"
                        : "border-[#d8d1c4] bg-[#f6f3ec] text-[#5c574f] hover:border-[#8a8377] hover:text-[#181715]"
                    )}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: row.color }}
                    />
                    <span>
                      #{row.rank} {row.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Specimen Telemetry Readout */}
            {focusedRow && (
              <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[#181715]">
                    {focusedRow.name}
                  </span>
                  {focusedRow.allTimeTrophies > 0 && (
                    <span className="inline-flex items-center gap-1 rounded bg-[#fef7e0] px-1.5 py-0.5 text-[11px] font-bold text-[#9c6f00]">
                      <Trophy size={11} weight="fill" />
                      {focusedRow.allTimeTrophies}
                    </span>
                  )}
                  {focusedRow.todayHatTrick && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#fff0eb] px-1.5 py-0.5 text-[10px] font-bold text-[#c84b24]">
                      <Sparkle size={10} weight="fill" />
                      6H+
                    </span>
                  )}
                  {focusedRow.currentTop2Streak >= 3 && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-[#ecfdf3] px-1.5 py-0.5 text-[10px] font-bold text-[#15803d]">
                      <Flame size={10} weight="fill" />
                      {focusedRow.currentTop2Streak}D
                    </span>
                  )}
                </div>

                <span className="text-[#5c574f]">
                  Today{" "}
                  <strong className="text-[#181715]">
                    {formatDecimalHours(focusedRow.todayFocusSeconds)}h
                  </strong>
                </span>

                <span className="rounded-lg border border-[#d8d1c4] bg-[#f6f3ec] px-2.5 py-1 font-bold text-[#c84b24]">
                  <RollingNumber value={focusedRow.weeklyPoints} /> pts
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
