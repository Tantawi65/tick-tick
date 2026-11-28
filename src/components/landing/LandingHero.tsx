"use client";
import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { ArrowDown, SlidersHorizontal } from "@phosphor-icons/react";
import type { LiveLeaguePayload } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

const RaceToTrophyHero = dynamic(
  () => import("@/components/three/RaceToTrophyHero"),
  {
    ssr: false,
    loading: () => <div className="absolute inset-0 bg-[#09090f]" />,
  }
);

interface LandingHeroProps {
  payload: LiveLeaguePayload;
  onOpenSettings: () => void;
  onJoinLeague: () => void;
}

function getTimeRemaining(endsAt: string): string {
  const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  return `${days}d ${hours}h ${minutes}m`;
}

export function LandingHero({
  payload,
  onOpenSettings,
  onJoinLeague,
}: LandingHeroProps) {
  const [timeLeft, setTimeLeft] = useState(() =>
    getTimeRemaining(payload.currentSeason.endsAt)
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const timer = setInterval(
      () => setTimeLeft(getTimeRemaining(payload.currentSeason.endsAt)),
      60_000
    );
    return () => clearInterval(timer);
  }, [payload.currentSeason.endsAt]);

  useEffect(() => {
    const fn = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const total = rect.height - window.innerHeight;
      if (total <= 0) return;
      setScrollProgress(Math.max(0, Math.min(1, -rect.top / total)));
    };
    window.addEventListener("scroll", fn, { passive: true });
    fn();
    return () => window.removeEventListener("scroll", fn);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stickyRef.current) return;
    const r = stickyRef.current.getBoundingClientRect();
    setPointer({
      x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
      y: Math.max(
        -1,
        Math.min(1, -(((e.clientY - r.top) / r.height) * 2 - 1))
      ),
    });
  };

  const topThree = payload.standings.slice(0, 3);
  const totalHours = Math.round(
    payload.standings.reduce((acc, r) => acc + r.weeklyFocusSeconds, 0) / 3600
  );

  // Text fully visible until 40% scroll, then fades
  const textOpacity = Math.max(
    0,
    1 - Math.max(0, scrollProgress - 0.4) * 3.5
  );
  const scrollFadeProgress = Math.max(0, Math.min(1, scrollProgress / 0.35));

  return (
    <div ref={containerRef} className="relative h-[240vh] w-full">
      <div
        ref={stickyRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setPointer({ x: 0, y: 0 })}
        className="sticky top-0 h-screen w-full overflow-hidden bg-[#09090f]"
      >
        {/* 3D Race Scene — full bleed behind everything */}
        <div className="pointer-events-none absolute inset-0 z-0">
          <RaceToTrophyHero
            topThree={topThree}
            scrollProgress={scrollProgress}
            pointerX={pointer.x}
            pointerY={pointer.y}
          />
        </div>

        {/* Gradient overlay — fades bottom of 3D into dark */}
        <div className="pointer-events-none absolute bottom-0 inset-x-0 h-48 z-10 bg-gradient-to-t from-[#09090f] to-transparent" />

        {/* Text: centered vertically-low enough to sit near the center, fades as arrows race */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col items-center px-4 pt-36 sm:pt-44 text-center"
          style={{
            opacity: textOpacity,
            transform: `translateY(${-scrollFadeProgress * 32}px)`,
            transition: "opacity 0.08s linear, transform 0.08s linear",
          }}
        >
          {/* Eyebrow */}
          <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-blue-400/25 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold text-sky-200 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
            Week {payload.currentSeason.weekNumber} · Ends in {timeLeft}
          </div>

          <h1 className="mt-5 text-5xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl leading-[1.0]">
            Study more.
            <br />
            <span className="text-blue-400">Stay consistent.</span>
          </h1>

          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-200 drop-shadow-[0_2px_10px_rgba(9,9,15,0.9)]">
            Weekly focus competition for friends and teams. Syncs from TickTick.
            Champions every 7 days.
          </p>

          <div className="pointer-events-auto mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onJoinLeague}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/30 transition hover:bg-blue-500"
            >
              Join with TickTick
            </button>
            <a
              href="#standings"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-black/40 transition hover:bg-slate-100"
            >
              View Standings <ArrowDown size={14} />
            </a>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.07] px-4 py-2.5 text-sm font-semibold text-slate-100 backdrop-blur-md transition hover:bg-white/[0.14]"
            >
              <SlidersHorizontal size={14} />
            </button>
          </div>
        </div>

        {/* Player name chips — bottom of 3D stage (only when players exist) */}
        {topThree.length > 0 && (
          <div className="pointer-events-none absolute bottom-24 inset-x-0 z-20 flex justify-center gap-3 px-4 flex-wrap">
            {topThree.map((player, idx) => {
              const styles = [
                "border-amber-400/40 bg-amber-400/10 text-amber-300",
                "border-blue-400/40 bg-blue-400/10 text-blue-300",
                "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
              ];
              const chipStyle = styles[idx] ?? "";
              return (
                <div
                  key={player.playerId}
                  className={`flex items-center gap-2 rounded-xl border ${chipStyle} px-3 py-1.5 backdrop-blur-md`}
                >
                  <span
                    className="h-5 w-5 shrink-0 rounded-md text-[10px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: player.color || "#64748b" }}
                  >
                    {(player.initials || player.name.slice(0, 2)).toUpperCase()}
                  </span>
                  <span className="text-xs font-semibold">{player.name}</span>
                  <span className="text-[10px] opacity-70">
                    {formatHoursMinutes(player.weeklyFocusSeconds)}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom metrics pill */}
        <div className="absolute bottom-5 inset-x-0 z-20 flex justify-center px-4">
          <div className="flex items-center gap-6 rounded-2xl border border-white/10 bg-white/6 px-6 py-2.5 backdrop-blur-md sm:gap-10">
            {(
              [
                [
                  payload.players.filter((p) => p.active).length,
                  "Active Players",
                ],
                [`${totalHours}h`, "Squad Total"],
                ["7 Days", "Season Cycle"],
              ] as [string | number, string][]
            ).map(([val, label], i) => (
              <React.Fragment key={i}>
                {i > 0 && <div className="h-5 w-px bg-white/15" />}
                <div className="text-center">
                  <p className="text-sm font-bold text-white sm:text-base">
                    {val}
                  </p>
                  <p className="text-[10px] text-white/45">{label}</p>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
