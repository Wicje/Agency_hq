"use server";

import { count, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { getDb } from "@/db";
import { checkpoints, projectIntegrations, projects } from "@/db/schema";
import {
  addProjectAsset,
  deleteProjectAsset,
  inviteCollaboratorToProject,
  removeCollaboratorFromProject,
  saveProjectCaseStudy,
  toggleAssetVisibility,
} from "@/lib/agency-scale";
import { draftCheckpointFromActivity } from "@/lib/ai-checkpoints";
import { createMagicLink, requireAdmin } from "@/lib/auth";
import { SPECIALTIES, type Specialty } from "@/lib/domain";
import {
  convertFeedbackToGitHubIssue,
  getUnannouncedActivity,
  publishCheckpoint,
  simulateBuildActivity,
  toggleFeedbackResolved,
  updateProjectIntegrations,
} from "@/lib/checkpoints";
import {
  createCalendarEvent,
  deleteCalendarEvent,
  rescheduleCalendarEvent,
} from "@/lib/integrations/calendar";
import { replyToGmailThread } from "@/lib/integrations/gmail";
import { triggerVercelAction } from "@/lib/integrations/vercel";
import {
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type ProjectStatus,
  type ProjectType,
  type ProposalMilestone,
} from "@/lib/domain";
import { sendMagicLinkEmail } from "@/lib/email";
import {
  approveAndSendProposal,
  createManualProject,
  toggleChecklistItem,
  updateProjectStatus,
  updateProposalDetails,
} from "@/lib/workflows";

async function getOriginFromHeaders(): Promise<string | undefined> {
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "http";
  return host ? `${proto}://${host}` : undefined;
}

export type ActionFeedback = {
  ok?: boolean;
  error?: string;
  message?: string;
  magicUrl?: string;
};

export async function createProjectAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const admin = await requireAdmin();

  try {
    const typeVal = String(formData.get("type") || "client") as ProjectType;
    const statusVal = String(formData.get("status") || "active") as ProjectStatus;

    const created = await createManualProject(
      {
        name: String(formData.get("name") || ""),
        type: PROJECT_TYPES.includes(typeVal) ? typeVal : "client",
        status: PROJECT_STATUSES.includes(statusVal) ? statusVal : "active",
        summary: String(formData.get("summary") || ""),
        clientName: String(formData.get("clientName") || ""),
        clientEmail: String(formData.get("clientEmail") || ""),
        clientCompany: String(formData.get("clientCompany") || ""),
        githubRepoFullName: String(formData.get("githubRepoFullName") || ""),
        figmaUrl: String(formData.get("figmaUrl") || ""),
      },
      admin.id,
    );

    revalidatePath("/hq");
    revalidatePath("/hq/projects");
    redirect(`/hq/projects/${created.projectId}`);
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Invalid project fields." };
    }
    throw err;
  }
}

export async function updateProjectStatusAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const projectId = String(formData.get("projectId") || "");
  const status = String(formData.get("status") || "") as ProjectStatus;
  if (!projectId || !PROJECT_STATUSES.includes(status)) return;

  await updateProjectStatus(projectId, status);
  revalidatePath("/hq");
  revalidatePath("/hq/projects");
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function saveProposalAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();

  try {
    const proposalId = String(formData.get("proposalId") || "");
    const projectId = String(formData.get("projectId") || "");
    const milestonesRaw = String(formData.get("milestonesJson") || "[]");
    const milestones = JSON.parse(milestonesRaw) as ProposalMilestone[];

    await updateProposalDetails(proposalId, {
      title: String(formData.get("title") || ""),
      priceDisplay: String(formData.get("priceDisplay") || ""),
      timelineDisplay: String(formData.get("timelineDisplay") || ""),
      scopeMd: String(formData.get("scopeMd") || ""),
      externalInvoiceUrl: String(formData.get("externalInvoiceUrl") || ""),
      milestones,
    });

    revalidatePath(`/hq/projects/${projectId}`);
    revalidatePath("/hq/leads");
    return { ok: true, message: "Proposal saved." };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Please verify proposal fields." };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Failed to save proposal." };
  }
}

