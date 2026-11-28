"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CaretDown,
  Crown,
  Flame,
  Medal,
  Star,
  Trophy,
} from "@phosphor-icons/react";
import {
  cn,
  PaperTiltCard,
  RollingNumber,
} from "@/components/ui/MotionPrimitives";
import type { LiveLeaguePayload } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface HallOfFameViewProps {
  allTimeChampions: LiveLeaguePayload["allTimeChampions"];
  pastSeasons: LiveLeaguePayload["pastSeasons"];
}

export function HallOfFameView({
  allTimeChampions,
  pastSeasons,
}: HallOfFameViewProps) {
  const [expandedSeasonId, setExpandedSeasonId] = useState<string | null>(
    pastSeasons[0]?.id ?? null
  );

  return (
    <section className="space-y-8">
      <div className="border-b border-[#d8d1c4] pb-4">
        <p className="font-mono text-[11px] font-semibold tracking-widest text-[#c84b24] uppercase">
          Permanent Championship Ledger
        </p>
        <h1 className="mt-0.5 font-[family-name:var(--font-serif)] text-4xl text-[#181715]">
          Hall of Fame &amp; Past Seasons
        </h1>
        <p className="mt-1 text-sm text-[#5c574f]">
          All-time league titles, career focus hours, and complete 7-day
          archives for every finished week.
        </p>
      </div>

      {/* All-Time Honours Ledger */}
      <div className="paper-card rounded-2xl p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#d8d1c4] pb-3">
          <div className="flex items-center gap-2">
            <Medal size={19} weight="duotone" className="text-[#b58105]" />
            <h2 className="font-[family-name:var(--font-serif)] text-2xl text-[#181715]">
              All-Time League Honours
            </h2>
          </div>
          <span className="font-mono text-xs text-[#5c574f]">
            {pastSeasons.length} Completed{" "}
            {pastSeasons.length === 1 ? "Season" : "Seasons"}
          </span>
        </div>

        <div className="divide-y divide-[#e6e0d4]">
          {allTimeChampions.map((player, idx) => (
            <div
              key={player.playerId}
              className="grid grid-cols-1 items-center gap-4 py-4 first:pt-1 last:pb-1 sm:grid-cols-12"
            >
              <div className="flex items-center gap-3 sm:col-span-5">
                <span className="w-6 font-mono text-xs font-bold text-[#8a8377]">
                  #{idx + 1}
                </span>
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold text-[#181715]"
                  style={{
                    backgroundColor: `${player.color}22`,
                    borderColor: `${player.color}65`,
                  }}
                >
                  {player.initials}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="truncate font-bold text-[#181715]">
                      {player.name}
                    </span>
                    {player.isReigningChampion && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[#181715]/20 bg-[#181715] px-2 py-0.5 font-mono text-[10px] font-bold text-[#faf8f3] uppercase">
                        <Crown size={10} weight="fill" className="text-[#f3d87c]" />
                        Reigning
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1">
                    {Array.from({
                      length: Math.min(player.allTimeTrophies, 6),
                    }).map((_, i) => (
                      <Star
                        key={i}
                        size={11}
                        weight="fill"
                        className="text-[#b58105]"
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 sm:col-span-7 sm:justify-end">
                <div>
                  <p className="font-mono text-[10px] tracking-wider text-[#8a8377] uppercase">
                    Career Hours
                  </p>
                  <p className="font-mono text-sm font-bold text-[#181715]">
                    {formatHoursMinutes(player.careerFocusSeconds)}
                  </p>
                </div>

                <div>
                  <p className="font-mono text-[10px] tracking-wider text-[#8a8377] uppercase">
                    Hat-Tricks
                  </p>
                  <p className="inline-flex items-center gap-1 font-mono text-sm font-bold text-[#c84b24]">
                    <Flame size={13} weight="fill" />
                    {player.careerHatTricks}
                  </p>
                </div>

                <div className="rounded-xl border border-[#b58105]/40 bg-[#fef7e0] px-3.5 py-1.5 text-right">
                  <p className="font-mono text-[10px] tracking-wider text-[#8a8377] uppercase">
                    Titles
                  </p>
                  <p className="inline-flex items-center gap-1.5 font-mono text-base font-bold text-[#9c6f00]">
                    <Trophy size={14} weight="fill" />
                    <RollingNumber value={player.allTimeTrophies} />
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expandable Season Archive */}
      <div className="space-y-3">
        <h2 className="font-[family-name:var(--font-serif)] text-2xl text-[#181715]">
          Past Weekly Seasons Archive
        </h2>

        {pastSeasons.length === 0 ? (
          <div className="paper-card rounded-2xl p-8 text-center text-sm text-[#5c574f]">
            No seasons have finished yet. Once the active 7-day cycle ends (or
            you trigger &ldquo;Simulate End of Week&rdquo; in Demo Mode),
            completed weeks will be permanently archived here.
          </div>
        ) : (
          <div className="space-y-3">
            {pastSeasons.map((season) => {
              const isOpen = expandedSeasonId === season.id;
              return (
                <PaperTiltCard
                  key={season.id}
                  disableTilt
                  className={cn(
                    "overflow-hidden",
                    isOpen && "border-[#b58105]/50"
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() =>
                      setExpandedSeasonId(isOpen ? null : season.id)
                    }
                    className="flex w-full flex-wrap items-center justify-between gap-4 p-5 text-left"
                  >
                    <div className="flex items-center gap-4">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#b58105]/40 bg-[#fef7e0] font-mono text-xs font-bold text-[#9c6f00]">
                        WK {season.weekNumber}
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-[family-name:var(--font-serif)] text-2xl text-[#181715]">
                            {season.championName ?? "Unclaimed"}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#b58105]/35 bg-[#fef7e0] px-2 py-0.5 font-mono text-[10px] font-bold text-[#9c6f00] uppercase">
                            <Crown size={11} weight="fill" />
                            Champion
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-xs text-[#5c574f]">
                          {season.startsDate} to {season.endsDate}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5">
                      <div className="text-right">
                        <p className="font-mono text-sm font-bold text-[#c84b24]">
                          {season.winningPoints}{" "}
                          {season.winningPoints === 1 ? "pt" : "pts"}
                        </p>
                        <p className="font-mono text-xs text-[#5c574f]">
                          {formatHoursMinutes(season.winningFocusSeconds)}{" "}
                          studied
                        </p>
                      </div>
                      <CaretDown
                        size={18}
                        className={cn(
                          "text-[#5c574f] transition-transform duration-200",
                          isOpen && "rotate-180 text-[#c84b24]"
                        )}
                      />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24, ease: "easeOut" }}
                        className="overflow-hidden border-t border-[#d8d1c4]"
                      >
                        <div className="divide-y divide-[#e6e0d4] bg-[#ece7dc]/45 px-5 py-3">
                          {season.finalizedStandings.map((row) => (
                            <div
                              key={row.playerId}
                              className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-6 font-mono font-bold text-[#8a8377]">
                                  #{row.rank}
                                </span>
                                <span
                                  className="h-2.5 w-2.5 rounded-full"
                                  style={{ backgroundColor: row.color }}
                                />
                                <span className="font-semibold text-[#181715]">
                                  {row.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-5 font-mono">
                                <span className="text-[#5c574f]">
                                  {formatHoursMinutes(row.weeklyFocusSeconds)}
                                </span>
                                <span className="w-16 text-right font-bold text-[#9c6f00]">
                                  {row.weeklyPoints}{" "}
                                  {row.weeklyPoints === 1 ? "pt" : "pts"}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </PaperTiltCard>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
