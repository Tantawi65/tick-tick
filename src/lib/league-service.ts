import {
  addDaysToDateKey,
  diffDaysBetweenDateKeys,
  getSeasonDateKeys,
  getSeasonStartDateKey,
  getZonedParts,
  isValidTimezone,
  zonedMidnightToUtcDate,
} from "./dates";
import {
  advanceDemoFocusTicks,
  createInitialDemoDatabase,
  populateDemoDaysForSeason,
} from "./demo";
import { buildSeasonScoring, toPublicPlayer } from "./scoring";
import {
  detectStorageBackend,
  readDatabase,
  withStorageLock,
  writeDatabase,
} from "./storage";
import { syncPlayerFromTickTick, testTickTickToken } from "./ticktick";
import type {
  LeagueDatabase,
  LeagueSettings,
  LiveLeaguePayload,
  PlayerRecord,
  SeasonArchive,
} from "./types";

const SERVER_SYNC_COOLDOWN_MS = 45_000;

const globalCelebration = globalThis as unknown as {
  __latestCelebration?: LiveLeaguePayload["celebrationEvent"];
};

function makeInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "PL";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();
}

function createNextSeason(
  weekNumber: number,
  startsDate: string,
  timeZone: string
): SeasonArchive {
  const endsDate = addDaysToDateKey(startsDate, 6);
  const startsAt = zonedMidnightToUtcDate(startsDate, timeZone).toISOString();
  const endsAt = zonedMidnightToUtcDate(
    addDaysToDateKey(startsDate, 7),
    timeZone
  ).toISOString();

  return {
    id: `season-week-${weekNumber}-${startsDate}`,
    weekNumber,
    startsDate,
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
  };
}

function finalizeSeason(
  db: LeagueDatabase,
  season: SeasonArchive
): LiveLeaguePayload["celebrationEvent"] | null {
  const seasonDateKeys = getSeasonDateKeys(season.startsDate);
  const { matchdays, standings } = buildSeasonScoring({
    seasonDateKeys,
    todayDateKey: season.endsDate,
    players: db.players,
    rawDailyFocus: db.rawDailyFocus,
    settings: db.settings,
    forceAllDaysEvaluated: true,
  });

  const winner = standings[0] ?? null;
  season.status = "completed";
  season.finalizedStandings = standings;
  season.dailyBreakdown = matchdays;

  if (winner) {
    season.championPlayerId = winner.playerId;
    season.championName = winner.name;
    season.championColor = winner.color;
    season.winningPoints = winner.weeklyPoints;
    season.winningFocusSeconds = winner.weeklyFocusSeconds;

    const champPlayer = db.players.find((p) => p.id === winner.playerId);
    if (champPlayer) {
      champPlayer.allTimeTrophies += 1;
      db.settings.reigningChampionId = champPlayer.id;
    }

    // Update career stats for every participant from this finalized week
    for (const row of standings) {
      const player = db.players.find((p) => p.id === row.playerId);
      if (player) {
        player.careerHatTricks += row.weeklyHatTricks;
      }
    }

    return {
      id: `cel-${season.id}-${Date.now()}`,
      type: "weekly_win",
      weekNumber: season.weekNumber,
      championName: winner.name,
      championColor: winner.color,
      winningPoints: winner.weeklyPoints,
    };
  }

  return null;
}