export async function approveAndSendProposalAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();

  try {
    const proposalId = String(formData.get("proposalId") || "");
    const projectId = String(formData.get("projectId") || "");
    const milestonesRaw = formData.get("milestonesJson");

    // Persist any unsaved edits before sending
    if (milestonesRaw) {
      const milestones = JSON.parse(String(milestonesRaw)) as ProposalMilestone[];
      await updateProposalDetails(proposalId, {
        title: String(formData.get("title") || ""),
        priceDisplay: String(formData.get("priceDisplay") || ""),
        timelineDisplay: String(formData.get("timelineDisplay") || ""),
        scopeMd: String(formData.get("scopeMd") || ""),
        externalInvoiceUrl: String(formData.get("externalInvoiceUrl") || ""),
        milestones,
      });
    }

    const origin = await getOriginFromHeaders();
    const res = await approveAndSendProposal(proposalId, origin);

    revalidatePath("/hq");
    revalidatePath("/hq/projects");
    revalidatePath(`/hq/projects/${projectId}`);
    revalidatePath("/hq/leads");
    revalidatePath("/hq/outbox");

    return {
      ok: true,
      message: "Proposal approved and emailed to client with a 1-click portal magic link.",
      magicUrl: res.magicUrl,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not send proposal.",
    };
  }
}

export async function toggleChecklistItemAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const itemId = String(formData.get("itemId") || "");
  const projectId = String(formData.get("projectId") || "");
  const completed = String(formData.get("completed") || "") === "true";

  if (!itemId) return;
  await toggleChecklistItem(itemId, completed);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function generateClientPortalLinkAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  const projectId = String(formData.get("projectId") || "");
  const db = await getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);

  if (!project || !project.clientEmail) {
    return { ok: false, error: "Add a client email to this project first." };
  }

  const origin = await getOriginFromHeaders();
  const { magicUrl } = await createMagicLink({
    email: project.clientEmail,
    redirectTo: `/portal/${project.slug}`,
    projectId: project.id,
    ttlMinutes: 60 * 48,
    baseUrl: origin,
  });

  await sendMagicLinkEmail({
    email: project.clientEmail,
    magicLinkUrl: magicUrl,
    projectName: project.name,
  });

  revalidatePath("/hq/outbox");
  return {
    ok: true,
    message: `Fresh magic link emailed to ${project.clientEmail}.`,
    magicUrl,
  };
}

export async function draftCheckpointAction(input: {
  projectId: string;
  selectedEventIds: string[];
}): Promise<{
  title: string;
  summaryMd: string;
  previewUrl: string | null;
  aiGenerated: boolean;
}> {
  await requireAdmin();
  const db = await getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    throw new Error("Project not found.");
  }

  const [{ value: existingCount }] = await db
    .select({ value: count() })
    .from(checkpoints)
    .where(eq(checkpoints.projectId, project.id));

  const unannounced = await getUnannouncedActivity(project.id);
  const chosen =
    input.selectedEventIds.length > 0
      ? unannounced.filter((e) => input.selectedEventIds.includes(e.id))
      : unannounced;

  const latestPreview =
    chosen.find((e) => e.source === "vercel" && e.url)?.url ||
    unannounced.find((e) => e.source === "vercel" && e.url)?.url ||
    null;

  return draftCheckpointFromActivity({
    projectName: project.name,
    checkpointNumber: existingCount + 1,
    events: chosen,
    latestPreviewUrl: latestPreview,
  });
}

export async function publishCheckpointAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const title = String(formData.get("title") || "");
    const summaryMd = String(formData.get("summaryMd") || "");
    const previewUrl = String(formData.get("previewUrl") || "");
    const figmaEmbedUrl = String(formData.get("figmaEmbedUrl") || "");
    const eventIdsRaw = String(formData.get("includedEventIds") || "[]");
    const includedEventIds = JSON.parse(eventIdsRaw) as string[];

    const origin = await getOriginFromHeaders();
    const res = await publishCheckpoint(
      {
        projectId,
        title,
        summaryMd,
        previewUrl,
        figmaEmbedUrl,
        includedEventIds,
      },
      origin,
    );

    revalidatePath("/hq");
    revalidatePath("/hq/projects");
    revalidatePath(`/hq/projects/${projectId}`);
    revalidatePath("/hq/outbox");
    revalidatePath(`/portal/${res.projectSlug}`);

    return {
      ok: true,
      message: res.magicUrl
        ? "Checkpoint published and emailed to client with a 1-click portal link."
        : "Checkpoint published to project timeline.",
      magicUrl: res.magicUrl,
    };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Invalid checkpoint fields." };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to publish checkpoint.",
    };
  }
}

