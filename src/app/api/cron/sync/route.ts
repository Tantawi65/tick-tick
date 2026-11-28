import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getLiveLeagueState } from "@/lib/league-service";

export async function GET(request: NextRequest) {
  await connection();
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = request.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    const payload = await getLiveLeagueState(true);
    return NextResponse.json({
      ok: true,
      syncedAt: payload.lastSyncedAt,
      weekNumber: payload.currentSeason.weekNumber,
      playersCount: payload.players.length,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Cron sync failed.",
      },
      { status: 500 }
    );
  }
}
