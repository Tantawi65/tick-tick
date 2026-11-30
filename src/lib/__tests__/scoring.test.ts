import { describe, expect, it } from "vitest";
import {
  buildSeasonScoring,
  classifyTableZone,
  computeAutoScaleRankPoints,
  getAutoScaleTable,
} from "../scoring";
import {
  formatTickTickTimestamp,
  getSeasonDateKeys,
  HAT_TRICK_SECONDS,
  splitWindowUnder30Days,
} from "../dates";
import type { LeagueSettings, PlayerRecord } from "../types";

const makePlayer = (
  id: string,
  name: string,
  trophies = 0
): PlayerRecord => ({
  id,
  name,
  initials: name.slice(0, 2).toUpperCase(),
  color: "#D4AF37",
  ticktickToken: null,
  tokenStatus: "demo",
  tokenError: null,
  allTimeTrophies: trophies,
  careerFocusSeconds: 0,
  careerHatTricks: 0,
  active: true,
  createdAt: "2026-11-01T00:00:00.000Z",
});

const baseSettings: LeagueSettings = {
  id: "default",
  leagueName: "Study League",
  weekStartDay: 1,
  timezone: "Africa/Cairo",
  scoringMode: "auto",
  customPoints: [10, 6, 4, 2, 0],
  demoMode: true,
  reigningChampionId: null,
  lastSyncedAt: null,
  updatedAt: "2026-11-23T00:00:00.000Z",
};

