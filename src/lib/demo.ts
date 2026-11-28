import {
  addDaysToDateKey,
  getSeasonDateKeys,
  getSeasonStartDateKey,
  getZonedParts,
  zonedMidnightToUtcDate,
} from "./dates";
import { buildSeasonScoring } from "./scoring";
import type {
  LeagueDatabase,
  LeagueSettings,
  PlayerRecord,
  SeasonArchive,
} from "./types";

const DEMO_ROSTER: Omit<
  PlayerRecord,
  "ticktickToken" | "tokenStatus" | "tokenError" | "createdAt"
>[] = [
  {
    id: "demo-omar",
    name: "Omar El-Mansy",
    initials: "OM",
    color: "#D4AF37",
    allTimeTrophies: 2,
    careerFocusSeconds: 184_200,
    careerHatTricks: 6,
    active: true,
  },
  {
    id: "demo-ziad",
    name: "Ziad Farouk",
    initials: "ZF",
    color: "#10B981",
    allTimeTrophies: 1,
    careerFocusSeconds: 171_400,
    careerHatTricks: 4,
    active: true,
  },
  {
    id: "demo-salma",
    name: "Salma Nabil",
    initials: "SN",
    color: "#38BDF8",
    allTimeTrophies: 1,
    careerFocusSeconds: 162_900,
    careerHatTricks: 3,
    active: true,
  },
  {
    id: "demo-youssef",
    name: "Youssef Karim",
    initials: "YK",
    color: "#F59E0B",
    allTimeTrophies: 0,
    careerFocusSeconds: 129_600,
    careerHatTricks: 1,
    active: true,
  },
  {
    id: "demo-nourhan",
    name: "Nourhan Adel",
    initials: "NA",
    color: "#FB7185",
    allTimeTrophies: 0,
    careerFocusSeconds: 108_300,
    careerHatTricks: 0,
    active: true,
  },
];

function deterministicRatio(seed: string): number {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return ((hash >>> 0) % 1000) / 1000;
}

function generateMockDayCell(
  dateKey: string,
  playerId: string,
  biasHours: number,
  nowIso: string
) {
  const r = deterministicRatio(`${dateKey}::${playerId}`);
  const totalHours = Math.max(1.4, biasHours + (r - 0.35) * 3.4);
  const totalSec = Math.round(totalHours * 3600);
  const pomoRatio = 0.45 + deterministicRatio(`${playerId}-pomo-${dateKey}`) * 0.35;
  const pomodoroSeconds = Math.round(totalSec * pomoRatio);
  const timingSeconds = Math.max(0, totalSec - pomodoroSeconds);
  return {
    dateKey,
    playerId,
    pomodoroSeconds,
    timingSeconds,
    netFocusSeconds: pomodoroSeconds + timingSeconds,
    updatedAt: nowIso,
  };
}

export function createEmptyRealDatabase(
  now = new Date(),
  overrides?: Partial<Pick<LeagueSettings, "weekStartDay" | "timezone" | "leagueName">>
): LeagueDatabase {
  const weekStartDay = overrides?.weekStartDay ?? 1;
  const timezone = overrides?.timezone ?? "Africa/Cairo";
  const leagueName = overrides?.leagueName ?? "Study League";
  const nowIso = now.toISOString();

  const currentStartsDate = getSeasonStartDateKey(now, weekStartDay, timezone);
  const endsDate = addDaysToDateKey(currentStartsDate, 6);
  const startsAt = zonedMidnightToUtcDate(currentStartsDate, timezone).toISOString();
  const endsAt = zonedMidnightToUtcDate(
    addDaysToDateKey(currentStartsDate, 7),
    timezone
  ).toISOString();

  return {
    settings: {
      id: "default",
      leagueName,
      weekStartDay,
      timezone,
      scoringMode: "auto",
      customPoints: [8, 5, 3, 1, 0],
      demoMode: false,
      reigningChampionId: null,
      lastSyncedAt: null,
      updatedAt: nowIso,
    },
    players: [],
    seasons: [
      {
        id: `season-week-1-${currentStartsDate}`,
        weekNumber: 1,
        startsDate: currentStartsDate,
        endsDate,
        startsAt,
        endsAt,
        status: "active",
        championPlayerId: null,
        championName: null,
        championColor: null,
        winningPoints: 0,
        winningFocusSeconds: 0,
        finalizedStandings: [],
        dailyBreakdown: [],
      },
    ],
    rawDailyFocus: {},
    demoTickOffsetSeconds: {},
  };
}

