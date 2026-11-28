import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { createEmptyRealDatabase } from "./demo";
import type {
  LeagueDatabase,
  LeagueSettings,
  PlayerRecord,
  SeasonArchive,
} from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "league-db.json");

const globalStore = globalThis as unknown as {
  __studyLeagueMemDb?: LeagueDatabase;
  __studyLeagueWriteLock?: Promise<void>;
};

export type StorageKind = "supabase" | "local-json" | "memory";

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function detectStorageBackend(): StorageKind {
  if (getSupabaseAdmin()) return "supabase";
  // Vercel serverless runtime has read-only project root
  if (process.env.VERCEL === "1") return "memory";
  return "local-json";
}

export async function withStorageLock<T>(fn: () => Promise<T>): Promise<T> {
  const prev = globalStore.__studyLeagueWriteLock ?? Promise.resolve();
  let release!: () => void;
  const next = new Promise<void>((resolve) => {
    release = resolve;
  });
  globalStore.__studyLeagueWriteLock = prev.then(() => next);
  await prev;
  try {
    return await fn();
  } finally {
    release();
  }
}

async function readSupabaseDatabase(
  supabase: SupabaseClient
): Promise<LeagueDatabase> {
  const [settingsRes, playersRes, seasonsRes, snapshotsRes] = await Promise.all([
    supabase.from("league_settings").select("*").eq("id", "default").maybeSingle(),
    supabase.from("players").select("*").order("created_at", { ascending: true }),
    supabase
      .from("seasons")
      .select("*")
      .order("week_number", { ascending: true }),
    supabase.from("daily_snapshots").select("*"),
  ]);

  if (settingsRes.error) throw settingsRes.error;
  if (playersRes.error) throw playersRes.error;
  if (seasonsRes.error) throw seasonsRes.error;
  if (snapshotsRes.error) throw snapshotsRes.error;

  if (!settingsRes.data || (playersRes.data?.length ?? 0) === 0) {
    if (!settingsRes.data) {
      const empty = createEmptyRealDatabase(new Date());
      await writeSupabaseDatabase(supabase, empty);
      return empty;
    }
  }

  const s = settingsRes.data;
  const settings: LeagueSettings = {
    id: s.id,
    leagueName: s.league_name,
    weekStartDay: Number(s.week_start_day),
    timezone: s.timezone,
    scoringMode: s.scoring_mode,
    customPoints: Array.isArray(s.custom_points) ? s.custom_points : [8, 5, 3, 1, 0],
    demoMode: Boolean(s.demo_mode),
    reigningChampionId: s.reigning_champion_id ?? null,
    lastSyncedAt: s.last_synced_at ?? null,
    updatedAt: s.updated_at,
  };

  const players: PlayerRecord[] = (playersRes.data ?? []).map((p) => ({
    id: p.id,
    name: p.name,
    initials: p.initials,
    color: p.color,
    ticktickToken: p.ticktick_token ?? null,
    tokenStatus: p.token_status,
    tokenError: p.token_error ?? null,
    allTimeTrophies: Number(p.all_time_trophies ?? 0),
    careerFocusSeconds: Number(p.career_focus_seconds ?? 0),
    careerHatTricks: Number(p.career_hat_tricks ?? 0),
    active: Boolean(p.active),
    createdAt: p.created_at,
  }));

  const seasons: SeasonArchive[] = (seasonsRes.data ?? []).map((row) => ({
    id: row.id,
    weekNumber: Number(row.week_number),
    startsDate: row.starts_date,
    endsDate: row.ends_date,
    startsAt: row.starts_at,
    endsAt: row.ends_at,
    status: row.status,
    championPlayerId: row.champion_player_id ?? null,
    championName: row.champion_name ?? null,
    championColor:
      players.find((pl) => pl.id === row.champion_player_id)?.color ?? null,
    winningPoints: Number(row.winning_points ?? 0),
    winningFocusSeconds: Number(row.winning_focus_seconds ?? 0),
    finalizedStandings: Array.isArray(row.finalized_standings)
      ? row.finalized_standings
      : [],
    dailyBreakdown: Array.isArray(row.daily_breakdown)
      ? row.daily_breakdown
      : [],
  }));

  const rawDailyFocus: LeagueDatabase["rawDailyFocus"] = {};
  for (const snap of snapshotsRes.data ?? []) {
    const key = `${snap.date_key}::${snap.player_id}`;
    rawDailyFocus[key] = {
      dateKey: snap.date_key,
      playerId: snap.player_id,
      pomodoroSeconds: Number(snap.pomodoro_seconds ?? 0),
      timingSeconds: Number(snap.timing_seconds ?? 0),
      netFocusSeconds: Number(snap.net_focus_seconds ?? 0),
      updatedAt: snap.updated_at,
    };
  }

  return {
    settings,
    players,
    seasons,
    rawDailyFocus,
    demoTickOffsetSeconds: {},
  };
}

