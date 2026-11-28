import { NextRequest, NextResponse } from "next/server";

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

  const statePayload = Buffer.from(
    JSON.stringify({ name, color, ts: Date.now() }),
    "utf8"
  ).toString("base64url");

  const redirectUri = `${request.nextUrl.origin}/api/auth/ticktick/callback`;

  const authUrl = new URL("https://ticktick.com/oauth/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("scope", "tasks:read");
  authUrl.searchParams.set("state", statePayload);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");

  return NextResponse.redirect(authUrl.toString());
}
