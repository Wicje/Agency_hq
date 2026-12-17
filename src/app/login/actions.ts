"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/db";
import { projects } from "@/db/schema";
import { createMagicLink, sanitizeRedirectPath, signInWithPassword } from "@/lib/auth";
import { sendMagicLinkEmail } from "@/lib/email";

export type LoginActionState = {
  error?: string;
  success?: string;
  devMagicUrl?: string;
};

async function getOriginFromHeaders(): Promise<string> {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  return host ? `${proto}://${host}` : "";
}

export async function loginAdminAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const nextPath = sanitizeRedirectPath(String(formData.get("next") || "/hq"), "/hq");

  if (!email || !password) {
    return { error: "Enter both email and password." };
  }

  const result = await signInWithPassword(email, password);
  if (!result.ok) {
    return { error: result.error };
  }

  redirect(nextPath);
}

export async function requestMagicLinkAction(
  _prevState: LoginActionState,
  formData: FormData,
): Promise<LoginActionState> {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const requestedNext = String(formData.get("next") || "");

  if (!email || !email.includes("@")) {
    return { error: "Enter a valid email address." };
  }

  const db = await getDb();
  const [matchedProject] = await db
    .select()
    .from(projects)
    .where(eq(projects.clientEmail, email))
    .limit(1);

  if (!matchedProject) {
    return {
      success:
        "If an active client portal is linked to that email, a one-click sign-in link has been sent.",
    };
  }

  const origin = await getOriginFromHeaders();
  const redirectTo = sanitizeRedirectPath(
    requestedNext || `/portal/${matchedProject.slug}`,
    `/portal/${matchedProject.slug}`,
  );

  const { magicUrl } = await createMagicLink({
    email,
    redirectTo,
    projectId: matchedProject.id,
    ttlMinutes: 30,
    baseUrl: origin || undefined,
  });

  const emailRes = await sendMagicLinkEmail({
    email,
    magicLinkUrl: magicUrl,
    projectName: matchedProject.name,
  });

  return {
    success: `We sent a 1-click sign-in link to ${email}. Check your inbox to open ${matchedProject.name}.`,
    devMagicUrl: emailRes.provider === "dev_outbox" ? magicUrl : undefined,
  };
}
