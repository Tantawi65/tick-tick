"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CheckCircle,
  Crown,
  Flame,
  Lightning,
  ShieldWarning,
  Sparkle,
  Star,
  Trophy,
  Warning,
} from "@phosphor-icons/react";
import { cn, RollingNumber } from "@/components/ui/MotionPrimitives";
import type { ScoringMode, WeeklyStandingRow } from "@/lib/types";
import { formatDecimalHours, formatHoursMinutes } from "@/lib/dates";
import { getAutoScaleTable } from "@/lib/scoring";

interface StandingsTableProps {
  standings: WeeklyStandingRow[];
  scoringMode: ScoringMode;
  customPoints: number[];
  weekNumber: number;
  onInspectToday: () => void;
}

const ZONE_META = {
  champion: {
    label: "1st • Title Leader",
    railClass: "bg-[#b58105]",
    rowClass: "border-[#b58105]/45 bg-[#fdf9ea]",
    rankBadgeClass: "border-[#b58105]/50 bg-[#fef7e0] text-[#9c6f00]",
    spotColor: "rgba(181, 129, 5, 0.72)",
  },
  podium: {
    label: "Top 3 Podium",
    railClass: "bg-[#15803d]",
    rowClass: "border-[#15803d]/25 bg-[#f5fbf7]",
    rankBadgeClass: "border-[#15803d]/35 bg-[#ecfdf3] text-[#15803d]",
    spotColor: "rgba(21, 128, 61, 0.65)",
  },
  mid: {
    label: "Mid-Table",
    railClass: "bg-[#a8a29e]",
    rowClass: "border-[#d8d1c4] bg-[#faf8f3]",
    rankBadgeClass: "border-[#d8d1c4] bg-[#ece7dc] text-[#5c574f]",
    spotColor: "rgba(200, 75, 36, 0.55)",
  },
  relegation: {
    label: "Relegation Zone",
    railClass: "bg-[#be123c] animate-pulse",
    rowClass: "border-[#be123c]/40 bg-[#fff5f6]",
    rankBadgeClass: "border-[#be123c]/45 bg-[#ffe4e6] text-[#be123c]",
    spotColor: "rgba(190, 18, 60, 0.72)",
  },
} as const;

