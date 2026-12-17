import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  getGoogleRedirectUri,
  isGoogleOAuthConfigured,
  saveGoogleTokens,
} from "@/lib/integrations/google";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.globalRole !== "admin") {
    return NextResponse.redirect(new URL("/login?next=/hq/calendar", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const expectedState = request.cookies.get("hq_google_oauth_state")?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(
      new URL("/hq/calendar?error=invalid_oauth_state", request.url),
    );
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/hq/calendar?error=google_not_configured", request.url),
    );
  }

  const origin = new URL(request.url).origin;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
      client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
      redirect_uri: getGoogleRedirectUri(origin),
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL("/hq/calendar?error=token_exchange_failed", request.url),
    );
  }

  const tokenData = (await tokenRes.json()) as {
    access_token: string;
    refresh_token?: string;
    expires_in?: number;
    scope?: string;
  };

  let accountEmail: string | null = null;
  try {
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (profileRes.ok) {
      const profile = (await profileRes.json()) as { email?: string };
      accountEmail = profile.email ?? null;
    }
  } catch {
    // Non-fatal
  }

  await saveGoogleTokens({
    userId: user.id,
    accountEmail,
    accessToken: tokenData.access_token,
    refreshToken: tokenData.refresh_token,
    expiresInSeconds: tokenData.expires_in ?? 3500,
    scopes: tokenData.scope,
  });

  const response = NextResponse.redirect(new URL("/hq/calendar?connected=1", request.url));
  response.cookies.set("hq_google_oauth_state", "", { path: "/", maxAge: 0 });
  return response;
}
