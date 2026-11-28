"use client";

import React from "react";
import { Crown, Flame, Star, Trophy } from "@phosphor-icons/react";
import {
  cn,
  PaperTiltCard,
  RollingNumber,
} from "@/components/ui/MotionPrimitives";
import type { LiveLeaguePayload } from "@/lib/types";
import { formatHoursMinutes } from "@/lib/dates";

interface TrophyCabinetSectionProps {
  allTimeChampions: LiveLeaguePayload["allTimeChampions"];
  reigningChampion: LiveLeaguePayload["reigningChampion"];
  lastSeason: LiveLeaguePayload["pastSeasons"][0] | null;
}

export function TrophyCabinetSection({
  allTimeChampions,
  reigningChampion,
  lastSeason,
}: TrophyCabinetSectionProps) {
  return (
    <section aria-labelledby="trophy-cabinet-heading" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#d8d1c4] pb-3">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-widest text-[#c84b24] uppercase">
            02 // All-Time Honours
          </p>
          <h2
            id="trophy-cabinet-heading"
            className="mt-0.5 font-[family-name:var(--font-serif)] text-3xl text-[#181715] sm:text-4xl"
          >
            Trophy Cabinet &amp; Reigning Champion
          </h2>
        </div>
        <span className="font-mono text-xs text-[#5c574f]">
          {allTimeChampions.length} Active Contenders
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: High-Contrast Dark Espresso Inset Card (clean-minimal-beige-light-mode contrast moment) */}
        <div className="lg:col-span-5">
          <div className="corner-brackets flex h-full flex-col justify-between rounded-2xl border border-[#2a2824] bg-[#181715] p-6 text-[#faf8f3] shadow-lg selection:bg-[#d4af37]/35 selection:text-[#faf8f3]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/40 bg-[#d4af37]/15 px-3 py-1 font-mono text-[11px] font-semibold tracking-wider text-[#f3d87c] uppercase">
                <Crown size={13} weight="fill" />
                Reigning Champion
              </span>
              {lastSeason && (
                <span className="font-mono text-xs text-[#a8a29e]">
                  Week {lastSeason.weekNumber} Winner
                </span>
              )}
            </div>

            {reigningChampion ? (
              <div className="my-6 flex items-center gap-4">
                <div
                  className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-2 font-sans text-xl font-extrabold text-[#faf8f3]"
                  style={{
                    backgroundColor: `${reigningChampion.color}28`,
                    borderColor: reigningChampion.color,
                  }}
                >
                  {reigningChampion.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="truncate font-[family-name:var(--font-serif)] text-3xl text-[#faf8f3]">
                    {reigningChampion.name}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#d4af37]/35 bg-[#d4af37]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#f3d87c]">
                      <Trophy size={13} weight="fill" />
                      <RollingNumber value={reigningChampion.allTimeTrophies} />{" "}
                      {reigningChampion.allTimeTrophies === 1
                        ? "Title"
                        : "Titles"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs text-[#d6d3d1]">
                      <Flame
                        size={13}
                        weight="fill"
                        className="text-[#e07b53]"
                      />
                      {reigningChampion.careerHatTricks}{" "}
                      {reigningChampion.careerHatTricks === 1
                        ? "Hat-Trick"
                        : "Hat-Tricks"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="my-6 rounded-xl border border-dashed border-white/15 p-5 text-sm text-[#a8a29e]">
                No completed week yet. The Week 1 champion claims the title when
                Day 7 closes.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <div>
                <p className="font-mono text-[10px] tracking-wider text-[#a8a29e] uppercase">
                  Career Hours
                </p>
                <p className="mt-1 font-mono text-base font-bold text-[#faf8f3]">
                  {reigningChampion
                    ? formatHoursMinutes(reigningChampion.careerFocusSeconds)
                    : "0m"}
                </p>
              </div>
              <div>
                <p className="font-mono text-[10px] tracking-wider text-[#a8a29e] uppercase">
                  Last Title Points
                </p>
                <p className="mt-1 font-mono text-base font-bold text-[#f3d87c]">
                  {lastSeason ? `${lastSeason.winningPoints} pts` : "Pending"}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Modular Paper-Technical Trophy Index Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-7">
          {allTimeChampions.map((entry, idx) => {
            const hasTitles = entry.allTimeTrophies > 0;
            return (
              <PaperTiltCard
                key={entry.playerId}
                maxTilt={6}
                spotColor={
                  hasTitles
                    ? "rgba(181, 129, 5, 0.72)"
                    : "rgba(200, 75, 36, 0.55)"
                }
                className={cn(
                  "corner-brackets p-4",
                  hasTitles && "border-[#b58105]/40 bg-[#fdfbf6]"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold text-[#181715]"
                      style={{
                        backgroundColor: `${entry.color}22`,
                        borderColor: `${entry.color}65`,
                      }}
                    >
                      {entry.initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] text-[#8a8377]">
                          0{idx + 1}
                        </span>
                        <h3 className="truncate text-sm font-bold text-[#181715]">
                          {entry.name}
                        </h3>
                      </div>

                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({
                          length: Math.min(entry.allTimeTrophies, 5),
                        }).map((_, sIdx) => (
                          <Star
                            key={sIdx}
                            size={12}
                            weight="fill"
                            className="text-[#b58105]"
                          />
                        ))}
                        {entry.allTimeTrophies === 0 && (
                          <span className="font-mono text-[10px] text-[#8a8377]">
                            0 Titles
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold",
                      hasTitles
                        ? "border-[#b58105]/40 bg-[#fef7e0] text-[#9c6f00]"
                        : "border-[#d8d1c4] bg-[#ece7dc] text-[#5c574f]"
                    )}
                  >
                    <Trophy size={13} weight="fill" />
                    <RollingNumber value={entry.allTimeTrophies} />
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-between border-t border-[#e6e0d4] pt-2.5 font-mono text-[11px] text-[#5c574f]">
                  <span>
                    {formatHoursMinutes(entry.careerFocusSeconds)} total
                  </span>
                  <span>
                    {entry.careerHatTricks}{" "}
                    {entry.careerHatTricks === 1 ? "Hat-Trick" : "Hat-Tricks"}
                  </span>
                  {entry.isReigningChampion && (
                    <span className="font-bold text-[#c84b24]">HOLDER</span>
                  )}
                </div>
              </PaperTiltCard>
            );
          })}
        </div>
      </div>
    </section>
  );
}
