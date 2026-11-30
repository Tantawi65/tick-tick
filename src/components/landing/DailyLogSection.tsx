"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { LiveLeaguePayload, DailyMatchday, DailyPlayerScore } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface DailyLogSectionProps {
  payload: LiveLeaguePayload;
}

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] },
  },
};

export function DailyLogSection({ payload }: DailyLogSectionProps) {
  const matchdays = payload.seasonMatchdays;
  const initialDateKey =
    matchdays.find((m) => m.isToday)?.dateKey ?? matchdays[0]?.dateKey ?? "";
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey);

  const activeDay: DailyMatchday | undefined =
    matchdays.find((m) => m.dateKey === selectedDateKey) ?? matchdays[0];

  if (!matchdays.length || !activeDay) return null;

  const totalDaySeconds = activeDay.scores.reduce(
    (acc, s) => acc + s.netFocusSeconds,
    0
  );

  return (
    <section
      id="daily-log"
      className="scroll-mt-16 border-t border-white/[0.06] bg-[#09090f] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="mb-10"
        >
          <p className="text-xs tracking-[0.2em] uppercase font-semibold text-blue-400 mb-3">
            02 — Daily Log
          </p>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Focus Breakdown
          </h2>
          <p className="mt-3 text-sm text-white/50 max-w-md">
            Select a day to inspect individual focus times, daily rank points,
            and bonuses (&gt;6h Focus vs. 3-day Top-2 Win Streak).
          </p>
        </motion.div>

        {/* Day selector pills */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="flex flex-wrap gap-2 mb-8"
        >
          {matchdays.map((day) => {
            const isSelected = day.dateKey === activeDay.dateKey;
            const dateObj = new Date(day.dateKey + "T00:00:00");
            const dayName = dateObj.toLocaleDateString("en-US", { weekday: "short" });
            const monthDay = dateObj.toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });

            return (
              <button
                key={day.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(day.dateKey)}
                className={`flex flex-col items-start rounded-xl border px-3.5 py-2 text-left transition-all duration-200 ${
                  isSelected
                    ? "border-blue-500 bg-blue-600/15 text-blue-300 ring-1 ring-blue-500/50"
                    : "border-white/10 bg-white/5 text-white/60 hover:border-white/20 hover:bg-white/8 hover:text-white/80"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold">{dayName}</span>
                  {day.isToday && (
                    <span className="rounded-sm bg-emerald-500/20 px-1 text-[10px] font-bold text-emerald-400">
                      Today
                    </span>
                  )}
                  {day.isFuture && (
                    <span className="rounded-sm bg-white/10 px-1 text-[10px] font-medium text-white/30">
                      —
                    </span>
                  )}
                </div>
                <span className="text-[11px] opacity-50">{monthDay}</span>
              </button>
            );
          })}
        </motion.div>

        {/* Active day table */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeDay.dateKey}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
            className="overflow-hidden rounded-2xl border border-white/8 bg-white/5 backdrop-blur-sm"
          >
            {/* Table header bar */}
            <div className="border-b border-white/8 bg-white/5 px-6 py-3.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-white/60">
                Day {activeDay.dayNumber} of 7
              </span>
              <span className="text-xs font-bold text-white">
                Total:{" "}
                <span className="text-blue-400">
                  {formatHoursMinutes(totalDaySeconds)}
                </span>{" "}
                focused
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/8 text-xs font-semibold uppercase tracking-widest text-white/30">
                    <th scope="col" className="py-3.5 pl-6 pr-3 w-16">
                      Rank
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Player
                    </th>
                    <th scope="col" className="px-4 py-3.5">
                      Focus Time
                    </th>
                    <th scope="col" className="px-4 py-3.5 hidden sm:table-cell">
                      Bonuses
                    </th>
                    <th scope="col" className="py-3.5 pl-4 pr-6 text-right">
                      Points
                    </th>
                  </tr>
                </thead>
                <motion.tbody
                  key={activeDay.dateKey + "-body"}
                  initial="hidden"
                  animate="show"
                  variants={container}
                  className="divide-y divide-white/5"
                >
                  {activeDay.isFuture ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-sm text-white/30"
                      >
                        No data yet — this day hasn&apos;t started.
                      </td>
                    </tr>
                  ) : activeDay.scores.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="py-10 text-center text-sm text-white/30"
                      >
                        No focus sessions recorded for this day.
                      </td>
                    </tr>
                  ) : (
                    activeDay.scores.map((row: DailyPlayerScore) => (
                      <motion.tr
                        key={row.playerId}
                        variants={item}
                        className="hover:bg-white/4 transition-colors"
                      >
                        <td className="py-4 pl-6 pr-3 font-semibold text-white/50 text-sm">
                          #{row.dailyRank}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-3">
                            <div
                              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                              style={{ backgroundColor: row.color || "#2563eb" }}
                            >
                              {(row.initials || row.playerName.slice(0, 2)).toUpperCase()}
                            </div>
                            <span className="font-semibold text-white">
                              {row.playerName}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-4 font-medium text-white/80">
                          {formatHoursMinutes(row.netFocusSeconds)}
                        </td>
                        <td className="px-4 py-4 hidden sm:table-cell">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {row.hatTrickBonus > 0 && (
                              <span
                                title="Studied more than 6 hours on this day"
                                className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/20"
                              >
                                +2 pts · &gt;6h Focus
                              </span>
                            )}
                            {row.streakBonus > 0 && (
                              <span
                                title="Finished Top 2 for 3+ consecutive days this week"
                                className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400 border border-amber-500/20"
                              >
                                🔥 +2 pts · {row.streakDays}d Hat-Trick
                              </span>
                            )}
                            {row.hatTrickBonus === 0 && row.streakBonus === 0 && (
                              <span className="text-xs text-white/20">—</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 pl-4 pr-6 text-right">
                          <span className="text-sm font-black text-white">
                            +{row.totalPoints}
                          </span>
                          <span className="ml-1 text-xs text-white/30">pts</span>
                        </td>
                      </motion.tr>
                    ))
                  )}
                </motion.tbody>
              </table>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