export function createInitialDemoDatabase(
  now = new Date(),
  overrides?: Partial<Pick<LeagueSettings, "weekStartDay" | "timezone" | "leagueName">>
): LeagueDatabase {
  const weekStartDay = overrides?.weekStartDay ?? 1; // Monday default (configurable)
  const timezone = overrides?.timezone ?? "Africa/Cairo";
  const leagueName = overrides?.leagueName ?? "Study League";
  const nowIso = now.toISOString();
  const todayKey = getZonedParts(now, timezone).dateKey;

  const currentStartsDate = getSeasonStartDateKey(now, weekStartDay, timezone);
  const week2StartsDate = addDaysToDateKey(currentStartsDate, -7);
  const week1StartsDate = addDaysToDateKey(currentStartsDate, -14);

  const settings: LeagueSettings = {
    id: "default",
    leagueName,
    weekStartDay,
    timezone,
    scoringMode: "auto",
    customPoints: [8, 5, 3, 1, 0],
    demoMode: true,
    reigningChampionId: "demo-omar",
    lastSyncedAt: nowIso,
    updatedAt: nowIso,
  };

  const players: PlayerRecord[] = DEMO_ROSTER.map((p) => ({
    ...p,
    ticktickToken: null,
    tokenStatus: "demo",
    tokenError: null,
    createdAt: nowIso,
  }));

  const rawDailyFocus: LeagueDatabase["rawDailyFocus"] = {};

  const biasByPlayer: Record<string, number[]> = {
    "demo-omar": [5.8, 6.4, 5.2, 6.3, 4.9, 5.7, 5.4],
    "demo-ziad": [5.4, 5.9, 6.2, 4.8, 5.6, 5.1, 5.8],
    "demo-salma": [4.9, 5.1, 5.8, 6.5, 5.2, 4.4, 4.7],
    "demo-youssef": [3.8, 4.2, 3.6, 4.9, 6.2, 3.9, 4.1],
    "demo-nourhan": [2.7, 3.1, 3.5, 2.9, 3.4, 4.2, 3.0],
  };

  // Populate Week 1, Week 2, and Week 3 (up to todayKey)
  const allSeasonStarts = [week1StartsDate, week2StartsDate, currentStartsDate];
  allSeasonStarts.forEach((startsDate, seasonIdx) => {
    const days = getSeasonDateKeys(startsDate);
    days.forEach((dateKey, dayIdx) => {
      if (dateKey > todayKey) return;
      for (const player of players) {
        const biasList = biasByPlayer[player.id] ?? [4, 4, 4, 4, 4, 4, 4];
        let baseBias = biasList[(dayIdx + seasonIdx * 2) % 7];
        // Make Week 2 slightly tighter race won by Omar, Week 1 won by Ziad
        if (seasonIdx === 0 && player.id === "demo-ziad") baseBias += 0.9;
        if (seasonIdx === 1 && player.id === "demo-omar") baseBias += 0.85;
        // On today (live race), scale partially by time-of-day unless late evening
        const cell = generateMockDayCell(dateKey, player.id, baseBias, nowIso);
        if (dateKey === todayKey) {
          // Make today's live race tight around 3h-5.85h so Hat-Trick threshold is exciting!
          const liveTargets: Record<string, number> = {
            "demo-omar": Math.round(5.65 * 3600),
            "demo-ziad": Math.round(5.82 * 3600),
            "demo-salma": Math.round(4.95 * 3600),
            "demo-youssef": Math.round(4.15 * 3600),
            "demo-nourhan": Math.round(2.9 * 3600),
          };
          const target = liveTargets[player.id] ?? cell.netFocusSeconds;
          cell.pomodoroSeconds = Math.round(target * 0.65);
          cell.timingSeconds = target - cell.pomodoroSeconds;
          cell.netFocusSeconds = target;
        }
        rawDailyFocus[`${dateKey}::${player.id}`] = cell;
      }
    });
  });

  // Build finalized Week 1 & Week 2 archives accurately using the scoring engine
  const buildArchivedSeason = (
    weekNumber: number,
    startsDate: string,
    championOverrideId?: string
  ): SeasonArchive => {
    const endsDate = addDaysToDateKey(startsDate, 6);
    const startsAt = zonedMidnightToUtcDate(startsDate, timezone).toISOString();
    const endsAt = zonedMidnightToUtcDate(
      addDaysToDateKey(startsDate, 7),
      timezone
    ).toISOString();
    const dateKeys = getSeasonDateKeys(startsDate);
    const { matchdays, standings } = buildSeasonScoring({
      seasonDateKeys: dateKeys,
      todayDateKey: endsDate,
      players,
      rawDailyFocus,
      settings,
      forceAllDaysEvaluated: true,
    });

    const winner =
      standings.find((s) => s.playerId === championOverrideId) ?? standings[0];

    return {
      id: `season-week-${weekNumber}`,
      weekNumber,
      startsDate,
      endsDate,
      startsAt,
      endsAt,
      status: "completed",
      championPlayerId: winner?.playerId ?? null,
      championName: winner?.name ?? null,
      championColor: winner?.color ?? null,
      winningPoints: winner?.weeklyPoints ?? 0,
      winningFocusSeconds: winner?.weeklyFocusSeconds ?? 0,
      finalizedStandings: standings,
      dailyBreakdown: matchdays,
    };
  };

  const week1 = buildArchivedSeason(1, week1StartsDate);
  const week2 = buildArchivedSeason(2, week2StartsDate);

  // Sync player trophy counts cleanly with archived seasons + pre-existing league history
  const trophyCounts: Record<string, number> = {
    "demo-omar": 1, // 1 pre-archive title + Week 2
    "demo-ziad": 0,
    "demo-salma": 1,
    "demo-youssef": 0,
    "demo-nourhan": 0,
  };
  for (const s of [week1, week2]) {
    if (s.championPlayerId) {
      trophyCounts[s.championPlayerId] =
        (trophyCounts[s.championPlayerId] ?? 0) + 1;
    }
  }
  for (const p of players) {
    p.allTimeTrophies = trophyCounts[p.id] ?? 0;
  }
  settings.reigningChampionId = week2.championPlayerId;

  const week3EndsDate = addDaysToDateKey(currentStartsDate, 6);
  const week3: SeasonArchive = {
    id: "season-week-3",
    weekNumber: 3,
    startsDate: currentStartsDate,
    endsDate: week3EndsDate,
    startsAt: zonedMidnightToUtcDate(currentStartsDate, timezone).toISOString(),
    endsAt: zonedMidnightToUtcDate(
      addDaysToDateKey(currentStartsDate, 7),
      timezone
    ).toISOString(),
    status: "active",
    championPlayerId: null,
    championName: null,
    championColor: null,
    winningPoints: 0,
    winningFocusSeconds: 0,
    finalizedStandings: [],
    dailyBreakdown: [],
  };

  return {
    settings,
    players,
    seasons: [week1, week2, week3],
    rawDailyFocus,
    demoTickOffsetSeconds: {},
  };
}

