import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  activityEvents,
  checkpoints,
  feedbackItems,
  projectIntegrations,
  projects,
} from "@/db/schema";
import { createMagicLink } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import {
  sendCheckpointDecisionEmailToFounder,
  sendCheckpointPublishedEmail,
} from "@/lib/email";
import { createGitHubIssueFromFeedback } from "@/lib/integrations/github";
import { siteConfig } from "@/lib/site-config";

export const UpdateIntegrationsSchema = z.object({
  githubRepoFullName: z.string().trim().max(180).optional().default(""),
  vercelProjectId: z.string().trim().max(120).optional().default(""),
  vercelTeamId: z.string().trim().max(120).optional().default(""),
  figmaUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => !v || /^https?:\/\//i.test(v), "Figma URL must start with https://")
    .optional()
    .default(""),
  notionPageLinks: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        url: z.string().trim().url(),
      }),
    )
    .default([]),
  gmailFilterAddresses: z.array(z.string().trim().email()).default([]),
});

export async function updateProjectIntegrations(
  projectId: string,
  rawInput: z.infer<typeof UpdateIntegrationsSchema>,
) {
  const input = UpdateIntegrationsSchema.parse(rawInput);
  const db = await getDb();

  const [existing] = await db
    .select()
    .from(projectIntegrations)
    .where(eq(projectIntegrations.projectId, projectId))
    .limit(1);

  const values = {
    githubRepoFullName: input.githubRepoFullName || null,
    vercelProjectId: input.vercelProjectId || null,
    vercelTeamId: input.vercelTeamId || null,
    figmaUrl: input.figmaUrl || null,
    notionPageLinksJson: input.notionPageLinks,
    gmailFilterAddressesJson: input.gmailFilterAddresses.map((e) => e.toLowerCase()),
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(projectIntegrations)
      .set(values)
      .where(eq(projectIntegrations.id, existing.id));
  } else {
    await db.insert(projectIntegrations).values({
      id: newId("int"),
      projectId,
      ...values,
    });
  }
}

export async function simulateBuildActivity(projectId: string) {
  const db = await getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  if (!project) throw new Error("Project not found.");

  const [binding] = await db
    .select()
    .from(projectIntegrations)
    .where(eq(projectIntegrations.projectId, projectId))
    .limit(1);

  const repo = binding?.githubRepoFullName || `studio-hq/${project.slug}`;
  const prNum = Math.floor(20 + Math.random() * 70);
  const previewUrl = `https://${project.slug}-git-preview.vercel.app`;

  await db.insert(activityEvents).values([
    {
      id: newId("evt"),
      projectId,
      source: "github",
      eventType: "pull_request.merged",
      title: `PR #${prNum} merged: Shipped responsive dashboard & interactive review flow`,
      url: `https://github.com/${repo}/pull/${prNum}`,
      metadataJson: { repo, prNumber: prNum, merged: true },
    },
    {
      id: newId("evt"),
      projectId,
      source: "vercel",
      eventType: "deployment.ready",
      title: `Preview deployment ready (feat/review-flow)`,
      url: previewUrl,
      metadataJson: {
        deploymentId: newId("dpl"),
        state: "READY",
        target: "preview",
        branch: "feat/review-flow",
        commitMessage: `Shipped responsive dashboard & interactive review flow (#${prNum})`,
      },
    },
  ]);

  return { previewUrl, prNum };
}

export const PublishCheckpointSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(3, "Checkpoint title is required.").max(180),
  summaryMd: z.string().trim().min(10, "Include a brief update summary.").max(6000),
  previewUrl: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\//i.test(v), "Preview URL must start with http:// or https://")
    .optional()
    .default(""),
  figmaEmbedUrl: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\//i.test(v), "Figma URL must start with http:// or https://")
    .optional()
    .default(""),
  includedEventIds: z.array(z.string()).default([]),
});

