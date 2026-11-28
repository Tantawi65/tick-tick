import { NextResponse } from "next/server";
import { resetDemoSeed, simulateDemoEndOfWeek } from "@/lib/league-service";

export async function POST() {
  try {
    const payload = await simulateDemoEndOfWeek();
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not simulate end of week.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  try {
    const payload = await resetDemoSeed();
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not reset demo state.",
      },
      { status: 400 }
    );
  }
}
