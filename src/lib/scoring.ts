import {
  addDaysToDateKey,
  formatFriendlyDate,
  HAT_TRICK_SECONDS,
} from "./dates";
import type {
  DailyMatchday,
  DailyPlayerScore,
  LeagueSettings,
  PlayerRecord,
  PublicPlayer,
  TableZone,
  WeeklyStandingRow,
} from "./types";

export interface RawFocusCell {
  pomodoroSeconds: number;
  timingSeconds: number;
  netFocusSeconds: number;
}

/**
 * Dynamic N-Player Daily Ranking Formula:
 * - Last place (r = N): 0 pts
 * - Middle ranks (2 <= r <= N-1): 2 * (N - r) - 1 pts
 * - 1st place (r = 1): (2nd place points) + 3 pts
 * Zero-hour guard: players with 0 focus seconds receive 0 pts.
 */
export function computeAutoScaleRankPoints(
  totalPlayers: number,
  rank: number
): number {
  if (totalPlayers < 2 || rank < 1 || rank > totalPlayers) return 0;
  if (rank === totalPlayers) return 0;
  if (rank === 1) {
    const secondPlacePoints =
      totalPlayers === 2 ? 0 : 2 * (totalPlayers - 2) - 1;
    return secondPlacePoints + 3;
  }
  return 2 * (totalPlayers - rank) - 1;
}

export function getAutoScaleTable(totalPlayers: number): number[] {
  return Array.from({ length: Math.max(0, totalPlayers) }, (_, idx) =>
    computeAutoScaleRankPoints(totalPlayers, idx + 1)
  );
}

export function getBasePointsForRank(
  totalPlayers: number,
  rank: number,
  netFocusSeconds: number,
  settings: Pick<LeagueSettings, "scoringMode" | "customPoints">
): number {
  if (netFocusSeconds <= 0) return 0;
  if (settings.scoringMode === "custom") {
    return Math.max(0, Number(settings.customPoints[rank - 1] ?? 0));
  }
  return computeAutoScaleRankPoints(totalPlayers, rank);
}

export function classifyTableZone(
  rank: number,
  totalPlayers: number
): TableZone {
  if (rank === 1) return "champion";
  if (totalPlayers >= 2 && rank === totalPlayers) return "relegation";
  if (rank <= 3) return "podium";
  return "mid";
}

export function maskToken(token: string | null): string | null {
  if (!token) return null;
  const trimmed = token.trim();
  if (trimmed.length <= 4) return "••••";
  return `••••${trimmed.slice(-4)}`;
}

export function toPublicPlayer(player: PlayerRecord): PublicPlayer {
  return {
    id: player.id,
    name: player.name,
    initials: player.initials,
    color: player.color,
    hasToken: Boolean(player.ticktickToken && player.ticktickToken.trim()),
    tokenPreview: maskToken(player.ticktickToken),
    tokenStatus: player.tokenStatus,
    tokenError: player.tokenError,
    allTimeTrophies: player.allTimeTrophies,
    careerFocusSeconds: player.careerFocusSeconds,
    careerHatTricks: player.careerHatTricks,
    active: player.active,
    createdAt: player.createdAt,
  };
}

/**
 * Computes daily rankings, tie-shares, Hat-Trick bonuses (> 6.0h),
 * and consecutive 3-day Top-2 Win Streak bonuses (+2 pts) across a 7-day season.
 */
