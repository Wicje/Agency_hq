import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { generateToken } from "@/lib/crypto";
import { buildGoogleAuthUrl, isGoogleOAuthConfigured } from "@/lib/integrations/google";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user || user.globalRole !== "admin") {
    return NextResponse.redirect(new URL("/login?next=/hq/calendar", request.url));
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(
      new URL("/hq/calendar?error=google_not_configured", request.url),
    );
  }

  const state = generateToken(24);
  const origin = new URL(request.url).origin;
  const authUrl = buildGoogleAuthUrl({ state, origin });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set("hq_google_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return response;
}
