"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { getDb } from "@/db";
import { checklists, checkpoints, projects, proposals } from "@/db/schema";
import { getCurrentUser, getUserProjectRole } from "@/lib/auth";
import { reviewCheckpointAsClient } from "@/lib/checkpoints";
import { acceptProposalAsClient, toggleChecklistItem } from "@/lib/workflows";

export type PortalActionState = {
  ok?: boolean;
  error?: string;
  message?: string;
};

export async function acceptProposalPortalAction(
  _prev: PortalActionState,
  formData: FormData,
): Promise<PortalActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Your session expired. Please request a fresh magic link." };
  }

  const proposalId = String(formData.get("proposalId") || "");
  const slug = String(formData.get("projectSlug") || "");
  const signerName = String(formData.get("signerName") || user.name || "").trim();

  if (!proposalId || !signerName) {
    return { ok: false, error: "Please enter your full name to accept the proposal." };
  }

  const db = await getDb();
  const [proposal] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, proposalId))
    .limit(1);

  if (!proposal) {
    return { ok: false, error: "Proposal not found." };
  }

  const role = await getUserProjectRole(user, proposal.projectId);
  if (!role) {
    return { ok: false, error: "You do not have permission to accept this proposal." };
  }

  if (proposal.status !== "sent") {
    return { ok: false, error: "This proposal is no longer awaiting acceptance." };
  }

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const origin = host ? `${proto}://${host}` : undefined;
  const signerIp = hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() || null;

  await acceptProposalAsClient({
    proposalId: proposal.id,
    signerName,
    signerIp,
    baseUrl: origin,
  });

  revalidatePath(`/portal/${slug}`);
  revalidatePath("/hq");
  revalidatePath("/hq/projects");
  revalidatePath(`/hq/projects/${proposal.projectId}`);
  revalidatePath("/hq/leads");

  return {
    ok: true,
    message: "Proposal accepted! Your onboarding checklist is ready below.",
  };
}

export async function toggleClientChecklistAction(formData: FormData): Promise<void> {
  const user = await getCurrentUser();
  if (!user) return;

  const itemId = String(formData.get("itemId") || "");
  const slug = String(formData.get("projectSlug") || "");
  const completed = String(formData.get("completed") || "") === "true";
  if (!itemId) return;

  const db = await getDb();
  const [item] = await db.select().from(checklists).where(eq(checklists.id, itemId)).limit(1);
  if (!item) return;

  const role = await getUserProjectRole(user, item.projectId);
  if (!role) return;

  // Clients may only toggle items assigned to the client side
  if (role === "client" && item.ownerSide !== "client") return;

  await toggleChecklistItem(item.id, completed);

  const [proj] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(eq(projects.id, item.projectId))
    .limit(1);

  revalidatePath(`/portal/${slug}`);
  if (proj) {
    revalidatePath(`/hq/projects/${proj.id}`);
  }
}

export async function reviewCheckpointPortalAction(
  _prev: PortalActionState,
  formData: FormData,
): Promise<PortalActionState> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, error: "Your session expired. Please open a fresh magic link." };
  }

  const checkpointId = String(formData.get("checkpointId") || "");
  const slug = String(formData.get("projectSlug") || "");
  const decision = String(formData.get("decision") || "") as "approved" | "changes_requested";
  const feedbackBody = String(formData.get("feedbackBody") || "").trim();

  if (!checkpointId || (decision !== "approved" && decision !== "changes_requested")) {
    return { ok: false, error: "Invalid review action." };
  }

  const db = await getDb();
  const [chk] = await db
    .select()
    .from(checkpoints)
    .where(eq(checkpoints.id, checkpointId))
    .limit(1);

  if (!chk) {
    return { ok: false, error: "Checkpoint not found." };
  }

  const role = await getUserProjectRole(user, chk.projectId);
  if (!role) {
    return { ok: false, error: "You do not have access to review this checkpoint." };
  }

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  const origin = host ? `${proto}://${host}` : undefined;

  try {
    await reviewCheckpointAsClient({
      checkpointId: chk.id,
      authorUserId: user.id,
      authorName: user.name || user.email,
      decision,
      feedbackBody,
      baseUrl: origin,
    });

    revalidatePath(`/portal/${slug}`);
    revalidatePath("/hq");
    revalidatePath(`/hq/projects/${chk.projectId}`);
    revalidatePath("/hq/outbox");

    return {
      ok: true,
      message:
        decision === "approved"
          ? "Checkpoint approved — thank you! The studio has been notified."
          : "Feedback received — we've logged your requested changes and notified the studio.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not submit review.",
    };
  }
}