export async function saveIntegrationsAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const notionRaw = String(formData.get("notionLinksJson") || "[]");
    const notionPageLinks = JSON.parse(notionRaw) as Array<{ title: string; url: string }>;
    const gmailRaw = String(formData.get("gmailFilterAddresses") || "");
    const gmailFilterAddresses = gmailRaw
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    await updateProjectIntegrations(projectId, {
      githubRepoFullName: String(formData.get("githubRepoFullName") || ""),
      vercelProjectId: String(formData.get("vercelProjectId") || ""),
      vercelTeamId: String(formData.get("vercelTeamId") || ""),
      figmaUrl: String(formData.get("figmaUrl") || ""),
      notionPageLinks: notionPageLinks.filter((n) => n.title.trim() && n.url.trim()),
      gmailFilterAddresses,
    });

    revalidatePath(`/hq/projects/${projectId}`);
    return { ok: true, message: "Stack bindings saved." };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Please check URLs and emails." };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save bindings.",
    };
  }
}

export async function simulateBuildActivityAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const projectId = String(formData.get("projectId") || "");
  if (!projectId) return;
  await simulateBuildActivity(projectId);
  revalidatePath("/hq");
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function vercelDeploymentAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const deploymentId = String(formData.get("deploymentId") || "");
    const deploymentUrl = String(formData.get("deploymentUrl") || "");
    const actionType = String(formData.get("actionType") || "redeploy") as "redeploy" | "promote";

    const db = await getDb();
    const [binding] = await db
      .select()
      .from(projectIntegrations)
      .where(eq(projectIntegrations.projectId, projectId))
      .limit(1);

    const res = await triggerVercelAction({
      action: actionType,
      hqProjectId: projectId,
      vercelProjectId: binding?.vercelProjectId,
      vercelTeamId: binding?.vercelTeamId,
      deploymentId,
      deploymentUrl,
    });

    revalidatePath(`/hq/projects/${projectId}`);
    return { ok: true, message: res.message };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Vercel deployment action failed.",
    };
  }
}

export async function convertFeedbackToIssueAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const feedbackId = String(formData.get("feedbackId") || "");
  const projectId = String(formData.get("projectId") || "");
  if (!feedbackId) return;
  await convertFeedbackToGitHubIssue(feedbackId);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function toggleFeedbackResolvedAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const feedbackId = String(formData.get("feedbackId") || "");
  const projectId = String(formData.get("projectId") || "");
  const resolved = String(formData.get("resolved") || "") === "true";
  if (!feedbackId) return;
  await toggleFeedbackResolved(feedbackId, resolved);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function createCalendarEventAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const admin = await requireAdmin();
  try {
    const attendeesRaw = String(formData.get("attendees") || "");
    const attendees = attendeesRaw
      .split(/[,\n]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await createCalendarEvent(admin.id, {
      title: String(formData.get("title") || ""),
      startAt: String(formData.get("startAt") || ""),
      endAt: String(formData.get("endAt") || ""),
      description: String(formData.get("description") || ""),
      location: String(formData.get("location") || ""),
      attendees,
      projectId: String(formData.get("projectId") || "") || null,
    });

    revalidatePath("/hq");
    revalidatePath("/hq/calendar");
    return {
      ok: true,
      message:
        res.source === "google_calendar"
          ? "Event scheduled in Google Calendar."
          : "Event scheduled in HQ Calendar.",
    };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Invalid event details." };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not schedule event.",
    };
  }
}

export async function rescheduleCalendarEventAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const eventId = String(formData.get("eventId") || "");
  const startAt = String(formData.get("startAt") || "");
  const endAt = String(formData.get("endAt") || "");
  if (!eventId || !startAt || !endAt) return;
  await rescheduleCalendarEvent({ userId: admin.id, eventId, startAt, endAt });
  revalidatePath("/hq");
  revalidatePath("/hq/calendar");
}

export async function deleteCalendarEventAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const eventId = String(formData.get("eventId") || "");
  if (!eventId) return;
  await deleteCalendarEvent(admin.id, eventId);
  revalidatePath("/hq");
  revalidatePath("/hq/calendar");
}

