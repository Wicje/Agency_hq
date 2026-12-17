import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import {
  magicLinkTokens,
  projectMembers,
  projects,
  sessions,
  users,
  type User,
} from "@/db/schema";
import { generateToken, newId, sha256, verifyPassword } from "@/lib/crypto";
import { siteConfig } from "@/lib/site-config";

export const SESSION_COOKIE_NAME = "hq_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

export function sanitizeRedirectPath(input: string | null | undefined, fallback = "/"): string {
  if (!input) return fallback;
  const trimmed = input.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  return trimmed;
}

export async function createSessionForUser(userId: string): Promise<{
  rawToken: string;
  expiresAt: Date;
}> {
  const db = await getDb();
  const rawToken = generateToken(32);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await db.insert(sessions).values({
    id: newId("ses"),
    userId,
    tokenHash: sha256(rawToken),
    expiresAt,
  });

  return { rawToken, expiresAt };
}

export async function setSessionCookie(rawToken: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const db = await getDb();
    await db.delete(sessions).where(eq(sessions.tokenHash, sha256(rawToken)));
  }
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getCurrentUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = await getDb();
  const now = new Date();
  const rows = await db
    .select({ user: users })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.tokenHash, sha256(rawToken)), gt(sessions.expiresAt, now)))
    .limit(1);

  return rows[0]?.user ?? null;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user || user.globalRole !== "admin") {
    redirect("/login?next=/hq");
  }
  return user;
}

export async function requireHqAccess(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/hq");
  }
  if (user.globalRole === "admin") {
    return user;
  }

  // Collaborators assigned to at least one project may access HQ
  const db = await getDb();
  const memberships = await db
    .select({ id: projectMembers.id, role: projectMembers.role })
    .from(projectMembers)
    .where(eq(projectMembers.userId, user.id));

  const isCollaborator = memberships.some(
    (m) => m.role === "owner" || m.role === "collaborator",
  );
  if (!isCollaborator) {
    redirect("/login?error=unauthorized");
  }
  return user;
}

export async function getUserProjectRole(
  user: User,
  projectId: string,
): Promise<"admin" | "owner" | "collaborator" | "client" | null> {
  if (user.globalRole === "admin") return "admin";
  const db = await getDb();
  const [membership] = await db
    .select({ role: projectMembers.role })
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, user.id)))
    .limit(1);
  return membership?.role ?? null;
}

export async function signInWithPassword(
  email: string,
  password: string,
): Promise<{ ok: true; user: User } | { ok: false; error: string }> {
  const db = await getDb();
  const normalized = email.trim().toLowerCase();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);

  if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: "Invalid email or password." };
  }

  const { rawToken, expiresAt } = await createSessionForUser(user.id);
  await setSessionCookie(rawToken, expiresAt);
  return { ok: true, user };
}

export async function createMagicLink(params: {
  email: string;
  redirectTo: string;
  projectId?: string | null;
  ttlMinutes?: number;
  baseUrl?: string;
}): Promise<{ rawToken: string; magicUrl: string; expiresAt: Date }> {
  const db = await getDb();
  const rawToken = generateToken(32);
  const ttlMs = (params.ttlMinutes ?? 60 * 48) * 60 * 1000;
  const expiresAt = new Date(Date.now() + ttlMs);
  const safeRedirect = sanitizeRedirectPath(params.redirectTo, "/");

  await db.insert(magicLinkTokens).values({
    id: newId("mlk"),
    email: params.email.trim().toLowerCase(),
    tokenHash: sha256(rawToken),
    redirectTo: safeRedirect,
    projectId: params.projectId ?? null,
    expiresAt,
  });

  const origin = (params.baseUrl || siteConfig.appUrl).replace(/\/$/, "");
  const magicUrl = `${origin}/api/auth/magic?token=${encodeURIComponent(rawToken)}`;

  return { rawToken, magicUrl, expiresAt };
}

export async function consumeMagicLink(rawToken: string): Promise<
  | { ok: true; user: User; redirectTo: string; sessionToken: string; expiresAt: Date }
  | { ok: false; error: string }
> {
  const db = await getDb();
  const now = new Date();
  const tokenHash = sha256(rawToken);

  const [record] = await db
    .select()
    .from(magicLinkTokens)
    .where(
      and(
        eq(magicLinkTokens.tokenHash, tokenHash),
        isNull(magicLinkTokens.consumedAt),
        gt(magicLinkTokens.expiresAt, now),
      ),
    )
    .limit(1);

  if (!record) {
    return { ok: false, error: "This magic link is invalid or has expired." };
  }

  // Mark consumed atomically
  const updated = await db
    .update(magicLinkTokens)
    .set({ consumedAt: now })
    .where(and(eq(magicLinkTokens.id, record.id), isNull(magicLinkTokens.consumedAt)))
    .returning();

  if (updated.length === 0) {
    return { ok: false, error: "This magic link has already been used." };
  }

  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, record.email))
    .limit(1);

  if (!user) {
    let fallbackName = record.email.split("@")[0] || "Client";
    if (record.projectId) {
      const [proj] = await db
        .select({ clientName: projects.clientName })
        .from(projects)
        .where(eq(projects.id, record.projectId))
        .limit(1);
      if (proj?.clientName) fallbackName = proj.clientName;
    }

    const [created] = await db
      .insert(users)
      .values({
        id: newId("usr"),
        email: record.email,
        name: fallbackName,
        globalRole: "member",
        showOnPublicSite: false,
      })
      .returning();
    user = created;
  }

  // Ensure client membership on the target project when scoped to a project
  if (record.projectId && user.globalRole !== "admin") {
    await db
      .insert(projectMembers)
      .values({
        id: newId("pm"),
        projectId: record.projectId,
        userId: user.id,
        role: "client",
        specialtyLabel: "Client",
      })
      .onConflictDoNothing();
  }

  const { rawToken: sessionToken, expiresAt } = await createSessionForUser(user.id);
  return {
    ok: true,
    user,
    redirectTo: sanitizeRedirectPath(record.redirectTo, "/"),
    sessionToken,
    expiresAt,
  };
}
