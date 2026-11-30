"use client";

import React from "react";
import { motion } from "framer-motion";
import type { WeeklyStandingRow } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface StandingsSectionProps {
  standings: WeeklyStandingRow[];
  weekNumber: number;
  onJoinLeague?: () => void;
}

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07 },
  },
};

const item = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number] },
  },
};

const rankLabel = ["🥇", "🥈", "🥉"];

export function StandingsSection({
  standings,
  weekNumber,
  onJoinLeague,
}: StandingsSectionProps) {
  return (
    <section
      id="standings"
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
            01 — Standings
          </p>
          <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
            Week {weekNumber} Race
          </h2>
          <p className="mt-3 text-sm text-white/45 max-w-md">
            Rankings updated live every day. Both daily bonuses stack on top of
            your rank points and reset fresh every week:
          </p>

          <div className="mt-4 flex flex-wrap gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 font-medium text-emerald-300">
              <span>+2 pts · 6h+ Focus</span>
              <span className="text-emerald-200/60">Study &gt;6h in a day</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/25 bg-orange-400/10 px-3 py-1 font-medium text-orange-300">
              <span>🔥 +2 pts/day · Hat-Trick</span>
              <span className="text-orange-200/60">Top 2 for 3+ days in a row</span>
            </span>
          </div>
        </motion.div>

        {/* Dark Glass Table or Clean Empty State */}
        {standings.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center backdrop-blur-md">
            <p className="text-base font-bold text-white">
              No players registered yet
            </p>
            <p className="mt-2 text-sm text-white/45">
              Connect your TickTick account to appear on the Week {weekNumber} leaderboard.
            </p>
            {onJoinLeague && (
              <button
                type="button"
                onClick={onJoinLeague}
                className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 transition hover:bg-blue-500"
              >
                Join with TickTick
              </button>
            )}
          </div>
        ) : (
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            variants={container}
            className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-md"
          >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.03] text-xs font-semibold uppercase tracking-widest text-white/40">
                  <th scope="col" className="py-4 pl-6 pr-3 w-16">
                    Rank
                  </th>
                  <th scope="col" className="px-4 py-4">
                    Player
                  </th>
                  <th scope="col" className="px-4 py-4 hidden sm:table-cell">
                    Today
                  </th>
                  <th scope="col" className="px-4 py-4">
                    This Week
                  </th>
                  <th scope="col" className="px-4 py-4 text-right">
                    Points
                  </th>
                  <th scope="col" className="py-4 pl-4 pr-6 text-right hidden md:table-cell">
                    Titles
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {standings.map((row) => {
                  const isFirst = row.rank === 1;
                  const isTop3 = row.rank <= 3;
                  return (
                    <motion.tr
                      key={row.playerId}
                      variants={item}
                      className={`group transition-colors hover:bg-white/[0.04] ${
                        isFirst
                          ? "border-l-2 border-l-amber-400 bg-amber-400/[0.05]"
                          : ""
                      }`}
                    >
                      {/* Rank */}
                      <td className="whitespace-nowrap py-4 pl-6 pr-3">
                        {isTop3 ? (
                          <span className="text-lg leading-none">
                            {rankLabel[row.rank - 1]}
                          </span>
                        ) : (
                          <span className="text-sm font-semibold text-white/40">
                            {row.rank}
                          </span>
                        )}
                      </td>

                      {/* Player */}
                      <td className="whitespace-nowrap px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                            style={{ backgroundColor: row.color || "#2563eb" }}
                          >
                            {(row.initials || row.name.slice(0, 2)).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-white">
                              {row.name}
                            </span>
                            {row.isReigningChampion && (
                              <span className="ml-2 inline-flex items-center rounded-full border border-amber-400/30 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                                👑 Champ
                              </span>
                            )}
                            {row.currentTop2Streak >= 3 && (
                              <span className="ml-2 inline-flex items-center rounded-full border border-orange-400/30 bg-orange-400/15 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                                🔥 {row.currentTop2Streak}d Hat-Trick
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Today */}
                      <td className="whitespace-nowrap px-4 py-4 hidden sm:table-cell">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-white/80">
                            {formatHoursMinutes(row.todayFocusSeconds)}
                          </span>
                          {row.todayHatTrick && (
                            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                              6h+ Focus
                            </span>
                          )}
                        </div>
                      </td>

                      {/* This Week */}
                      <td className="whitespace-nowrap px-4 py-4 font-medium text-white/75">
                        {formatHoursMinutes(row.weeklyFocusSeconds)}
                      </td>

                      {/* Points */}
                      <td className="whitespace-nowrap px-4 py-4 text-right">
                        <span
                          className={`text-base font-black ${
                            isFirst ? "text-amber-300" : "text-white"
                          }`}
                        >
                          {row.weeklyPoints}
                        </span>
                        <span className="ml-1 text-xs text-white/40">pts</span>
                      </td>

                      {/* Titles */}
                      <td className="whitespace-nowrap py-4 pl-4 pr-6 text-right hidden md:table-cell">
                        {row.allTimeTrophies > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-xs font-bold text-amber-300">
                            🏆 {row.allTimeTrophies}
                          </span>
                        ) : (
                          <span className="text-white/25 text-sm">—</span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </motion.div>
        )}
      </div>
    </section>
  );
}
