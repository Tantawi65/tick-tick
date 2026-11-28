import { NextRequest, NextResponse } from "next/server";
import { removePlayer, updatePlayer } from "@/lib/league-service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      name?: string;
      color?: string;
      ticktickToken?: string | null;
      clearToken?: boolean;
      active?: boolean;
    };

    const payload = await updatePlayer({
      id,
      name: body.name,
      color: body.color,
      ticktickToken: body.ticktickToken,
      clearToken: body.clearToken,
      active: body.active,
    });
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not update player.",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const payload = await removePlayer(id);
    return NextResponse.json(payload);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Could not remove player.",
      },
      { status: 400 }
    );
  }
}
