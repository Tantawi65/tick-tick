import { NextRequest, NextResponse } from "next/server";
import { connection } from "next/server";
import { getLiveLeagueState } from "@/lib/league-service";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const force = request.nextUrl.searchParams.get("force") === "1";
    const payload = await getLiveLeagueState(force);
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load live league state.",
      },
      { status: 500 }
    );
  }
}