export async function replyGmailThreadAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const admin = await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "") || null;
    const res = await replyToGmailThread({
      userId: admin.id,
      senderName: admin.name,
      senderEmail: admin.email,
      threadId: String(formData.get("threadId") || ""),
      toEmail: String(formData.get("toEmail") || ""),
      subject: String(formData.get("subject") || ""),
      bodyText: String(formData.get("bodyText") || ""),
      projectId,
      inReplyTo: String(formData.get("inReplyTo") || "") || undefined,
    });

    revalidatePath("/hq/comms");
    revalidatePath("/hq/outbox");
    if (projectId) revalidatePath(`/hq/projects/${projectId}`);

    return {
      ok: true,
      message:
        res.mode === "gmail_api"
          ? "Threaded reply sent via Gmail."
          : "Reply logged in HQ Comms & Email Outbox.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to send reply.",
    };
  }
}

export async function inviteCollaboratorAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const specialtyRaw = String(formData.get("specialty") || "frontend") as Specialty;
    const origin = await getOriginFromHeaders();

    const res = await inviteCollaboratorToProject(
      {
        projectId,
        name: String(formData.get("name") || ""),
        email: String(formData.get("email") || ""),
        specialty: SPECIALTIES.includes(specialtyRaw) ? specialtyRaw : "frontend",
        bio: String(formData.get("bio") || ""),
        showOnPublicSite: formData.get("showOnPublicSite") === "on",
      },
      origin,
    );

    revalidatePath(`/hq/projects/${projectId}`);
    revalidatePath("/hq/outbox");
    revalidatePath("/");
    return {
      ok: true,
      message: "Collaborator invited with a project-scoped magic link.",
      magicUrl: res.magicUrl,
    };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Invalid collaborator details." };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not invite collaborator.",
    };
  }
}

export async function removeCollaboratorAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const projectId = String(formData.get("projectId") || "");
  const userId = String(formData.get("userId") || "");
  if (!projectId || !userId) return;
  await removeCollaboratorFromProject(projectId, userId);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function addProjectAssetAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  const admin = await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const visibility =
      String(formData.get("visibility") || "client") === "internal" ? "internal" : "client";

    await addProjectAsset(
      {
        projectId,
        name: String(formData.get("name") || ""),
        url: String(formData.get("url") || ""),
        mimeType: String(formData.get("mimeType") || "link/deliverable"),
        visibility,
      },
      admin.id,
    );

    revalidatePath(`/hq/projects/${projectId}`);
    return { ok: true, message: "Deliverable added." };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Invalid deliverable URL." };
    }
    return { ok: false, error: err instanceof Error ? err.message : "Could not add asset." };
  }
}

export async function toggleAssetVisibilityAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const assetId = String(formData.get("assetId") || "");
  const projectId = String(formData.get("projectId") || "");
  const nextVisibility =
    String(formData.get("visibility") || "client") === "internal" ? "internal" : "client";
  if (!assetId) return;
  await toggleAssetVisibility(assetId, nextVisibility);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function deleteProjectAssetAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const assetId = String(formData.get("assetId") || "");
  const projectId = String(formData.get("projectId") || "");
  if (!assetId) return;
  await deleteProjectAsset(assetId);
  revalidatePath(`/hq/projects/${projectId}`);
}

export async function saveCaseStudyAction(
  _prev: ActionFeedback,
  formData: FormData,
): Promise<ActionFeedback> {
  await requireAdmin();
  try {
    const projectId = String(formData.get("projectId") || "");
    const techStack = String(formData.get("techStack") || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const updated = await saveProjectCaseStudy({
      projectId,
      tagline: String(formData.get("tagline") || ""),
      challenge: String(formData.get("challenge") || ""),
      solution: String(formData.get("solution") || ""),
      outcome: String(formData.get("outcome") || ""),
      techStack: techStack.length > 0 ? techStack : ["Next.js", "TypeScript"],
      metrics: String(formData.get("metrics") || ""),
      liveUrl: String(formData.get("liveUrl") || ""),
      year: String(formData.get("year") || String(new Date().getFullYear())),
      isPublicCaseStudy: formData.get("isPublicCaseStudy") === "on",
    });

    revalidatePath("/");
    if (updated?.slug) revalidatePath(`/work/${updated.slug}`);
    revalidatePath(`/hq/projects/${projectId}`);
    return {
      ok: true,
      message: updated?.isPublicCaseStudy
        ? `Published to Public Showroom (/work/${updated.slug}).`
        : "Case study draft saved.",
    };
  } catch (err) {
    if (err instanceof ZodError) {
      return { ok: false, error: err.issues[0]?.message || "Please complete case study fields." };
    }
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not save case study.",
    };
  }
}
