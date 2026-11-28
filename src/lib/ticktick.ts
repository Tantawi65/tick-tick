import {
  formatTickTickTimestamp,
  getZonedParts,
  splitWindowUnder30Days,
} from "./dates";
import type { PlayerRecord } from "./types";

const TICKTICK_BASE = "https://api.ticktick.com/open/v1";

export interface TickTickFocusRecord {
  id?: string;
  type?: number; // 0 = Pomodoro, 1 = Timing
  taskId?: string;
  note?: string;
  status?: number;
  startTime?: string;
  endTime?: string;
  duration?: number; // Net focus seconds
  pauseDuration?: number;
}

export interface PlayerFocusSyncResult {
  playerId: string;
  ok: boolean;
  error: string | null;
  dailyTotals: Record<
    string,
    {
      pomodoroSeconds: number;
      timingSeconds: number;
      netFocusSeconds: number;
    }
  >;
}

/**
 * Normalizes TickTick timestamps like "2026-04-01T09:00:00+0800" into JS Date.
 */
function parseTickTickDate(iso?: string): Date | null {
  if (!iso) return null;
  const fixed = iso.replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  const d = new Date(fixed);
  return Number.isNaN(d.getTime()) ? null : d;
}

function extractNetFocusSeconds(record: TickTickFocusRecord): number {
  if (typeof record.duration === "number" && Number.isFinite(record.duration)) {
    // TickTick Open API /open/v1/focus returns duration in milliseconds
    return Math.max(0, Math.round(record.duration / 1000));
  }
  const start = parseTickTickDate(record.startTime);
  const end = parseTickTickDate(record.endTime);
  if (!start || !end) return 0;
  const gross = Math.max(0, (end.getTime() - start.getTime()) / 1000);
  const pause = Math.max(0, Number(record.pauseDuration ?? 0));
  return Math.max(0, Math.round(gross - pause));
}

async function fetchTickTickFocusWindow(params: {
  token: string;
  from: Date;
  to: Date;
  type: 0 | 1;
  timeZone: string;
}): Promise<TickTickFocusRecord[]> {
  const { token, from, to, type, timeZone } = params;
  const url = new URL(`${TICKTICK_BASE}/focus`);
  url.searchParams.set("from", formatTickTickTimestamp(from, timeZone));
  url.searchParams.set("to", formatTickTickTimestamp(to, timeZone));
  url.searchParams.set("type", String(type));

  const res = await fetch(url.toString(), {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token.trim()}`,
      Accept: "application/json",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new Error("TickTick token rejected (401/403). Update API token.");
    }
    throw new Error(`TickTick API responded with HTTP ${res.status}`);
  }

  const data: unknown = await res.json();
  if (!Array.isArray(data)) return [];
  return data as TickTickFocusRecord[];
}

export async function syncPlayerFromTickTick(params: {
  player: PlayerRecord;
  fromDate: Date;
  toDate: Date;
  timeZone: string;
}): Promise<PlayerFocusSyncResult> {
  const { player, fromDate, toDate, timeZone } = params;
  const token = player.ticktickToken?.trim();

  if (!token) {
    return {
      playerId: player.id,
      ok: false,
      error: "No TickTick API token configured.",
      dailyTotals: {},
    };
  }

  try {
    const chunks = splitWindowUnder30Days(fromDate, toDate);
    const seenIds = new Set<string>();
    const dailyTotals: PlayerFocusSyncResult["dailyTotals"] = {};

    for (const chunk of chunks) {
      const [pomodoroList, timingList] = await Promise.all([
        fetchTickTickFocusWindow({
          token,
          from: chunk.from,
          to: chunk.to,
          type: 0,
          timeZone,
        }),
        fetchTickTickFocusWindow({
          token,
          from: chunk.from,
          to: chunk.to,
          type: 1,
          timeZone,
        }),
      ]);

      const merged = [
        ...pomodoroList.map((r) => ({ ...r, type: 0 })),
        ...timingList.map((r) => ({ ...r, type: 1 })),
      ];

      for (const rec of merged) {
        const dedupeKey =
          rec.id ??
          `${rec.type}-${rec.startTime ?? ""}-${rec.endTime ?? ""}-${rec.duration ?? ""}`;
        if (seenIds.has(dedupeKey)) continue;
        seenIds.add(dedupeKey);

        const start = parseTickTickDate(rec.startTime);
        if (!start) continue;

        const dateKey = getZonedParts(start, timeZone).dateKey;
        const netSec = extractNetFocusSeconds(rec);
        if (netSec <= 0) continue;

        if (!dailyTotals[dateKey]) {
          dailyTotals[dateKey] = {
            pomodoroSeconds: 0,
            timingSeconds: 0,
            netFocusSeconds: 0,
          };
        }

        if (rec.type === 0) {
          dailyTotals[dateKey].pomodoroSeconds += netSec;
        } else {
          dailyTotals[dateKey].timingSeconds += netSec;
        }
        dailyTotals[dateKey].netFocusSeconds += netSec;
      }
    }

    return {
      playerId: player.id,
      ok: true,
      error: null,
      dailyTotals,
    };
  } catch (err) {
    return {
      playerId: player.id,
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Failed to reach TickTick Open API.",
      dailyTotals: {},
    };
  }
}

/**
 * Validates a single TickTick Personal API token by fetching today's 1-day window.
 */
export async function testTickTickToken(
  token: string,
  timeZone: string
): Promise<{ valid: boolean; error: string | null }> {
  const now = new Date();
  const from = new Date(now.getTime() - 86_400_000);
  try {
    await fetchTickTickFocusWindow({
      token,
      from,
      to: now,
      type: 0,
      timeZone,
    });
    return { valid: true, error: null };
  } catch (err) {
    return {
      valid: false,
      error:
        err instanceof Error ? err.message : "Unable to verify TickTick token.",
    };
  }
}