async function writeSupabaseDatabase(
  supabase: SupabaseClient,
  db: LeagueDatabase
): Promise<void> {
  const { error: settingsErr } = await supabase.from("league_settings").upsert({
    id: db.settings.id,
    league_name: db.settings.leagueName,
    week_start_day: db.settings.weekStartDay,
    timezone: db.settings.timezone,
    scoring_mode: db.settings.scoringMode,
    custom_points: db.settings.customPoints,
    demo_mode: db.settings.demoMode,
    reigning_champion_id: db.settings.reigningChampionId,
    last_synced_at: db.settings.lastSyncedAt,
    updated_at: new Date().toISOString(),
  });
  if (settingsErr) throw settingsErr;

  if (db.players.length > 0) {
    const playerRows = db.players.map((p) => ({
      id: p.id,
      name: p.name,
      initials: p.initials,
      color: p.color,
      ticktick_token: p.ticktickToken,
      token_status: p.tokenStatus,
      token_error: p.tokenError,
      all_time_trophies: p.allTimeTrophies,
      career_focus_seconds: p.careerFocusSeconds,
      career_hat_tricks: p.careerHatTricks,
      active: p.active,
      created_at: p.createdAt,
    }));
    const { error: playersErr } = await supabase
      .from("players")
      .upsert(playerRows, { onConflict: "id" });
    if (playersErr) throw playersErr;
  }

  // Delete players removed from db.players safely via exact ID diff
  const keepPlayerIds = new Set(db.players.map((p) => p.id));
  const { data: existingPlayerRows } = await supabase
    .from("players")
    .select("id");
  const removedPlayerIds = (existingPlayerRows ?? [])
    .map((r) => String(r.id))
    .filter((id) => !keepPlayerIds.has(id));
  if (removedPlayerIds.length > 0) {
    await supabase.from("players").delete().in("id", removedPlayerIds);
  }

  if (db.seasons.length > 0) {
    const seasonRows = db.seasons.map((s) => ({
      id: s.id,
      week_number: s.weekNumber,
      starts_date: s.startsDate,
      ends_date: s.endsDate,
      starts_at: s.startsAt,
      ends_at: s.endsAt,
      status: s.status,
      champion_player_id: s.championPlayerId,
      champion_name: s.championName,
      winning_points: s.winningPoints,
      winning_focus_seconds: s.winningFocusSeconds,
      finalized_standings: s.finalizedStandings,
      daily_breakdown: s.dailyBreakdown,
    }));
    const { error: seasonsErr } = await supabase
      .from("seasons")
      .upsert(seasonRows, { onConflict: "id" });
    if (seasonsErr) throw seasonsErr;
  }

  const keepSeasonIds = new Set(db.seasons.map((s) => s.id));
  const { data: existingSeasonRows } = await supabase
    .from("seasons")
    .select("id");
  const removedSeasonIds = (existingSeasonRows ?? [])
    .map((r) => String(r.id))
    .filter((id) => !keepSeasonIds.has(id));
  if (removedSeasonIds.length > 0) {
    await supabase.from("seasons").delete().in("id", removedSeasonIds);
  }

  const activeSeason =
    db.seasons.find((s) => s.status === "active") ??
    db.seasons[db.seasons.length - 1];

  if (activeSeason) {
    const validPlayerIds = new Set(db.players.map((p) => p.id));
    const snapRows = Object.values(db.rawDailyFocus)
      .filter((c) => validPlayerIds.has(c.playerId))
      .map((c) => ({
        season_id:
          db.seasons.find(
            (s) => c.dateKey >= s.startsDate && c.dateKey <= s.endsDate
          )?.id ?? activeSeason.id,
        player_id: c.playerId,
        date_key: c.dateKey,
        pomodoro_seconds: c.pomodoroSeconds,
        timing_seconds: c.timingSeconds,
        net_focus_seconds: c.netFocusSeconds,
        updated_at: c.updatedAt,
      }));

    if (snapRows.length > 0) {
      const { error: snapErr } = await supabase
        .from("daily_snapshots")
        .upsert(snapRows, { onConflict: "season_id,player_id,date_key" });
      if (snapErr) throw snapErr;
    }
  }
}

export async function readDatabase(): Promise<LeagueDatabase> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    return readSupabaseDatabase(supabase);
  }

  if (process.env.VERCEL === "1") {
    if (!globalStore.__studyLeagueMemDb) {
      globalStore.__studyLeagueMemDb = createEmptyRealDatabase(new Date());
    }
    return globalStore.__studyLeagueMemDb;
  }

  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw) as LeagueDatabase;
  } catch {
    const empty = createEmptyRealDatabase(new Date());
    await writeDatabase(empty);
    return empty;
  }
}

export async function writeDatabase(db: LeagueDatabase): Promise<void> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    await writeSupabaseDatabase(supabase, db);
    return;
  }

  if (process.env.VERCEL === "1") {
    globalStore.__studyLeagueMemDb = db;
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempFile = `${DATA_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tempFile, DATA_FILE);
}
