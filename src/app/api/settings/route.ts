import { NextRequest, NextResponse } from "next/server";
import { updateLeagueSettings } from "@/lib/league-service";
import type { ScoringMode } from "@/lib/types";

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      leagueName?: string;
      weekStartDay?: number;
      timezone?: string;
      scoringMode?: ScoringMode;
      customPoints?: number[];
      demoMode?: boolean;
    };

    const payload = await updateLeagueSettings(body);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not update settings.",
      },
      { status: 400 }
    );
  }
}