export function buildSeasonScoring(params: {
  seasonDateKeys: string[];
  todayDateKey: string;
  players: PlayerRecord[];
  rawDailyFocus: Record<string, RawFocusCell>;
  settings: LeagueSettings;
  forceAllDaysEvaluated?: boolean;
}): {
  matchdays: DailyMatchday[];
  standings: WeeklyStandingRow[];
} {
  const {
    seasonDateKeys,
    todayDateKey,
    players,
    rawDailyFocus,
    settings,
    forceAllDaysEvaluated = false,
  } = params;

  const activePlayers = players.filter((p) => p.active);
  const n = activePlayers.length;

  // Include 2 lookback days prior to Day 1 so 3-day streaks bridge across week boundaries cleanly.
  const firstDay = seasonDateKeys[0];
  const lookbackKeys = [
    addDaysToDateKey(firstDay, -2),
    addDaysToDateKey(firstDay, -1),
  ];
  const evaluationKeys = [...lookbackKeys, ...seasonDateKeys];

  const runningStreaks: Record<string, number> = {};
  for (const p of activePlayers) {
    runningStreaks[p.id] = 0;
  }

  const matchdays: DailyMatchday[] = [];

  for (const dateKey of evaluationKeys) {
    const isLookback = lookbackKeys.includes(dateKey);
    const isFuture = !forceAllDaysEvaluated && dateKey > todayDateKey;

    if (isFuture) {
      const seasonDayIdx = seasonDateKeys.indexOf(dateKey);
      if (!isLookback && seasonDayIdx >= 0) {
        matchdays.push({
          dateKey,
          dayNumber: seasonDayIdx + 1,
          label: formatFriendlyDate(dateKey),
          isFuture: true,
          isToday: dateKey === todayDateKey,
          scores: activePlayers.map((p, idx) => ({
            dateKey,
            playerId: p.id,
            playerName: p.name,
            initials: p.initials,
            color: p.color,
            pomodoroSeconds: 0,
            timingSeconds: 0,
            netFocusSeconds: 0,
            dailyRank: idx + 1,
            basePoints: 0,
            hatTrickBonus: 0,
            streakBonus: 0,
            streakDays: runningStreaks[p.id] ?? 0,
            totalPoints: 0,
            hatTrickUnlocked: false,
            streakUnlocked: false,
          })),
        });
      }
      continue;
    }

    // Gather raw focus for each active player on dateKey
    const entries = activePlayers.map((p) => {
      const cell = rawDailyFocus[`${dateKey}::${p.id}`];
      const pomodoroSeconds = Math.max(0, Math.round(cell?.pomodoroSeconds ?? 0));
      const timingSeconds = Math.max(0, Math.round(cell?.timingSeconds ?? 0));
      const netFocusSeconds = Math.max(
        0,
        Math.round(cell?.netFocusSeconds ?? pomodoroSeconds + timingSeconds)
      );
      return {
        player: p,
        pomodoroSeconds,
        timingSeconds,
        netFocusSeconds,
      };
    });

    // Sort descending by netFocusSeconds, then alphabetically for determinism
    entries.sort((a, b) => {
      if (b.netFocusSeconds !== a.netFocusSeconds) {
        return b.netFocusSeconds - a.netFocusSeconds;
      }
      return a.player.name.localeCompare(b.player.name);
    });

    // Standard competition ranking (1, 1, 3, 4) with clean tie sharing
    const ranked: DailyPlayerScore[] = [];
    for (let i = 0; i < entries.length; i++) {
      const curr = entries[i];
      const prev = i > 0 ? entries[i - 1] : null;
      const dailyRank =
        prev && curr.netFocusSeconds === prev.netFocusSeconds
          ? ranked[i - 1].dailyRank
          : i + 1;

      const qualifiedTop2 =
        curr.netFocusSeconds > 0 && (dailyRank === 1 || dailyRank === 2);

      const nextStreak = qualifiedTop2
        ? (runningStreaks[curr.player.id] ?? 0) + 1
        : 0;

      // Only advance running streak state on lookback days that actually had focus activity
      // (so a fresh league with no prior history doesn't clear anything unexpectedly, it's already 0).
      runningStreaks[curr.player.id] = nextStreak;

      const basePoints = getBasePointsForRank(
        n,
        dailyRank,
        curr.netFocusSeconds,
        settings
      );
      const hatTrickUnlocked = curr.netFocusSeconds > HAT_TRICK_SECONDS;
      const hatTrickBonus = hatTrickUnlocked ? 2 : 0;
      const streakUnlocked = nextStreak >= 3;
      const streakBonus = streakUnlocked ? 2 : 0;

      ranked.push({
        dateKey,
        playerId: curr.player.id,
        playerName: curr.player.name,
        initials: curr.player.initials,
        color: curr.player.color,
        pomodoroSeconds: curr.pomodoroSeconds,
        timingSeconds: curr.timingSeconds,
        netFocusSeconds: curr.netFocusSeconds,
        dailyRank,
        basePoints,
        hatTrickBonus,
        streakBonus,
        streakDays: nextStreak,
        totalPoints: basePoints + hatTrickBonus + streakBonus,
        hatTrickUnlocked,
        streakUnlocked,
      });
    }

    if (!isLookback) {
      const seasonDayIdx = seasonDateKeys.indexOf(dateKey);
      matchdays.push({
        dateKey,
        dayNumber: seasonDayIdx + 1,
        label: formatFriendlyDate(dateKey),
        isFuture: false,
        isToday: dateKey === todayDateKey,
        scores: ranked,
      });
    }
  }

  // Aggregate into Weekly Standings
  const todayMatchday =
    matchdays.find((d) => d.dateKey === todayDateKey) ??
    [...matchdays].reverse().find((d) => !d.isFuture) ??
    matchdays[0];

  const standingsDraft = activePlayers.map((player) => {
    let weeklyPoints = 0;
    let weeklyFocusSeconds = 0;
    let weeklyHatTricks = 0;
    const dailyPointsSeries: {
      dateKey: string;
      points: number;
      focusSeconds: number;
    }[] = [];

    let latestStreak = 0;
    for (const day of matchdays) {
      const found = day.scores.find((s) => s.playerId === player.id);
      if (!day.isFuture && found) {
        weeklyPoints += found.totalPoints;
        weeklyFocusSeconds += found.netFocusSeconds;
        if (found.hatTrickUnlocked) weeklyHatTricks += 1;
        latestStreak = found.streakDays;
        dailyPointsSeries.push({
          dateKey: day.dateKey,
          points: found.totalPoints,
          focusSeconds: found.netFocusSeconds,
        });
      } else {
        dailyPointsSeries.push({
          dateKey: day.dateKey,
          points: 0,
          focusSeconds: 0,
        });
      }
    }

    const todayScore = todayMatchday?.scores.find(
      (s) => s.playerId === player.id
    );

    const todayFocusSeconds = todayScore?.netFocusSeconds ?? 0;

    return {
      player,
      weeklyPoints,
      weeklyFocusSeconds,
      todayFocusSeconds,
      todayPomodoroSeconds: todayScore?.pomodoroSeconds ?? 0,
      todayTimingSeconds: todayScore?.timingSeconds ?? 0,
      todayRank: todayScore?.dailyRank ?? n,
      todayPoints: todayScore?.totalPoints ?? 0,
      todayHatTrick: todayScore?.hatTrickUnlocked ?? false,
      todayStreakBonus: todayScore?.streakUnlocked ?? false,
      currentTop2Streak: latestStreak,
      hatTrickProgress: Math.min(1, todayFocusSeconds / HAT_TRICK_SECONDS),
      weeklyHatTricks,
      dailyPointsSeries,
    };
  });

  // Sort Weekly Standings: Highest points DESC -> Highest weekly net focus hours DESC -> Trophies DESC -> Name ASC
  standingsDraft.sort((a, b) => {
    if (b.weeklyPoints !== a.weeklyPoints) {
      return b.weeklyPoints - a.weeklyPoints;
    }
    if (b.weeklyFocusSeconds !== a.weeklyFocusSeconds) {
      return b.weeklyFocusSeconds - a.weeklyFocusSeconds;
    }
    if (b.player.allTimeTrophies !== a.player.allTimeTrophies) {
      return b.player.allTimeTrophies - a.player.allTimeTrophies;
    }
    return a.player.name.localeCompare(b.player.name);
  });

  const standings: WeeklyStandingRow[] = standingsDraft.map((item, idx) => {
    const rank = idx + 1;
    return {
      rank,
      zone: classifyTableZone(rank, standingsDraft.length),
      playerId: item.player.id,
      name: item.player.name,
      initials: item.player.initials,
      color: item.player.color,
      allTimeTrophies: item.player.allTimeTrophies,
      isReigningChampion: settings.reigningChampionId === item.player.id,
      tokenStatus: item.player.tokenStatus,
      tokenError: item.player.tokenError,
      weeklyPoints: item.weeklyPoints,
      weeklyFocusSeconds: item.weeklyFocusSeconds,
      todayFocusSeconds: item.todayFocusSeconds,
      todayPomodoroSeconds: item.todayPomodoroSeconds,
      todayTimingSeconds: item.todayTimingSeconds,
      todayRank: item.todayRank,
      todayPoints: item.todayPoints,
      todayHatTrick: item.todayHatTrick,
      todayStreakBonus: item.todayStreakBonus,
      currentTop2Streak: item.currentTop2Streak,
      hatTrickProgress: item.hatTrickProgress,
      weeklyHatTricks: item.weeklyHatTricks,
      dailyPointsSeries: item.dailyPointsSeries,
    };
  });

  return { matchdays, standings };
}
