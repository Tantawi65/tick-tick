import { NextRequest, NextResponse } from "next/server";
import { addPlayer } from "@/lib/league-service";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      color?: string;
      ticktickToken?: string;
    };

    const payload = await addPlayer({
      name: body.name ?? "",
      color: body.color ?? "#38BDF8",
      ticktickToken: body.ticktickToken,
    });
    return NextResponse.json(payload, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not create player.",
      },
      { status: 400 }
    );
  }
}