describe("Dynamic N-Player Scoring Engine", () => {
  it("matches exact auto-scale point tables for N=2, 3, 4, 5, 6", () => {
    expect(getAutoScaleTable(2)).toEqual([3, 0]);
    expect(getAutoScaleTable(3)).toEqual([4, 1, 0]);
    expect(getAutoScaleTable(4)).toEqual([6, 3, 1, 0]);
    expect(getAutoScaleTable(5)).toEqual([8, 5, 3, 1, 0]);
    expect(getAutoScaleTable(6)).toEqual([10, 7, 5, 3, 1, 0]);
    expect(computeAutoScaleRankPoints(5, 5)).toBe(0);
  });

  it("classifies dynamic table zones cleanly for N=2, 3, 5", () => {
    expect(classifyTableZone(1, 2)).toBe("champion");
    expect(classifyTableZone(2, 2)).toBe("relegation");

    expect(classifyTableZone(1, 3)).toBe("champion");
    expect(classifyTableZone(2, 3)).toBe("podium");
    expect(classifyTableZone(3, 3)).toBe("relegation");

    expect(classifyTableZone(4, 5)).toBe("mid");
    expect(classifyTableZone(5, 5)).toBe("relegation");
  });

  it("shares rank points cleanly on ties and keeps 0h at 0 pts", () => {
    const players = [
      makePlayer("p1", "Omar"),
      makePlayer("p2", "Ziad"),
      makePlayer("p3", "Salma"),
      makePlayer("p4", "Nourhan"),
    ];
    const seasonDays = getSeasonDateKeys("2026-11-23");
    const rawDailyFocus = {
      "2026-11-23::p1": {
        pomodoroSeconds: 18000,
        timingSeconds: 0,
        netFocusSeconds: 18000,
      },
      "2026-11-23::p2": {
        pomodoroSeconds: 18000,
        timingSeconds: 0,
        netFocusSeconds: 18000,
      },
      "2026-11-23::p3": {
        pomodoroSeconds: 7200,
        timingSeconds: 0,
        netFocusSeconds: 7200,
      },
      "2026-11-23::p4": {
        pomodoroSeconds: 0,
        timingSeconds: 0,
        netFocusSeconds: 0,
      },
    };

    const { matchdays } = buildSeasonScoring({
      seasonDateKeys: seasonDays,
      todayDateKey: "2026-11-23",
      players,
      rawDailyFocus,
      settings: baseSettings,
    });

    const day1 = matchdays[0].scores;
    const omar = day1.find((s) => s.playerId === "p1")!;
    const ziad = day1.find((s) => s.playerId === "p2")!;
    const salma = day1.find((s) => s.playerId === "p3")!;
    const nourhan = day1.find((s) => s.playerId === "p4")!;

    expect(omar.dailyRank).toBe(1);
    expect(ziad.dailyRank).toBe(1);
    expect(omar.basePoints).toBe(6);
    expect(ziad.basePoints).toBe(6);
    expect(salma.dailyRank).toBe(3);
    expect(salma.basePoints).toBe(1);
    expect(nourhan.dailyRank).toBe(4);
    expect(nourhan.basePoints).toBe(0);
  });

  it("awards stackable Hat-Trick (>6.0h) and 3-day Top-2 Win Streak bonuses", () => {
    const players = [
      makePlayer("p1", "Omar"),
      makePlayer("p2", "Ziad"),
      makePlayer("p3", "Salma"),
    ];
    const seasonDays = getSeasonDateKeys("2026-11-23");
    const rawDailyFocus: Record<
      string,
      { pomodoroSeconds: number; timingSeconds: number; netFocusSeconds: number }
    > = {
      // Day 1: Omar > 6h (Hat-Trick +2, 1st +4 = 6), Ziad = 6h exact (no Hat-Trick, 2nd +1 = 1)
      "2026-11-23::p1": {
        pomodoroSeconds: HAT_TRICK_SECONDS + 60,
        timingSeconds: 0,
        netFocusSeconds: HAT_TRICK_SECONDS + 60,
      },
      "2026-11-23::p2": {
        pomodoroSeconds: HAT_TRICK_SECONDS,
        timingSeconds: 0,
        netFocusSeconds: HAT_TRICK_SECONDS,
      },
      "2026-11-23::p3": {
        pomodoroSeconds: 3600,
        timingSeconds: 0,
        netFocusSeconds: 3600,
      },
      // Day 2: Omar 1st (+4), Ziad 2nd (+1)
      "2026-11-24::p1": {
        pomodoroSeconds: 14400,
        timingSeconds: 0,
        netFocusSeconds: 14400,
      },
      "2026-11-24::p2": {
        pomodoroSeconds: 10800,
        timingSeconds: 0,
        netFocusSeconds: 10800,
      },
      "2026-11-24::p3": {
        pomodoroSeconds: 1800,
        timingSeconds: 0,
        netFocusSeconds: 1800,
      },
      // Day 3: Omar 2nd (>6h -> Hat-Trick +2, 2nd +1, Streak +2 = 5), Ziad 1st (Streak +2, 1st +4 = 6)
      "2026-11-25::p1": {
        pomodoroSeconds: HAT_TRICK_SECONDS + 120,
        timingSeconds: 0,
        netFocusSeconds: HAT_TRICK_SECONDS + 120,
      },
      "2026-11-25::p2": {
        pomodoroSeconds: HAT_TRICK_SECONDS + 600,
        timingSeconds: 0,
        netFocusSeconds: HAT_TRICK_SECONDS + 600,
      },
      "2026-11-25::p3": {
        pomodoroSeconds: 3600,
        timingSeconds: 0,
        netFocusSeconds: 3600,
      },
    };

    const { matchdays, standings } = buildSeasonScoring({
      seasonDateKeys: seasonDays,
      todayDateKey: "2026-11-25",
      players,
      rawDailyFocus,
      settings: baseSettings,
    });

    const d1Omar = matchdays[0].scores.find((s) => s.playerId === "p1")!;
    const d1Ziad = matchdays[0].scores.find((s) => s.playerId === "p2")!;
    expect(d1Omar.hatTrickBonus).toBe(2);
    expect(d1Ziad.hatTrickBonus).toBe(0); // exact 6.0h does not exceed 6.0h

    const d3Omar = matchdays[2].scores.find((s) => s.playerId === "p1")!;
    expect(d3Omar.basePoints).toBe(1);
    expect(d3Omar.hatTrickBonus).toBe(2);
    expect(d3Omar.streakBonus).toBe(2);
    expect(d3Omar.totalPoints).toBe(5);
    expect(standings[0].playerId).toBe("p1");
    expect(standings[0].weeklyPoints).toBe(6 + 4 + 5);
  });

  it("supports custom rank point overrides", () => {
    const players = [makePlayer("p1", "Omar"), makePlayer("p2", "Ziad")];
    const seasonDays = getSeasonDateKeys("2026-11-23");
    const { matchdays } = buildSeasonScoring({
      seasonDateKeys: seasonDays,
      todayDateKey: "2026-11-23",
      players,
      rawDailyFocus: {
        "2026-11-23::p1": {
          pomodoroSeconds: 7200,
          timingSeconds: 0,
          netFocusSeconds: 7200,
        },
        "2026-11-23::p2": {
          pomodoroSeconds: 3600,
          timingSeconds: 0,
          netFocusSeconds: 3600,
        },
      },
      settings: {
        ...baseSettings,
        scoringMode: "custom",
        customPoints: [12, 4],
      },
    });

    expect(matchdays[0].scores[0].basePoints).toBe(12);
    expect(matchdays[0].scores[1].basePoints).toBe(4);
  });

  it("resets all streaks and bonuses to 0 at the start of every new week", () => {
    const players = [makePlayer("p1", "Omar"), makePlayer("p2", "Ziad")];
    const seasonDays = getSeasonDateKeys("2026-11-23");
    const { matchdays } = buildSeasonScoring({
      seasonDateKeys: seasonDays,
      todayDateKey: "2026-11-23",
      players,
      rawDailyFocus: {
        // Prior week Days 6 & 7 wins must NOT carry over into the new week
        "2026-11-21::p1": { pomodoroSeconds: 18000, timingSeconds: 0, netFocusSeconds: 18000 },
        "2026-11-22::p1": { pomodoroSeconds: 18000, timingSeconds: 0, netFocusSeconds: 18000 },
        // New week Day 1 win starts at streakDays = 1, streakBonus = 0
        "2026-11-23::p1": { pomodoroSeconds: 10800, timingSeconds: 0, netFocusSeconds: 10800 },
        "2026-11-23::p2": { pomodoroSeconds: 3600, timingSeconds: 0, netFocusSeconds: 3600 },
      },
      settings: baseSettings,
    });

    const d1Omar = matchdays[0].scores.find((s) => s.playerId === "p1")!;
    expect(d1Omar.streakDays).toBe(1);
    expect(d1Omar.streakBonus).toBe(0);
    expect(d1Omar.streakUnlocked).toBe(false);
    expect(d1Omar.totalPoints).toBe(3); // 2-player 1st place base only
  });
});

describe("TickTick Date & Window Helpers", () => {
  it("formats TickTick ISO timestamps with timezone offset without colon", () => {
    const utcInstant = new Date("2026-11-27T10:00:00Z");
    const formatted = formatTickTickTimestamp(utcInstant, "Africa/Cairo");
    expect(formatted).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/);
  });

  it("splits windows into chunks strictly below 30 days", () => {
    const from = new Date("2026-01-01T00:00:00Z");
    const to = new Date("2026-03-15T00:00:00Z");
    const chunks = splitWindowUnder30Days(from, to);
    expect(chunks.length).toBeGreaterThan(2);
    for (const c of chunks) {
      const spanDays = (c.to.getTime() - c.from.getTime()) / 86_400_000;
      expect(spanDays).toBeLessThanOrEqual(28);
    }
  });
});