export function StandingsTable({
  standings,
  scoringMode,
  customPoints,
  weekNumber,
  onInspectToday,
}: StandingsTableProps) {
  const n = standings.length;
  const activeScale =
    scoringMode === "auto"
      ? getAutoScaleTable(n)
      : Array.from({ length: n }, (_, i) => customPoints[i] ?? 0);

  const handleRowPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    el.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
    el.style.setProperty("--spot-opacity", "1");
  };

  const handleRowPointerLeave = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--spot-opacity", "0");
  };

  return (
    <section aria-labelledby="standings-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#d8d1c4] pb-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-widest text-[#c84b24] uppercase">
            03 // Week {weekNumber} Paper Ledger
          </p>
          <h2
            id="standings-heading"
            className="mt-0.5 font-[family-name:var(--font-serif)] text-3xl text-[#181715] sm:text-4xl"
          >
            Current Week Standings
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="rounded-xl border border-[#d8d1c4] bg-[#ece7dc] px-3 py-1.5 font-mono text-[11px] text-[#5c574f]">
            Scale ({n}P):{" "}
            <strong className="text-[#181715]">{activeScale.join(" - ")}</strong>
          </div>
          <button
            type="button"
            onClick={onInspectToday}
            className="rounded-xl border border-[#181715] bg-[#181715] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[#faf8f3] transition-colors hover:bg-[#2c2a26]"
          >
            Today&apos;s Matchday
          </button>
        </div>
      </div>

      {/* Zone Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#5c574f]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#b58105]" />
          1st Title Leader
        </span>
        {n >= 4 && (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#15803d]" />
            Top 3 Podium
          </span>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#be123c]" />
          Last Place Relegation (0 pts)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Lightning size={12} weight="fill" className="text-[#c84b24]" />
          &gt;6.0h Hat-Trick (+2 pts)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Flame size={12} weight="fill" className="text-[#15803d]" />
          3-Day Top-2 Streak (+2 pts)
        </span>
      </div>

      {/* Paper Ledger Rows with Framer Motion Layout Reordering */}
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {standings.map((row) => {
            const zone = ZONE_META[row.zone];
            const hatTrickPct = Math.round(row.hatTrickProgress * 100);

            return (
              <motion.div
                key={row.playerId}
                layout="position"
                onPointerMove={handleRowPointerMove}
                onPointerLeave={handleRowPointerLeave}
                style={{
                  ["--spot-color" as string]: zone.spotColor,
                  ["--spot-fill" as string]: "rgba(24, 23, 21, 0.025)",
                }}
                transition={{
                  layout: { type: "spring", stiffness: 120, damping: 22 },
                }}
                className={cn(
                  "paper-spotlight relative overflow-hidden rounded-2xl border p-4 shadow-xs transition-colors sm:px-5",
                  zone.rowClass
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-2 bottom-2 left-0 w-1 rounded-r-full",
                    zone.railClass
                  )}
                />

                {row.zone === "relegation" && (
                  <div
                    aria-hidden="true"
                    className="relegation-paper-stripes pointer-events-none absolute inset-y-0 right-0 w-24"
                  />
                )}

                <div className="relative z-10 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
                  {/* Col 1: Rank + Name + Trophy Stars */}
                  <div className="flex items-center gap-3.5 lg:col-span-5">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold",
                        zone.rankBadgeClass
                      )}
                    >
                      {row.rank === 1 ? (
                        <Crown size={18} weight="fill" />
                      ) : row.zone === "relegation" ? (
                        <ShieldWarning size={18} weight="fill" />
                      ) : (
                        `#${row.rank}`
                      )}
                    </div>

                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold text-[#181715]"
                      style={{
                        backgroundColor: `${row.color}22`,
                        borderColor: `${row.color}65`,
                      }}
                    >
                      {row.initials}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-base font-bold text-[#181715]">
                          {row.name}
                        </span>

                        {row.allTimeTrophies > 0 && (
                          <span
                            title={`${row.allTimeTrophies} All-Time League Championships`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#b58105]/35 bg-[#fef7e0] px-2 py-0.5 font-mono text-[11px] font-bold text-[#9c6f00]"
                          >
                            <Trophy size={11} weight="fill" />
                            <span>{row.allTimeTrophies}</span>
                            {Array.from({
                              length: Math.min(row.allTimeTrophies, 3),
                            }).map((_, i) => (
                              <Star
                                key={i}
                                size={9}
                                weight="fill"
                                className="text-[#b58105]"
                              />
                            ))}
                          </span>
                        )}

                        {row.isReigningChampion && (
                          <span className="rounded-md border border-[#181715]/20 bg-[#181715] px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#faf8f3] uppercase">
                            Holder
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
                        <span
                          className={cn(
                            "font-mono font-semibold uppercase",
                            row.zone === "relegation"
                              ? "text-[#be123c]"
                              : row.zone === "champion"
                              ? "text-[#9c6f00]"
                              : row.zone === "podium"
                              ? "text-[#15803d]"
                              : "text-[#8a8377]"
                          )}
                        >
                          {zone.label}
                        </span>

                        <span className="text-[#d8d1c4]">•</span>

                        {row.tokenStatus === "error" ? (
                          <span
                            title={row.tokenError ?? "TickTick sync error"}
                            className="inline-flex items-center gap-1 font-mono text-[#be123c]"
                          >
                            <Warning size={12} weight="fill" />
                            Token Error
                          </span>
                        ) : row.tokenStatus === "connected" ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[#15803d]">
                            <CheckCircle size={12} weight="fill" />
                            TickTick Live
                          </span>
                        ) : row.tokenStatus === "demo" ? (
                          <span className="font-mono text-[#5c574f]">
                            Demo Simulation
                          </span>
                        ) : (
                          <span className="font-mono text-[#c84b24]">
                            Token Needed
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Col 2: Today Focus + 6h Hat-Trick Bar + Streaks */}
                  <div className="space-y-1.5 lg:col-span-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#5c574f]">
                        Today:{" "}
                        <strong className="text-[#181715]">
                          {formatHoursMinutes(row.todayFocusSeconds)}
                        </strong>{" "}
                        <span className="text-[10px] text-[#8a8377]">
                          ({formatDecimalHours(row.todayFocusSeconds)}h)
                        </span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        {row.todayHatTrick && (
                          <motion.span
                            initial={{ scale: 0.85, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#c84b24]/35 bg-[#fff0eb] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#c84b24]"
                          >
                            <Sparkle size={10} weight="fill" />
                            HAT-TRICK +2
                          </motion.span>
                        )}
                        {row.currentTop2Streak > 0 && (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                              row.todayStreakBonus
                                ? "border-[#15803d]/35 bg-[#ecfdf3] text-[#15803d]"
                                : "border-[#d8d1c4] bg-[#ece7dc] text-[#5c574f]"
                            )}
                          >
                            <Flame size={10} weight="fill" />
                            {row.currentTop2Streak}D
                            {row.todayStreakBonus ? " +2" : ""}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-[#e3ddd0]">
                        <motion.div
                          initial={false}
                          animate={{ scaleX: row.hatTrickProgress }}
                          transition={{
                            type: "spring",
                            stiffness: 115,
                            damping: 20,
                          }}
                          style={{ transformOrigin: "0% 50%" }}
                          className={cn(
                            "h-full w-full rounded-full",
                            row.todayHatTrick
                              ? "bg-[#c84b24]"
                              : "bg-[#15803d]"
                          )}
                        />
                      </div>
                      <span className="w-16 text-right font-mono text-[10px] text-[#5c574f] tabular-nums">
                        {row.todayHatTrick ? "6H+ UNLOCKED" : `${hatTrickPct}% of 6h`}
                      </span>
                    </div>
                  </div>

                  {/* Col 3: Week Hours + Points Box */}
                  <div className="flex items-center justify-between gap-4 border-t border-[#e6e0d4] pt-3 lg:col-span-3 lg:justify-end lg:border-t-0 lg:pt-0">
                    <div className="text-left lg:text-right">
                      <p className="font-mono text-[10px] tracking-wider text-[#8a8377] uppercase">
                        Week Hours
                      </p>
                      <p className="font-mono text-sm font-bold text-[#181715]">
                        {formatHoursMinutes(row.weeklyFocusSeconds)}
                      </p>
                      <p className="font-mono text-[10px] text-[#15803d]">
                        +{row.todayPoints} today
                      </p>
                    </div>

                    <div
                      className={cn(
                        "min-w-[78px] rounded-xl border px-3.5 py-2 text-right",
                        row.rank === 1
                          ? "border-[#b58105]/45 bg-[#fef7e0]"
                          : row.zone === "relegation"
                          ? "border-[#be123c]/35 bg-[#ffe4e6]"
                          : "border-[#d8d1c4] bg-[#ece7dc]"
                      )}
                    >
                      <p className="font-mono text-[9px] tracking-wider text-[#5c574f] uppercase">
                        Points
                      </p>
                      <p
                        className={cn(
                          "font-mono text-xl font-bold leading-tight",
                          row.rank === 1
                            ? "text-[#9c6f00]"
                            : row.zone === "relegation"
                            ? "text-[#be123c]"
                            : "text-[#181715]"
                        )}
                      >
                        <RollingNumber value={row.weeklyPoints} />
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
