import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";

export async function GET(request: NextRequest) {
  const clientId = process.env.TICKTICK_CLIENT_ID?.trim();
  const clientSecret = process.env.TICKTICK_CLIENT_SECRET?.trim();

  const name = request.nextUrl.searchParams.get("name")?.trim() || "";
  const color = request.nextUrl.searchParams.get("color")?.trim() || "#2563eb";

  if (!clientId || !clientSecret) {
    const fallbackUrl = new URL("/", request.nextUrl.origin);
    fallbackUrl.searchParams.set("oauth_error", "missing_config");
    return NextResponse.redirect(fallbackUrl);
  }

  if (!name) {
    const fallbackUrl = new URL("/", request.nextUrl.origin);
    fallbackUrl.searchParams.set("oauth_error", "missing_name");
    return NextResponse.redirect(fallbackUrl);
  }

  // Use a short alphanumeric state for TickTick compatibility, and store name/color in an httpOnly cookie
  const state = crypto.randomBytes(12).toString("hex");
  const redirectUri = `${request.nextUrl.origin}/api/auth/ticktick/callback`;

  const authUrl = new URL("https://ticktick.com/oauth/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("scope", "tasks:read");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(
    "tt_join_pending",
    JSON.stringify({ name, color, state }),
    {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 600,
      path: "/",
    }
  );
  return response;
}
