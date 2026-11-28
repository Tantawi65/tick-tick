export const HAT_TRICK_SECONDS = 6 * 3600; // Strictly > 6.0 hours = > 21,600s

const WEEKDAY_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

export interface ZonedDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
  dateKey: string;
}

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function getZonedParts(date: Date, timeZone: string): ZonedDateParts {
  const safeTz = isValidTimezone(timeZone) ? timeZone : "UTC";
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    weekday: "short",
    hour12: false,
  });

  const parts = fmt.formatToParts(date);
  const lookup: Record<string, string> = {};
  for (const p of parts) {
    if (p.type !== "literal") {
      lookup[p.type] = p.value;
    }
  }

  const year = Number(lookup.year);
  const month = Number(lookup.month);
  const day = Number(lookup.day);
  const hour = Number(lookup.hour) % 24;
  const minute = Number(lookup.minute);
  const second = Number(lookup.second);
  const weekday = WEEKDAY_MAP[lookup.weekday] ?? 0;

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    dateKey: `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
  };
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return utc.toISOString().slice(0, 10);
}

export function diffDaysBetweenDateKeys(startKey: string, endKey: string): number {
  const [sy, sm, sd] = startKey.split("-").map(Number);
  const [ey, em, ed] = endKey.split("-").map(Number);
  const sMs = Date.UTC(sy, sm - 1, sd);
  const eMs = Date.UTC(ey, em - 1, ed);
  return Math.round((eMs - sMs) / 86_400_000);
}

/**
 * Computes the UTC offset in minutes for an instant in `timeZone`.
 */
export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const parts = getZonedParts(date, timeZone);
  const asUtcMs = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
    parts.second
  );
  const realUtcMs = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtcMs - realUtcMs) / 60_000);
}

/**
 * Converts a local midnight (00:00:00) on `dateKey` in `timeZone` to a UTC Date.
 */
export function zonedMidnightToUtcDate(dateKey: string, timeZone: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const guessUtc = new Date(Date.UTC(y, m - 1, d, 0, 0, 0));
  const offset1 = getTimeZoneOffsetMinutes(guessUtc, timeZone);
  const adjusted = new Date(guessUtc.getTime() - offset1 * 60_000);
  const offset2 = getTimeZoneOffsetMinutes(adjusted, timeZone);
  if (offset2 !== offset1) {
    return new Date(guessUtc.getTime() - offset2 * 60_000);
  }
  return adjusted;
}

/**
 * Formats an instant as TickTick Open API format: "yyyy-MM-dd'T'HH:mm:ss+HHMM"
 */
export function formatTickTickTimestamp(date: Date, timeZone: string): string {
  const safeTz = isValidTimezone(timeZone) ? timeZone : "UTC";
  const parts = getZonedParts(date, safeTz);
  const offsetMinutes = getTimeZoneOffsetMinutes(date, safeTz);
  const sign = offsetMinutes >= 0 ? "+" : "-";
  const abs = Math.abs(offsetMinutes);
  const offH = String(Math.floor(abs / 60)).padStart(2, "0");
  const offM = String(abs % 60).padStart(2, "0");

  return `${parts.dateKey}T${String(parts.hour).padStart(2, "0")}:${String(
    parts.minute
  ).padStart(2, "0")}:${String(parts.second).padStart(2, "0")}${sign}${offH}${offM}`;
}

export function getSeasonStartDateKey(
  referenceDate: Date,
  weekStartDay: number,
  timeZone: string
): string {
  const parts = getZonedParts(referenceDate, timeZone);
  const deltaBack = (parts.weekday - weekStartDay + 7) % 7;
  return addDaysToDateKey(parts.dateKey, -deltaBack);
}

export function getSeasonDateKeys(startsDate: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(startsDate, i));
}

export function formatFriendlyDate(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(utc);
}

export function formatHoursMinutes(seconds: number): string {
  const clamped = Math.max(0, Math.round(seconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${String(mins).padStart(2, "0")}m`;
}

export function formatDecimalHours(seconds: number): string {
  return (Math.max(0, seconds) / 3600).toFixed(2);
}

export function splitWindowUnder30Days(
  fromDate: Date,
  toDate: Date
): { from: Date; to: Date }[] {
  const MAX_CHUNK_MS = 28 * 86_400_000; // safely below TickTick's 30-day API ceiling
  const chunks: { from: Date; to: Date }[] = [];
  let cursor = fromDate.getTime();
  const end = toDate.getTime();

  while (cursor < end) {
    const next = Math.min(end, cursor + MAX_CHUNK_MS);
    chunks.push({ from: new Date(cursor), to: new Date(next) });
    cursor = next;
  }

  return chunks;
}
