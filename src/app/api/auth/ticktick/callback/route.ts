import { NextRequest, NextResponse } from "next/server";
import { addPlayer } from "@/lib/league-service";

export async function GET(request: NextRequest) {
  const clientId = process.env.TICKTICK_CLIENT_ID?.trim();
  const clientSecret = process.env.TICKTICK_CLIENT_SECRET?.trim();

  const code = request.nextUrl.searchParams.get("code")?.trim();
  const stateParam = request.nextUrl.searchParams.get("state")?.trim();
  const oauthError = request.nextUrl.searchParams.get("error")?.trim();

  const homeUrl = new URL("/", request.nextUrl.origin);

  if (oauthError || !code) {
    homeUrl.searchParams.set("oauth_error", oauthError || "access_denied");
    return NextResponse.redirect(homeUrl);
  }

  if (!clientId || !clientSecret) {
    homeUrl.searchParams.set("oauth_error", "missing_config");
    return NextResponse.redirect(homeUrl);
  }

  let name = "Player";
  let color = "#2563eb";
  const pendingCookie = request.cookies.get("tt_join_pending")?.value;
  if (pendingCookie) {
    try {
      const parsed = JSON.parse(pendingCookie) as {
        name?: string;
        color?: string;
        state?: string;
      };
      if (parsed.state && stateParam && parsed.state !== stateParam) {
        homeUrl.searchParams.set("oauth_error", "invalid_state");
        return NextResponse.redirect(homeUrl);
      }
      if (parsed.name?.trim()) name = parsed.name.trim();
      if (parsed.color?.trim()) color = parsed.color.trim();
    } catch {
      // Ignore malformed cookie
    }
  }

  try {
    const redirectUri = `${request.nextUrl.origin}/api/auth/ticktick/callback`;
    const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");

    const tokenRes = await fetch("https://ticktick.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${basicAuth}`,
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
        scope: "tasks:read",
        redirect_uri: redirectUri,
      }),
      cache: "no-store",
    });

    const tokenJson = (await tokenRes.json().catch(() => ({}))) as {
      access_token?: string;
      error?: string;
    };

    if (!tokenRes.ok || !tokenJson.access_token) {
      homeUrl.searchParams.set("oauth_error", "token_exchange_failed");
      return NextResponse.redirect(homeUrl);
    }

    await addPlayer({
      name,
      color,
      ticktickToken: tokenJson.access_token,
    });

    homeUrl.searchParams.set("joined", "1");
    const response = NextResponse.redirect(homeUrl);
    response.cookies.delete("tt_join_pending");
    return response;
  } catch {
    homeUrl.searchParams.set("oauth_error", "registration_failed");
    return NextResponse.redirect(homeUrl);
  }
}