async function syncAllActivePlayersFromTickTick(
  db: LeagueDatabase,
  fromDate: Date,
  toDate: Date
): Promise<boolean> {
  const activePlayers = db.players.filter((p) => p.active);
  const results = await Promise.all(
    activePlayers.map((player) =>
      syncPlayerFromTickTick({
        player,
        fromDate,
        toDate,
        timeZone: db.settings.timezone,
      })
    )
  );

  let changed = false;
  const nowIso = toDate.toISOString();

  for (const res of results) {
    const player = db.players.find((p) => p.id === res.playerId);
    if (!player) continue;

    if (!player.ticktickToken) {
      player.tokenStatus = "none";
      player.tokenError = null;
      continue;
    }

    if (res.ok) {
      player.tokenStatus = "connected";
      player.tokenError = null;
      for (const [dateKey, totals] of Object.entries(res.dailyTotals)) {
        const key = `${dateKey}::${player.id}`;
        db.rawDailyFocus[key] = {
          dateKey,
          playerId: player.id,
          pomodoroSeconds: totals.pomodoroSeconds,
          timingSeconds: totals.timingSeconds,
          netFocusSeconds: totals.netFocusSeconds,
          updatedAt: nowIso,
        };
      }
      if (!db.settings.demoMode) {
        player.careerFocusSeconds = Object.values(db.rawDailyFocus)
          .filter((c) => c.playerId === player.id)
          .reduce((acc, c) => acc + c.netFocusSeconds, 0);
      }
      changed = true;
    } else {
      player.tokenStatus = "error";
      player.tokenError = res.error;
      changed = true;
    }
  }

  return changed;
}

function ensureActiveSeason(db: LeagueDatabase, now: Date): SeasonArchive {
  let active = db.seasons.find((s) => s.status === "active");
  if (!active) {
    const maxWeek = db.seasons.reduce(
      (max, s) => Math.max(max, s.weekNumber),
      0
    );
    const startsDate = getSeasonStartDateKey(
      now,
      db.settings.weekStartDay,
      db.settings.timezone
    );
    active = createNextSeason(
      maxWeek + 1,
      startsDate,
      db.settings.timezone
    );
    db.seasons.push(active);
  }
  return active;
}

async function processRolloversAndSync(
  db: LeagueDatabase,
  now: Date,
  forceSync: boolean
): Promise<boolean> {
  let dirty = false;
  const tz = db.settings.timezone;
  const todayDateKey = getZonedParts(now, tz).dateKey;

  let activeSeason = ensureActiveSeason(db, now);

  // Check if one or more 7-day seasons have elapsed since last sync
  let safetyCounter = 0;
  while (
    now.getTime() >= new Date(activeSeason.endsAt).getTime() &&
    safetyCounter < 12
  ) {
    safetyCounter += 1;

    if (db.settings.demoMode) {
      populateDemoDaysForSeason(db, activeSeason, now);
    } else {
      const from = zonedMidnightToUtcDate(
        addDaysToDateKey(activeSeason.startsDate, -2),
        tz
      );
      const to = new Date(activeSeason.endsAt);
      await syncAllActivePlayersFromTickTick(db, from, to);
    }

    const celebration = finalizeSeason(db, activeSeason);
    if (celebration) {
      globalCelebration.__latestCelebration = celebration;
    }

    const nextStartsDate = addDaysToDateKey(activeSeason.endsDate, 1);
    const nextSeason = createNextSeason(
      activeSeason.weekNumber + 1,
      nextStartsDate,
      tz
    );
    db.seasons.push(nextSeason);
    activeSeason = nextSeason;
    dirty = true;
  }

  if (db.settings.demoMode) {
    const ticked = advanceDemoFocusTicks(db, todayDateKey, now);
    if (ticked) {
      db.settings.lastSyncedAt = now.toISOString();
      dirty = true;
    }
  } else {
    const lastMs = db.settings.lastSyncedAt
      ? new Date(db.settings.lastSyncedAt).getTime()
      : 0;
    const dueForSync =
      forceSync || now.getTime() - lastMs >= SERVER_SYNC_COOLDOWN_MS;

    if (dueForSync) {
      // Include 2 lookback days before season start for streak continuity
      const syncFromDate = zonedMidnightToUtcDate(
        addDaysToDateKey(activeSeason.startsDate, -2),
        tz
      );
      await syncAllActivePlayersFromTickTick(db, syncFromDate, now);
      db.settings.lastSyncedAt = now.toISOString();
      dirty = true;
    }
  }

  return dirty;
}

