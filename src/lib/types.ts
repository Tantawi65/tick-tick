export type ScoringMode = "auto" | "custom";
export type TokenStatus = "none" | "connected" | "error" | "demo";
export type TableZone = "champion" | "podium" | "mid" | "relegation";
export type SeasonStatus = "active" | "completed";

export interface LeagueSettings {
  id: string;
  leagueName: string;
  weekStartDay: number; // 0 = Sun, 1 = Mon ... 6 = Sat
  timezone: string;
  scoringMode: ScoringMode;
  customPoints: number[]; // index 0 = 1st place, 1 = 2nd place, etc.
  demoMode: boolean;
  reigningChampionId: string | null;
  lastSyncedAt: string | null;
  updatedAt: string;
}

export interface PlayerRecord {
  id: string;
  name: string;
  initials: string;
  color: string;
  ticktickToken: string | null; // Server-only; stripped in PublicPlayer
  tokenStatus: TokenStatus;
  tokenError: string | null;
  allTimeTrophies: number;
  careerFocusSeconds: number;
  careerHatTricks: number;
  active: boolean;
  createdAt: string;
}

export interface PublicPlayer {
  id: string;
  name: string;
  initials: string;
  color: string;
  hasToken: boolean;
  tokenPreview: string | null;
  tokenStatus: TokenStatus;
  tokenError: string | null;
  allTimeTrophies: number;
  careerFocusSeconds: number;
  careerHatTricks: number;
  active: boolean;
  createdAt: string;
}

export interface DailyPlayerScore {
  dateKey: string;
  playerId: string;
  playerName: string;
  initials: string;
  color: string;
  pomodoroSeconds: number;
  timingSeconds: number;
  netFocusSeconds: number;
  dailyRank: number;
  basePoints: number;
  hatTrickBonus: number;
  streakBonus: number;
  streakDays: number;
  totalPoints: number;
  hatTrickUnlocked: boolean;
  streakUnlocked: boolean;
}

export interface DailyMatchday {
  dateKey: string;
  dayNumber: number; // 1..7 inside season
  label: string;
  isFuture: boolean;
  isToday: boolean;
  scores: DailyPlayerScore[];
}

export interface WeeklyStandingRow {
  rank: number;
  zone: TableZone;
  playerId: string;
  name: string;
  initials: string;
  color: string;
  allTimeTrophies: number;
  isReigningChampion: boolean;
  tokenStatus: TokenStatus;
  tokenError: string | null;
  weeklyPoints: number;
  weeklyFocusSeconds: number;
  todayFocusSeconds: number;
  todayPomodoroSeconds: number;
  todayTimingSeconds: number;
  todayRank: number;
  todayPoints: number;
  todayHatTrick: boolean;
  todayStreakBonus: boolean;
  currentTop2Streak: number;
  hatTrickProgress: number; // 0..1 toward 6.0 hours
  weeklyHatTricks: number;
  dailyPointsSeries: { dateKey: string; points: number; focusSeconds: number }[];
}

export interface SeasonArchive {
  id: string;
  weekNumber: number;
  startsDate: string;
  endsDate: string;
  startsAt: string;
  endsAt: string;
  status: SeasonStatus;
  championPlayerId: string | null;
  championName: string | null;
  championColor: string | null;
  winningPoints: number;
  winningFocusSeconds: number;
  finalizedStandings: WeeklyStandingRow[];
  dailyBreakdown: DailyMatchday[];
}

export interface LeagueDatabase {
  settings: LeagueSettings;
  players: PlayerRecord[];
  seasons: SeasonArchive[];
  /** Raw daily focus seconds keyed by `${dateKey}::${playerId}` */
  rawDailyFocus: Record<
    string,
    {
      dateKey: string;
      playerId: string;
      pomodoroSeconds: number;
      timingSeconds: number;
      netFocusSeconds: number;
      updatedAt: string;
    }
  >;
  demoTickOffsetSeconds: Record<string, number>;
}

export interface LiveLeaguePayload {
  storageBackend: "supabase" | "local-json" | "memory";
  serverNow: string;
  lastSyncedAt: string;
  todayDateKey: string;
  settings: LeagueSettings;
  players: PublicPlayer[];
  currentSeason: {
    id: string;
    weekNumber: number;
    startsDate: string;
    endsDate: string;
    startsAt: string;
    endsAt: string;
    currentDayNumber: number;
  };
  standings: WeeklyStandingRow[];
  todayMatchday: DailyMatchday;
  seasonMatchdays: DailyMatchday[];
  allTimeChampions: {
    playerId: string;
    name: string;
    initials: string;
    color: string;
    allTimeTrophies: number;
    careerFocusSeconds: number;
    careerHatTricks: number;
    isReigningChampion: boolean;
    winRate: number;
  }[];
  reigningChampion: PublicPlayer | null;
  pastSeasons: SeasonArchive[];
  celebrationEvent: {
    id: string;
    type: "weekly_win";
    weekNumber: number;
    championName: string;
    championColor: string;
    winningPoints: number;
  } | null;
}