export async function publishCheckpoint(
  rawInput: z.infer<typeof PublishCheckpointSchema>,
  baseUrl?: string,
) {
  const input = PublishCheckpointSchema.parse(rawInput);
  const db = await getDb();

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    throw new Error("Project not found.");
  }

  const now = new Date();
  const checkpointId = newId("chk");

  await db.insert(checkpoints).values({
    id: checkpointId,
    projectId: project.id,
    title: input.title,
    summaryMd: input.summaryMd,
    previewUrl: input.previewUrl || null,
    figmaEmbedUrl: input.figmaEmbedUrl || null,
    status: "published",
    publishedAt: now,
  });

  if (input.includedEventIds.length > 0) {
    await db
      .update(activityEvents)
      .set({ includedInCheckpointId: checkpointId })
      .where(
        and(
          eq(activityEvents.projectId, project.id),
          inArray(activityEvents.id, input.includedEventIds),
          isNull(activityEvents.includedInCheckpointId),
        ),
      );
  }

  // Update project communication heartbeat (clears stale-client alert!)
  await db
    .update(projects)
    .set({
      lastCheckpointAt: now,
      updatedAt: now,
    })
    .where(eq(projects.id, project.id));

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: project.id,
    source: "hq",
    eventType: "checkpoint.published",
    title: `Published client checkpoint: ${input.title}`,
  });

  let magicUrl: string | undefined;
  if (project.clientEmail) {
    const link = await createMagicLink({
      email: project.clientEmail,
      redirectTo: `/portal/${project.slug}#checkpoint-${checkpointId}`,
      projectId: project.id,
      ttlMinutes: 60 * 48,
      baseUrl,
    });
    magicUrl = link.magicUrl;

    await sendCheckpointPublishedEmail({
      clientEmail: project.clientEmail,
      clientName: project.clientName || "there",
      projectName: project.name,
      checkpointTitle: input.title,
      summaryPreview: input.summaryMd.replace(/[#*`]/g, "").trim(),
      magicLinkUrl: magicUrl,
    });
  }

  return { checkpointId, projectSlug: project.slug, magicUrl };
}

export async function reviewCheckpointAsClient(params: {
  checkpointId: string;
  authorUserId: string;
  authorName: string;
  decision: "approved" | "changes_requested";
  feedbackBody?: string;
  baseUrl?: string;
}) {
  const db = await getDb();
  const [checkpoint] = await db
    .select()
    .from(checkpoints)
    .where(eq(checkpoints.id, params.checkpointId))
    .limit(1);

  if (!checkpoint) {
    throw new Error("Checkpoint not found.");
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, checkpoint.projectId))
    .limit(1);

  if (!project) {
    throw new Error("Project not found.");
  }

  const cleanFeedback = params.feedbackBody?.trim() || "";
  if (params.decision === "changes_requested" && cleanFeedback.length < 3) {
    throw new Error("Please describe what you'd like changed so we can act on it quickly.");
  }

  const now = new Date();
  await db
    .update(checkpoints)
    .set({
      status: params.decision,
      decidedAt: now,
    })
    .where(eq(checkpoints.id, checkpoint.id));

  let feedbackId: string | undefined;
  if (cleanFeedback) {
    feedbackId = newId("fbk");
    await db.insert(feedbackItems).values({
      id: feedbackId,
      checkpointId: checkpoint.id,
      projectId: project.id,
      authorUserId: params.authorUserId,
      body: cleanFeedback,
      status: "open",
    });
  }

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: project.id,
    source: "hq",
    eventType:
      params.decision === "approved" ? "checkpoint.approved" : "checkpoint.changes_requested",
    title:
      params.decision === "approved"
        ? `${params.authorName} approved "${checkpoint.title}"`
        : `${params.authorName} requested changes on "${checkpoint.title}"`,
  });

  const origin = (params.baseUrl || siteConfig.appUrl).replace(/\/$/, "");
  await sendCheckpointDecisionEmailToFounder({
    clientName: params.authorName,
    projectName: project.name,
    checkpointTitle: checkpoint.title,
    decision: params.decision,
    feedbackBody: cleanFeedback || null,
    projectUrl: `${origin}/hq/projects/${project.id}`,
  });

  return { checkpointId: checkpoint.id, feedbackId, decision: params.decision };
}

export async function convertFeedbackToGitHubIssue(feedbackId: string) {
  const db = await getDb();
  const [item] = await db
    .select()
    .from(feedbackItems)
    .where(eq(feedbackItems.id, feedbackId))
    .limit(1);

  if (!item) throw new Error("Feedback item not found.");

  const [[project], [checkpoint], [binding]] = await Promise.all([
    db.select().from(projects).where(eq(projects.id, item.projectId)).limit(1),
    db.select().from(checkpoints).where(eq(checkpoints.id, item.checkpointId)).limit(1),
    db
      .select()
      .from(projectIntegrations)
      .where(eq(projectIntegrations.projectId, item.projectId))
      .limit(1),
  ]);

  const repoFullName = binding?.githubRepoFullName || `studio-hq/${project?.slug || "project"}`;
  const title = `[Client Feedback] ${checkpoint?.title || "Checkpoint"}: ${item.body.slice(0, 64)}`;
  const body = [
    `### Client Feedback from Agency HQ`,
    `- **Project:** ${project?.name || item.projectId}`,
    `- **Checkpoint:** ${checkpoint?.title || item.checkpointId}`,
    ``,
    `### Requested Change`,
    item.body,
  ].join("\n");

  const result = await createGitHubIssueFromFeedback({ repoFullName, title, body });

  await db
    .update(feedbackItems)
    .set({ githubIssueUrl: result.issueUrl })
    .where(eq(feedbackItems.id, item.id));

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: item.projectId,
    source: "github",
    eventType: "issue.created_from_feedback",
    title: `Linked client feedback to GitHub Issue (${repoFullName})`,
    url: result.issueUrl,
  });

  return result;
}

export async function toggleFeedbackResolved(feedbackId: string, resolved: boolean) {
  const db = await getDb();
  await db
    .update(feedbackItems)
    .set({ status: resolved ? "resolved" : "open" })
    .where(eq(feedbackItems.id, feedbackId));
}

export async function getUnannouncedActivity(projectId: string) {
  const db = await getDb();
  return db
    .select()
    .from(activityEvents)
    .where(
      and(
        eq(activityEvents.projectId, projectId),
        isNull(activityEvents.includedInCheckpointId),
      ),
    )
    .orderBy(desc(activityEvents.occurredAt))
    .limit(20);
}