function buildLivePayload(
  db: LeagueDatabase,
  now: Date
): LiveLeaguePayload {
  const tz = db.settings.timezone;
  const todayDateKey = getZonedParts(now, tz).dateKey;
  const activeSeason = ensureActiveSeason(db, now);
  const seasonDateKeys = getSeasonDateKeys(activeSeason.startsDate);

  const { matchdays, standings } = buildSeasonScoring({
    seasonDateKeys,
    todayDateKey,
    players: db.players,
    rawDailyFocus: db.rawDailyFocus,
    settings: db.settings,
  });

  const todayMatchday =
    matchdays.find((m) => m.dateKey === todayDateKey) ??
    [...matchdays].reverse().find((m) => !m.isFuture) ??
    matchdays[0];

  const currentDayNumber = Math.min(
    7,
    Math.max(1, diffDaysBetweenDateKeys(activeSeason.startsDate, todayDateKey) + 1)
  );

  const completedSeasons = db.seasons
    .filter((s) => s.status === "completed")
    .sort((a, b) => b.weekNumber - a.weekNumber);

  const totalCompletedWeeks = completedSeasons.length;
  const publicPlayers = db.players.map(toPublicPlayer);

  const allTimeChampions = [...db.players]
    .filter((p) => p.active)
    .sort((a, b) => {
      if (b.allTimeTrophies !== a.allTimeTrophies) {
        return b.allTimeTrophies - a.allTimeTrophies;
      }
      return b.careerFocusSeconds - a.careerFocusSeconds;
    })
    .map((p) => ({
      playerId: p.id,
      name: p.name,
      initials: p.initials,
      color: p.color,
      allTimeTrophies: p.allTimeTrophies,
      careerFocusSeconds: p.careerFocusSeconds,
      careerHatTricks: p.careerHatTricks,
      isReigningChampion: db.settings.reigningChampionId === p.id,
      winRate:
        totalCompletedWeeks > 0
          ? Math.round((p.allTimeTrophies / totalCompletedWeeks) * 100)
          : 0,
    }));

  const reigning =
    publicPlayers.find((p) => p.id === db.settings.reigningChampionId) ?? null;

  return {
    storageBackend: detectStorageBackend(),
    serverNow: now.toISOString(),
    lastSyncedAt: db.settings.lastSyncedAt ?? now.toISOString(),
    todayDateKey,
    settings: db.settings,
    players: publicPlayers,
    currentSeason: {
      id: activeSeason.id,
      weekNumber: activeSeason.weekNumber,
      startsDate: activeSeason.startsDate,
      endsDate: activeSeason.endsDate,
      startsAt: activeSeason.startsAt,
      endsAt: activeSeason.endsAt,
      currentDayNumber,
    },
    standings,
    todayMatchday,
    seasonMatchdays: matchdays,
    allTimeChampions,
    reigningChampion: reigning,
    pastSeasons: completedSeasons,
    celebrationEvent: globalCelebration.__latestCelebration ?? null,
  };
}

export async function getLiveLeagueState(
  forceSync = false
): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();
    const dirty = await processRolloversAndSync(db, now, forceSync);
    if (dirty) {
      await writeDatabase(db);
    }
    return buildLivePayload(db, now);
  });
}