/**
 * Advances active demo players' live focus clocks smoothly on each auto-poll
 * so live rank shifts, Hat-Trick crossings (>6h), and animated counters can be observed.
 */
export function advanceDemoFocusTicks(
  db: LeagueDatabase,
  todayKey: string,
  now: Date
): boolean {
  if (!db.settings.demoMode) return false;
  const lastMs = db.settings.lastSyncedAt
    ? new Date(db.settings.lastSyncedAt).getTime()
    : 0;
  const elapsedSec = (now.getTime() - lastMs) / 1000;
  if (elapsedSec < 8) return false;

  const activePlayers = db.players.filter((p) => p.active);
  const nowIso = now.toISOString();

  // Different pace multipliers per tick create realistic live overtakes
  const minuteBucket = Math.floor(now.getTime() / 20_000);
  activePlayers.forEach((player, idx) => {
    const key = `${todayKey}::${player.id}`;
    const existing = db.rawDailyFocus[key] ?? {
      dateKey: todayKey,
      playerId: player.id,
      pomodoroSeconds: 1800,
      timingSeconds: 900,
      netFocusSeconds: 2700,
      updatedAt: nowIso,
    };

    const pulse = ((minuteBucket + idx * 3) % 5) === 0 ? 480 : 195;
    const isTimingSession = (minuteBucket + idx) % 2 === 0;
    const nextPomo = isTimingSession
      ? existing.pomodoroSeconds
      : existing.pomodoroSeconds + pulse;
    const nextTiming = isTimingSession
      ? existing.timingSeconds + pulse
      : existing.timingSeconds;

    // Cap demo single day at 11.5h so numbers remain grounded
    const total = nextPomo + nextTiming;
    if (total <= 11.5 * 3600) {
      db.rawDailyFocus[key] = {
        dateKey: todayKey,
        playerId: player.id,
        pomodoroSeconds: nextPomo,
        timingSeconds: nextTiming,
        netFocusSeconds: total,
        updatedAt: nowIso,
      };
      player.careerFocusSeconds += pulse;
    }
  });

  return true;
}

export function populateDemoDaysForSeason(
  db: LeagueDatabase,
  season: SeasonArchive,
  now: Date
) {
  const nowIso = now.toISOString();
  const dateKeys = getSeasonDateKeys(season.startsDate);
  for (const dateKey of dateKeys) {
    for (const player of db.players.filter((p) => p.active)) {
      const key = `${dateKey}::${player.id}`;
      if (!db.rawDailyFocus[key]) {
        const bias =
          player.id === "demo-omar"
            ? 5.7
            : player.id === "demo-ziad"
            ? 5.5
            : player.id === "demo-salma"
            ? 5.1
            : player.id === "demo-youssef"
            ? 4.2
            : 3.3;
        db.rawDailyFocus[key] = generateMockDayCell(
          dateKey,
          player.id,
          bias,
          nowIso
        );
      }
    }
  }
}
