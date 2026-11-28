"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { Trophy, CaretDown, CaretUp } from "@phosphor-icons/react";
import type { LiveLeaguePayload, SeasonArchive, WeeklyStandingRow, PublicPlayer } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface ChampionsSectionProps {
  champions: LiveLeaguePayload["allTimeChampions"];
  pastSeasons: SeasonArchive[];
  reigningChampion: PublicPlayer | null;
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

export function ChampionsSection({
  champions,
  pastSeasons,
  reigningChampion,
}: ChampionsSectionProps) {
  const [expandedSeasonId, setExpandedSeasonId] = useState<string | null>(null);

  const toggleSeason = (id: string) => {
    setExpandedSeasonId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="champions"
      className="scroll-mt-16 border-t border-white/[0.06] bg-[#09090f] py-20 lg:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
          className="mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"
        >
          <div>
            <p className="text-xs tracking-[0.2em] uppercase font-semibold text-blue-400 mb-3">
              03 — Hall of Fame
            </p>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white">
              Champions
            </h2>
            <p className="mt-3 text-sm text-white/45 max-w-md">
              All-time league titles and career stats. Every season has one winner.
            </p>
          </div>
          {reigningChampion && (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/30 bg-amber-400/10 px-4 py-2 text-xs font-semibold text-amber-300 self-start sm:self-auto backdrop-blur-md">
              <Trophy size={14} className="text-amber-400" />
              Reigning: {reigningChampion.name}
            </div>
          )}
        </motion.div>

        {/* Champions grid */}
        {champions.length > 0 ? (
          <motion.div
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            variants={container}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {champions.map((champ, index) => {
              const isLeader = index === 0 && champ.allTimeTrophies > 0;
              return (
                <motion.div
                  key={champ.playerId}
                  variants={item}
                  className={`group relative overflow-hidden rounded-2xl border p-6 backdrop-blur-md transition ${
                    isLeader
                      ? "border-amber-400/40 bg-amber-400/[0.05] ring-1 ring-amber-400/25 hover:bg-amber-400/[0.08]"
                      : "border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.05]"
                  }`}
                >
                  {isLeader && (
                    <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-300" />
                  )}

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 items-center justify-center rounded-full text-sm font-black text-white shadow-sm"
                        style={{ backgroundColor: champ.color || "#2563eb" }}
                      >
                        {(champ.initials || champ.name.slice(0, 2)).toUpperCase()}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h3 className="font-bold text-white">{champ.name}</h3>
                          {champ.isReigningChampion && (
                            <span className="text-sm">👑</span>
                          )}
                        </div>
                        <p className="text-xs text-white/45">
                          {formatHoursMinutes(champ.careerFocusSeconds)} career
                        </p>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-black ${
                        isLeader
                          ? "border border-amber-400/30 bg-amber-400/15 text-amber-300"
                          : "border border-white/10 bg-white/[0.06] text-white/80"
                      }`}
                    >
                      <Trophy
                        size={14}
                        className={isLeader ? "text-amber-400" : "text-white/50"}
                      />
                      {champ.allTimeTrophies}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs text-white/45">
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-white/85">
                        {champ.careerHatTricks}
                      </span>
                      <span>6h+ days</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-white/85">
                        {Math.round(champ.winRate)}%
                      </span>
                      <span>win rate</span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        champ.isReigningChampion
                          ? "border border-amber-400/30 bg-amber-400/15 text-amber-300"
                          : "border border-white/10 bg-white/[0.06] text-white/50"
                      }`}
                    >
                      {champ.isReigningChampion ? "Champion" : "Contender"}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-12 text-center"
          >
            <Trophy size={40} className="mx-auto text-white/25 mb-3" />
            <p className="text-sm text-white/45">
              No champions yet — first season still in progress!
            </p>
          </motion.div>
        )}

        {/* Past Seasons Archive */}
        {pastSeasons.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-16"
          >
            <h3 className="text-xl font-black text-white mb-6">
              Season Archive
            </h3>

            <div className="space-y-3">
              {pastSeasons.map((season) => {
                const isExpanded = expandedSeasonId === season.id;
                return (
                  <div
                    key={season.id}
                    className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSeason(season.id)}
                      className="flex w-full items-center justify-between px-6 py-4 text-left transition hover:bg-white/[0.04]"
                    >
                      <div className="flex items-center gap-4">
                        <span className="rounded-lg border border-white/10 bg-white/[0.08] px-3 py-1.5 text-xs font-black text-white">
                          Wk {season.weekNumber}
                        </span>
                        <div>
                          <p className="font-bold text-white">
                            {season.championName ? (
                              <>
                                <span className="text-amber-400">🏆 </span>
                                {season.championName}
                              </>
                            ) : (
                              "No champion"
                            )}
                          </p>
                          <p className="text-xs text-white/40 mt-0.5">
                            {season.startsDate} → {season.endsDate}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right hidden sm:block">
                          <p className="text-sm font-black text-white">
                            {season.winningPoints} pts
                          </p>
                          <p className="text-xs text-white/45">
                            {formatHoursMinutes(season.winningFocusSeconds)}
                          </p>
                        </div>
                        {isExpanded ? (
                          <CaretUp size={16} className="text-white/45 shrink-0" />
                        ) : (
                          <CaretDown size={16} className="text-white/45 shrink-0" />
                        )}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-white/[0.08] bg-white/[0.02] px-6 py-5">
                        <table className="w-full text-left text-xs">
                          <thead>
                            <tr className="text-white/40 font-semibold uppercase tracking-widest border-b border-white/[0.08]">
                              <th className="pb-2.5">Rank</th>
                              <th className="pb-2.5">Player</th>
                              <th className="pb-2.5">Focus</th>
                              <th className="pb-2.5 text-right">Points</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/[0.06]">
                            {season.finalizedStandings.map(
                              (row: WeeklyStandingRow) => (
                                <tr key={row.playerId} className="text-xs">
                                  <td className="py-2.5 font-bold text-white/45">
                                    #{row.rank}
                                  </td>
                                  <td className="py-2.5">
                                    <div className="flex items-center gap-2">
                                      <div
                                        className="h-5 w-5 rounded-full text-[9px] font-bold text-white flex items-center justify-center shrink-0"
                                        style={{
                                          backgroundColor: row.color || "#2563eb",
                                        }}
                                      >
                                        {(
                                          row.initials || row.name.slice(0, 2)
                                        ).toUpperCase()}
                                      </div>
                                      <span className="font-semibold text-white">
                                        {row.name}
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-2.5 text-white/65">
                                    {formatHoursMinutes(row.weeklyFocusSeconds)}
                                  </td>
                                  <td className="py-2.5 text-right font-black text-white">
                                    {row.weeklyPoints}{" "}
                                    <span className="font-normal text-white/40">
                                      pts
                                    </span>
                                  </td>
                                </tr>
                              )
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