export async function addPlayer(input: {
  name: string;
  color: string;
  ticktickToken?: string;
}): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new Error("Player name is required.");
    }

    const token = input.ticktickToken?.trim() || null;
    let tokenStatus: PlayerRecord["tokenStatus"] = db.settings.demoMode
      ? "demo"
      : token
      ? "connected"
      : "none";
    let tokenError: string | null = null;

    if (token && !db.settings.demoMode) {
      const check = await testTickTickToken(token, db.settings.timezone);
      if (!check.valid) {
        tokenStatus = "error";
        tokenError = check.error;
      }
    }

    const existingPlayer = db.players.find(
      (p) => p.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );

    if (existingPlayer) {
      existingPlayer.color = input.color || existingPlayer.color;
      existingPlayer.ticktickToken = token ?? existingPlayer.ticktickToken;
      existingPlayer.tokenStatus = token ? tokenStatus : existingPlayer.tokenStatus;
      existingPlayer.tokenError = token ? tokenError : existingPlayer.tokenError;
      existingPlayer.active = true;
    } else {
      const newPlayer: PlayerRecord = {
        id: `player-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: trimmedName,
        initials: makeInitials(trimmedName),
        color: input.color || "#38BDF8",
        ticktickToken: token,
        tokenStatus,
        tokenError,
        allTimeTrophies: 0,
        careerFocusSeconds: 0,
        careerHatTricks: 0,
        active: true,
        createdAt: now.toISOString(),
      };
      db.players.push(newPlayer);
    }

    await processRolloversAndSync(db, now, !db.settings.demoMode);
    await writeDatabase(db);
    return buildLivePayload(db, now);
  });
}

export async function updatePlayer(input: {
  id: string;
  name?: string;
  color?: string;
  ticktickToken?: string | null;
  clearToken?: boolean;
  active?: boolean;
}): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();
    const player = db.players.find((p) => p.id === input.id);
    if (!player) {
      throw new Error("Player not found.");
    }

    if (typeof input.name === "string" && input.name.trim()) {
      player.name = input.name.trim();
      player.initials = makeInitials(player.name);
    }
    if (typeof input.color === "string" && input.color.trim()) {
      player.color = input.color.trim();
    }
    if (typeof input.active === "boolean") {
      player.active = input.active;
    }

    if (input.clearToken) {
      player.ticktickToken = null;
      player.tokenStatus = db.settings.demoMode ? "demo" : "none";
      player.tokenError = null;
    } else if (
      typeof input.ticktickToken === "string" &&
      input.ticktickToken.trim().length > 0
    ) {
      player.ticktickToken = input.ticktickToken.trim();
      if (!db.settings.demoMode) {
        const check = await testTickTickToken(
          player.ticktickToken,
          db.settings.timezone
        );
        player.tokenStatus = check.valid ? "connected" : "error";
        player.tokenError = check.error;
      }
    }

    await processRolloversAndSync(db, now, !db.settings.demoMode);
    await writeDatabase(db);
    return buildLivePayload(db, now);
  });
}

export async function removePlayer(id: string): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();
    const remainingActive = db.players.filter((p) => p.active && p.id !== id);
    if (remainingActive.length < 2) {
      throw new Error("A league requires at least 2 active players.");
    }

    db.players = db.players.filter((p) => p.id !== id);
    for (const key of Object.keys(db.rawDailyFocus)) {
      if (key.endsWith(`::${id}`)) {
        delete db.rawDailyFocus[key];
      }
    }
    if (db.settings.reigningChampionId === id) {
      db.settings.reigningChampionId = null;
    }

    await writeDatabase(db);
    return buildLivePayload(db, now);
  });
}

export async function updateLeagueSettings(
  patch: Partial<
    Pick<
      LeagueSettings,
      | "leagueName"
      | "weekStartDay"
      | "timezone"
      | "scoringMode"
      | "customPoints"
      | "demoMode"
    >
  >
): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();

    if (typeof patch.leagueName === "string" && patch.leagueName.trim()) {
      db.settings.leagueName = patch.leagueName.trim();
    }
    if (
      typeof patch.weekStartDay === "number" &&
      patch.weekStartDay >= 0 &&
      patch.weekStartDay <= 6
    ) {
      db.settings.weekStartDay = patch.weekStartDay;
    }
    if (typeof patch.timezone === "string" && isValidTimezone(patch.timezone)) {
      db.settings.timezone = patch.timezone;
    }
    if (patch.scoringMode === "auto" || patch.scoringMode === "custom") {
      db.settings.scoringMode = patch.scoringMode;
    }
    if (Array.isArray(patch.customPoints)) {
      db.settings.customPoints = patch.customPoints.map((n) =>
        Math.max(0, Math.round(Number(n) || 0))
      );
    }

    const demoModeChanged =
      typeof patch.demoMode === "boolean" &&
      patch.demoMode !== db.settings.demoMode;

    if (typeof patch.demoMode === "boolean") {
      db.settings.demoMode = patch.demoMode;
      for (const p of db.players) {
        if (patch.demoMode) {
          p.tokenStatus = "demo";
          p.tokenError = null;
        } else {
          p.tokenStatus = p.ticktickToken ? "connected" : "none";
          p.tokenError = null;
        }
      }
    }

    // Realign active season boundary when weekStartDay or timezone changes
    if (patch.weekStartDay !== undefined || patch.timezone !== undefined) {
      const active = ensureActiveSeason(db, now);
      const alignedStarts = getSeasonStartDateKey(
        now,
        db.settings.weekStartDay,
        db.settings.timezone
      );
      active.startsDate = alignedStarts;
      active.endsDate = addDaysToDateKey(alignedStarts, 6);
      active.startsAt = zonedMidnightToUtcDate(
        alignedStarts,
        db.settings.timezone
      ).toISOString();
      active.endsAt = zonedMidnightToUtcDate(
        addDaysToDateKey(alignedStarts, 7),
        db.settings.timezone
      ).toISOString();
    }

    db.settings.updatedAt = now.toISOString();
    await processRolloversAndSync(db, now, demoModeChanged || !db.settings.demoMode);
    await writeDatabase(db);
    return buildLivePayload(db, now);
  });
}

export async function resetDemoSeed(): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const existing = await readDatabase();
    const now = new Date();
    const fresh = createInitialDemoDatabase(now, {
      weekStartDay: existing.settings.weekStartDay,
      timezone: existing.settings.timezone,
      leagueName: existing.settings.leagueName,
    });
    globalCelebration.__latestCelebration = null;
    await writeDatabase(fresh);
    return buildLivePayload(fresh, now);
  });
}

export async function simulateDemoEndOfWeek(): Promise<LiveLeaguePayload> {
  return withStorageLock(async () => {
    const db = await readDatabase();
    const now = new Date();
    if (!db.settings.demoMode) {
      throw new Error("End-of-week simulation is only available in Demo Mode.");
    }

    const tz = db.settings.timezone;
    const todayKey = getZonedParts(now, tz).dateKey;
    const active = ensureActiveSeason(db, now);
    populateDemoDaysForSeason(db, active, now);
    const celebration = finalizeSeason(db, active);
    if (celebration) {
      globalCelebration.__latestCelebration = celebration;
    }

    // Shift archived seasons & raw focus backwards so the completed week ends yesterday
    // and the brand-new Week N+1 starts cleanly today at Day 1 with 0 pts.
    const shiftDays = diffDaysBetweenDateKeys(
      addDaysToDateKey(todayKey, -1),
      active.endsDate
    );
    if (shiftDays !== 0) {
      const delta = -shiftDays;
      for (const s of db.seasons) {
        s.startsDate = addDaysToDateKey(s.startsDate, delta);
        s.endsDate = addDaysToDateKey(s.endsDate, delta);
        s.startsAt = zonedMidnightToUtcDate(s.startsDate, tz).toISOString();
        s.endsAt = zonedMidnightToUtcDate(
          addDaysToDateKey(s.endsDate, 1),
          tz
        ).toISOString();
        for (const row of s.finalizedStandings) {
          row.dailyPointsSeries = row.dailyPointsSeries.map((d) => ({
            ...d,
            dateKey: addDaysToDateKey(d.dateKey, delta),
          }));
        }
        for (const md of s.dailyBreakdown) {
          md.dateKey = addDaysToDateKey(md.dateKey, delta);
          for (const sc of md.scores) {
            sc.dateKey = md.dateKey;
          }
        }
      }

      const shiftedRaw: LeagueDatabase["rawDailyFocus"] = {};
      for (const cell of Object.values(db.rawDailyFocus)) {
        const newKey = addDaysToDateKey(cell.dateKey, delta);
        shiftedRaw[`${newKey}::${cell.playerId}`] = {
          ...cell,
          dateKey: newKey,
        };
      }
      db.rawDailyFocus = shiftedRaw;
    }

    const nextSeason = createNextSeason(
      active.weekNumber + 1,
      todayKey,
      tz
    );
    db.seasons.push(nextSeason);
    db.settings.lastSyncedAt = now.toISOString();
    await writeDatabase(db);

    return buildLivePayload(db, now);
  });
}
