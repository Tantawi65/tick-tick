"use client";

import React, { useMemo, useState } from "react";
import {
  CalendarBlank,
  Clock,
  Crown,
  Flame,
  Lightning,
  Timer,
} from "@phosphor-icons/react";
import { cn, PaperTiltCard } from "@/components/ui/MotionPrimitives";
import type { DailyMatchday, LiveLeaguePayload } from "@/lib/types";
import { formatDecimalHours, formatHoursMinutes } from "@/lib/dates";

interface MatchdayViewProps {
  payload: LiveLeaguePayload;
}

export function MatchdayView({ payload }: MatchdayViewProps) {
  const seasonOptions = useMemo(() => {
    const activeOption = {
      id: payload.currentSeason.id,
      label: `Week ${payload.currentSeason.weekNumber} (Live)`,
      matchdays: payload.seasonMatchdays,
    };
    const archivedOptions = payload.pastSeasons.map((s) => ({
      id: s.id,
      label: `Week ${s.weekNumber} (Archived)`,
      matchdays: s.dailyBreakdown,
    }));
    return [activeOption, ...archivedOptions];
  }, [payload]);

  const [selectedSeasonId, setSelectedSeasonId] = useState<string>(
    payload.currentSeason.id
  );

  const selectedSeason =
    seasonOptions.find((s) => s.id === selectedSeasonId) ?? seasonOptions[0];

  const defaultDateKey =
    selectedSeason.id === payload.currentSeason.id
      ? payload.todayDateKey
      : selectedSeason.matchdays[selectedSeason.matchdays.length - 1]
          ?.dateKey ?? "";

  const [selectedDateKey, setSelectedDateKey] = useState<string>(defaultDateKey);

  const currentMatchday: DailyMatchday | undefined =
    selectedSeason.matchdays.find((m) => m.dateKey === selectedDateKey) ??
    selectedSeason.matchdays.find((m) => m.isToday) ??
    selectedSeason.matchdays[0];

  const handleSelectSeason = (seasonId: string) => {
    setSelectedSeasonId(seasonId);
    const next = seasonOptions.find((s) => s.id === seasonId);
    if (!next) return;
    if (seasonId === payload.currentSeason.id) {
      setSelectedDateKey(payload.todayDateKey);
    } else {
      setSelectedDateKey(next.matchdays[0]?.dateKey ?? "");
    }
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#d8d1c4] pb-4">
        <div>
          <p className="font-mono text-[11px] font-semibold tracking-widest text-[#c84b24] uppercase">
            Matchday Logbook
          </p>
          <h1 className="mt-0.5 font-[family-name:var(--font-serif)] text-4xl text-[#181715]">
            Daily Matchday Breakdown
          </h1>
          <p className="mt-1 text-sm text-[#5c574f]">
            Inspect Pomodoro vs. Stopwatch net focus hours, daily ranking
            points, Hat-Trick bonuses, and Top-2 streaks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label
            htmlFor="matchday-season-select"
            className="font-mono text-xs text-[#5c574f]"
          >
            Season:
          </label>
          <select
            id="matchday-season-select"
            value={selectedSeason.id}
            onChange={(e) => handleSelectSeason(e.target.value)}
            className="rounded-xl border border-[#d8d1c4] bg-[#faf8f3] px-3.5 py-2 font-mono text-xs text-[#181715] focus:border-[#c84b24] focus:outline-none"
          >
            {seasonOptions.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 7-Day Matchday Selector Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {selectedSeason.matchdays.map((day) => {
          const active = currentMatchday?.dateKey === day.dateKey;
          return (
            <PaperTiltCard
              key={day.dateKey}
              maxTilt={5}
              disableTilt={day.isFuture}
              spotColor="rgba(200, 75, 36, 0.65)"
              className={cn(
                "rounded-xl",
                active
                  ? "border-[#181715] bg-[#181715] text-[#faf8f3]"
                  : day.isFuture
                  ? "border-[#e6e0d4] bg-[#f3efe6] opacity-65"
                  : "border-[#d8d1c4] bg-[#faf8f3]"
              )}
            >
              <button
                type="button"
                onClick={() => setSelectedDateKey(day.dateKey)}
                className="flex w-full flex-col items-start p-3 text-left"
              >
                <div className="flex w-full items-center justify-between font-mono text-[10px] uppercase">
                  <span className={active ? "text-[#d6d3d1]" : "text-[#8a8377]"}>
                    Day {day.dayNumber}
                  </span>
                  {day.isToday &&
                    selectedSeason.id === payload.currentSeason.id && (
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[9px] font-bold",
                        active
                          ? "bg-[#c84b24] text-[#faf8f3]"
                          : "bg-[#ecfdf3] text-[#15803d]"
                      )}
                    >
                      TODAY
                    </span>
                  )}
                  {day.isFuture && (
                    <span className="text-[9px] text-[#8a8377]">UPCOMING</span>
                  )}
                </div>
                <span
                  className={cn(
                    "mt-1.5 text-xs font-bold",
                    active ? "text-[#faf8f3]" : "text-[#181715]"
                  )}
                >
                  {day.label}
                </span>
              </button>
            </PaperTiltCard>
          );
        })}
      </div>

      {/* Selected Matchday Scoreboard */}
      {currentMatchday ? (
        <div className="paper-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d8d1c4] bg-[#ece7dc]/60 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <CalendarBlank size={18} weight="duotone" className="text-[#c84b24]" />
              <span className="font-[family-name:var(--font-serif)] text-2xl text-[#181715]">
                Day {currentMatchday.dayNumber} — {currentMatchday.label}
              </span>
            </div>
            <span className="font-mono text-xs text-[#5c574f]">
              {currentMatchday.isFuture
                ? "Scheduled future matchday"
                : `${currentMatchday.scores.length} contenders ranked`}
            </span>
          </div>

          {currentMatchday.isFuture ? (
            <div className="p-10 text-center text-sm text-[#5c574f]">
              This matchday has not started yet. Live TickTick focus logs will
              populate automatically once the day begins.
            </div>
          ) : (
            <div className="divide-y divide-[#e6e0d4]">
              {currentMatchday.scores.map((score) => {
                const total = Math.max(1, score.netFocusSeconds);
                const pomoPct = Math.round(
                  (score.pomodoroSeconds / total) * 100
                );

                return (
                  <div
                    key={score.playerId}
                    className="grid grid-cols-1 items-center gap-4 px-5 py-4 md:grid-cols-12"
                  >
                    <div className="flex items-center gap-3 md:col-span-4">
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold",
                          score.dailyRank === 1 && score.netFocusSeconds > 0
                            ? "border-[#b58105]/45 bg-[#fef7e0] text-[#9c6f00]"
                            : score.dailyRank === currentMatchday.scores.length
                            ? "border-[#be123c]/35 bg-[#ffe4e6] text-[#be123c]"
                            : "border-[#d8d1c4] bg-[#ece7dc] text-[#5c574f]"
                        )}
                      >
                        {score.dailyRank === 1 && score.netFocusSeconds > 0 ? (
                          <Crown size={16} weight="fill" />
                        ) : (
                          `#${score.dailyRank}`
                        )}
                      </span>

                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-bold text-[#181715]"
                        style={{
                          backgroundColor: `${score.color}22`,
                          borderColor: `${score.color}65`,
                        }}
                      >
                        {score.initials}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#181715]">
                          {score.playerName}
                        </p>
                        <p className="font-mono text-[11px] text-[#5c574f]">
                          {formatDecimalHours(score.netFocusSeconds)} net hrs
                        </p>
                      </div>
                    </div>

                    {/* Pomodoro vs Stopwatch Visual Ratio */}
                    <div className="space-y-1.5 md:col-span-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-[#5c574f]">
                        <span className="inline-flex items-center gap-1.5">
                          <Timer size={13} className="text-[#c84b24]" />
                          Pomo: {formatHoursMinutes(score.pomodoroSeconds)}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-[#15803d]" />
                          Timing: {formatHoursMinutes(score.timingSeconds)}
                        </span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[#e3ddd0]">
                        <div
                          className="h-full bg-[#c84b24]"
                          style={{
                            width: `${score.netFocusSeconds > 0 ? pomoPct : 0}%`,
                          }}
                        />
                        <div
                          className="h-full bg-[#15803d]"
                          style={{
                            width: `${
                              score.netFocusSeconds > 0 ? 100 - pomoPct : 0
                            }%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Points Breakdown */}
                    <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-4 md:justify-end">
                      <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                        <span className="rounded-md border border-[#d8d1c4] bg-[#ece7dc] px-2 py-0.5 text-[#5c574f]">
                          Rank +{score.basePoints}
                        </span>
                        {score.hatTrickUnlocked && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#c84b24]/30 bg-[#fff0eb] px-2 py-0.5 text-[#c84b24]">
                            <Lightning size={11} weight="fill" />
                            +2
                          </span>
                        )}
                        {score.streakUnlocked && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#15803d]/30 bg-[#ecfdf3] px-2 py-0.5 text-[#15803d]">
                            <Flame size={11} weight="fill" />
                            {score.streakDays}D +2
                          </span>
                        )}
                      </div>

                      <div className="rounded-lg border border-[#b58105]/40 bg-[#fef7e0] px-3 py-1 font-mono text-sm font-bold text-[#9c6f00]">
                        {score.totalPoints}{" "}
                        {score.totalPoints === 1 ? "pt" : "pts"}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}
