import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { oauthTokens } from "@/db/schema";
import { decryptSecret, encryptSecret, newId } from "@/lib/crypto";
import { siteConfig } from "@/lib/site-config";

export const GOOGLE_OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/gmail.modify",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim(),
  );
}

export function getGoogleRedirectUri(origin?: string): string {
  const base = (origin || siteConfig.appUrl).replace(/\/$/, "");
  return `${base}/api/oauth/google/callback`;
}

export function buildGoogleAuthUrl(params: { state: string; origin?: string }): string {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error("GOOGLE_CLIENT_ID is not configured.");
  }

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", getGoogleRedirectUri(params.origin));
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", GOOGLE_OAUTH_SCOPES);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", params.state);
  return url.toString();
}

export async function saveGoogleTokens(params: {
  userId: string;
  accountEmail?: string | null;
  accessToken: string;
  refreshToken?: string | null;
  expiresInSeconds?: number;
  scopes?: string;
}) {
  const db = await getDb();
  const expiresAt = params.expiresInSeconds
    ? new Date(Date.now() + params.expiresInSeconds * 1000)
    : null;

  const [existing] = await db
    .select()
    .from(oauthTokens)
    .where(and(eq(oauthTokens.userId, params.userId), eq(oauthTokens.provider, "google")))
    .limit(1);

  const accessTokenEnc = encryptSecret(params.accessToken);
  const refreshTokenEnc = params.refreshToken
    ? encryptSecret(params.refreshToken)
    : existing?.refreshTokenEnc ?? null;

  if (existing) {
    await db
      .update(oauthTokens)
      .set({
        accountEmail: params.accountEmail ?? existing.accountEmail,
        accessTokenEnc,
        refreshTokenEnc,
        expiresAt,
        scopes: params.scopes || existing.scopes,
        status: "active",
        updatedAt: new Date(),
      })
      .where(eq(oauthTokens.id, existing.id));
  } else {
    await db.insert(oauthTokens).values({
      id: newId("oat"),
      userId: params.userId,
      provider: "google",
      accountEmail: params.accountEmail ?? null,
      accessTokenEnc,
      refreshTokenEnc,
      expiresAt,
      scopes: params.scopes || GOOGLE_OAUTH_SCOPES,
      status: "active",
    });
  }
}

export async function getGoogleConnectionStatus(userId: string): Promise<{
  configured: boolean;
  connected: boolean;
  status: "disconnected" | "active" | "reconnect_required";
  accountEmail: string | null;
}> {
  const configured = isGoogleOAuthConfigured();
  const db = await getDb();
  const [token] = await db
    .select()
    .from(oauthTokens)
    .where(and(eq(oauthTokens.userId, userId), eq(oauthTokens.provider, "google")))
    .limit(1);

  if (!token) {
    return { configured, connected: false, status: "disconnected", accountEmail: null };
  }

  return {
    configured,
    connected: token.status === "active",
    status: token.status,
    accountEmail: token.accountEmail,
  };
}

export async function disconnectGoogle(userId: string): Promise<void> {
  const db = await getDb();
  await db
    .delete(oauthTokens)
    .where(and(eq(oauthTokens.userId, userId), eq(oauthTokens.provider, "google")));
}

export async function getValidGoogleAccessToken(userId: string): Promise<string | null> {
  const db = await getDb();
  const [record] = await db
    .select()
    .from(oauthTokens)
    .where(and(eq(oauthTokens.userId, userId), eq(oauthTokens.provider, "google")))
    .limit(1);

  if (!record || record.status === "reconnect_required") {
    return null;
  }

  const fiveMinutesMs = 5 * 60 * 1000;
  const isExpired =
    record.expiresAt && record.expiresAt.getTime() - Date.now() < fiveMinutesMs;

  if (!isExpired) {
    return decryptSecret(record.accessTokenEnc);
  }

  if (!record.refreshTokenEnc || !isGoogleOAuthConfigured()) {
    await db
      .update(oauthTokens)
      .set({ status: "reconnect_required", updatedAt: new Date() })
      .where(eq(oauthTokens.id, record.id));
    return null;
  }

  try {
    const refreshToken = decryptSecret(record.refreshTokenEnc);
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    if (!res.ok) {
      await db
        .update(oauthTokens)
        .set({ status: "reconnect_required", updatedAt: new Date() })
        .where(eq(oauthTokens.id, record.id));
      return null;
    }

    const data = (await res.json()) as {
      access_token: string;
      expires_in?: number;
      scope?: string;
    };

    await saveGoogleTokens({
      userId,
      accessToken: data.access_token,
      expiresInSeconds: data.expires_in ?? 3500,
      scopes: data.scope,
    });

    return data.access_token;
  } catch (err) {
    console.warn("[google-oauth] Token refresh failed:", err);
    await db
      .update(oauthTokens)
      .set({ status: "reconnect_required", updatedAt: new Date() })
      .where(eq(oauthTokens.id, record.id));
    return null;
  }
}
