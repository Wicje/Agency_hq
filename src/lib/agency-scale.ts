import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  activityEvents,
  assets,
  checkpoints,
  feedbackItems,
  leads,
  projectMembers,
  projects,
  proposals,
  users,
} from "@/db/schema";
import { createMagicLink } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import { SPECIALTIES, type CaseStudyData, type Specialty } from "@/lib/domain";
import { sendCollaboratorInviteEmail } from "@/lib/email";

export const InviteCollaboratorSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2, "Enter collaborator name.").max(120),
  email: z.string().trim().email("Enter a valid collaborator email."),
  specialty: z.enum(SPECIALTIES).default("frontend"),
  bio: z.string().trim().max(320).optional().default(""),
  showOnPublicSite: z.boolean().default(false),
});

export async function inviteCollaboratorToProject(
  rawInput: z.infer<typeof InviteCollaboratorSchema>,
  baseUrl?: string,
) {
  const input = InviteCollaboratorSchema.parse(rawInput);
  const db = await getDb();
  const normalizedEmail = input.email.toLowerCase();

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, input.projectId))
    .limit(1);

  if (!project) {
    throw new Error("Project not found.");
  }

  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!user) {
    const [created] = await db
      .insert(users)
      .values({
        id: newId("usr"),
        email: normalizedEmail,
        name: input.name,
        globalRole: "member",
        specialty: input.specialty as Specialty,
        bio: input.bio || null,
        showOnPublicSite: input.showOnPublicSite,
      })
      .returning();
    user = created;
  } else if (user.globalRole !== "admin") {
    await db
      .update(users)
      .set({
        specialty: input.specialty as Specialty,
        ...(input.bio ? { bio: input.bio } : {}),
        showOnPublicSite: input.showOnPublicSite || user.showOnPublicSite,
        updatedAt: new Date(),
      })
      .where(eq(users.id, user.id));
  }

  const [existingMember] = await db
    .select()
    .from(projectMembers)
    .where(and(eq(projectMembers.projectId, project.id), eq(projectMembers.userId, user.id)))
    .limit(1);

  if (!existingMember) {
    await db.insert(projectMembers).values({
      id: newId("pm"),
      projectId: project.id,
      userId: user.id,
      role: "collaborator",
      specialtyLabel: input.specialty,
    });
  } else if (existingMember.role !== "owner") {
    await db
      .update(projectMembers)
      .set({ role: "collaborator", specialtyLabel: input.specialty })
      .where(eq(projectMembers.id, existingMember.id));
  }

  const { magicUrl } = await createMagicLink({
    email: normalizedEmail,
    redirectTo: `/hq/projects/${project.id}`,
    projectId: project.id,
    ttlMinutes: 60 * 48,
    baseUrl,
  });

  await sendCollaboratorInviteEmail({
    email: normalizedEmail,
    name: input.name,
    projectName: project.name,
    specialtyLabel: input.specialty,
    magicLinkUrl: magicUrl,
  });

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: project.id,
    source: "hq",
    eventType: "member.invited",
    title: `Invited ${input.name} (${input.specialty}) to collaborate`,
  });

  return { userId: user.id, magicUrl };
}

export async function removeCollaboratorFromProject(projectId: string, userId: string) {
  const db = await getDb();
  await db
    .delete(projectMembers)
    .where(
      and(
        eq(projectMembers.projectId, projectId),
        eq(projectMembers.userId, userId),
        eq(projectMembers.role, "collaborator"),
      ),
    );
}

export const AddAssetSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().trim().min(2, "Enter a file or deliverable title.").max(160),
  url: z
    .string()
    .trim()
    .refine((v) => /^https?:\/\//i.test(v), "Deliverable URL must start with http:// or https://"),
  mimeType: z.string().trim().max(120).optional().default("link/deliverable"),
  visibility: z.enum(["internal", "client"]).default("client"),
});

export async function addProjectAsset(
  rawInput: z.infer<typeof AddAssetSchema>,
  uploadedByUserId: string,
) {
  const input = AddAssetSchema.parse(rawInput);
  const db = await getDb();
  const id = newId("ast");

  await db.insert(assets).values({
    id,
    projectId: input.projectId,
    name: input.name,
    url: input.url,
    mimeType: input.mimeType || "link/deliverable",
    visibility: input.visibility,
    uploadedBy: uploadedByUserId,
  });

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: input.projectId,
    source: "hq",
    eventType: "asset.added",
    title: `Added ${input.visibility} deliverable: ${input.name}`,
    url: input.url,
  });

  return { id };
}

export async function toggleAssetVisibility(assetId: string, visibility: "internal" | "client") {
  const db = await getDb();
  await db.update(assets).set({ visibility }).where(eq(assets.id, assetId));
}

export async function deleteProjectAsset(assetId: string) {
  const db = await getDb();
  await db.delete(assets).where(eq(assets.id, assetId));
}

export const CaseStudyInputSchema = z.object({
  projectId: z.string().min(1),
  tagline: z.string().trim().min(5, "Add a punchy case study headline.").max(220),
  challenge: z.string().trim().min(10, "Describe the client challenge.").max(1500),
  solution: z.string().trim().min(10, "Describe what you built.").max(1500),
  outcome: z.string().trim().min(5, "Include the outcome or client testimonial.").max(1500),
  techStack: z.array(z.string().trim().min(1)).min(1),
  metrics: z.string().trim().max(80).optional().default(""),
  liveUrl: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\//i.test(v), "Live URL must start with http:// or https://")
    .optional()
    .default(""),
  year: z.string().trim().max(10).optional().default(String(new Date().getFullYear())),
  isPublicCaseStudy: z.boolean(),
});

export async function saveProjectCaseStudy(rawInput: z.infer<typeof CaseStudyInputSchema>) {
  const input = CaseStudyInputSchema.parse(rawInput);
  const db = await getDb();

  const caseStudyJson: CaseStudyData = {
    tagline: input.tagline,
    challenge: input.challenge,
    solution: input.solution,
    outcome: input.outcome,
    techStack: input.techStack,
    metrics: input.metrics || undefined,
    liveUrl: input.liveUrl || undefined,
    year: input.year || String(new Date().getFullYear()),
  };

  const [updated] = await db
    .update(projects)
    .set({
      isPublicCaseStudy: input.isPublicCaseStudy,
      caseStudyJson,
      updatedAt: new Date(),
    })
    .where(eq(projects.id, input.projectId))
    .returning();

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: input.projectId,
    source: "hq",
    eventType: input.isPublicCaseStudy ? "case_study.published" : "case_study.saved",
    title: input.isPublicCaseStudy
      ? "Published project to Public Showroom (/work)"
      : "Saved draft portfolio case study",
  });

  return updated;
}

export async function getAgencyAnalytics() {
  const db = await getDb();
  const [allProjects, allLeads, allProposals, allCheckpoints, allFeedback, allMembers] =
    await Promise.all([
      db.select().from(projects).orderBy(desc(projects.updatedAt)),
      db.select().from(leads),
      db.select().from(proposals),
      db.select().from(checkpoints),
      db.select().from(feedbackItems),
      db.select().from(projectMembers),
    ]);

  const clientProjects = allProjects.filter((p) => p.type === "client");
  const internalProjects = allProjects.filter((p) => p.type === "internal");
  const activeClients = clientProjects.filter((p) =>
    ["onboarding", "active", "delivery", "offboarding"].includes(p.status),
  );

  // Pipeline funnel counts
  const funnel = {
    lead: clientProjects.filter((p) => p.status === "lead").length,
    proposal: clientProjects.filter((p) => p.status === "proposal").length,
    onboarding: clientProjects.filter((p) => p.status === "onboarding").length,
    active: clientProjects.filter((p) => p.status === "active").length,
    delivery: clientProjects.filter((p) => p.status === "delivery" || p.status === "offboarding")
      .length,
    completed: clientProjects.filter((p) => p.status === "completed").length,
  };

  // Communication health
  const now = Date.now();
  let totalDaysSinceCheckpoint = 0;
  let healthyClients = 0;

  for (const p of activeClients) {
    const ref = p.lastCheckpointAt ? p.lastCheckpointAt.getTime() : p.createdAt.getTime();
    const days = Math.max(0, (now - ref) / (1000 * 60 * 60 * 24));
    totalDaysSinceCheckpoint += days;
    if (days < (p.staleAfterDays || 4)) {
      healthyClients += 1;
    }
  }

  const avgDaysSinceCheckpoint =
    activeClients.length > 0
      ? Number((totalDaysSinceCheckpoint / activeClients.length).toFixed(1))
      : 0;
  const communicationHealthPct =
    activeClients.length > 0 ? Math.round((healthyClients / activeClients.length) * 100) : 100;

  // Checkpoint & Feedback metrics
  const publishedCheckpoints = allCheckpoints.filter((c) => c.status !== "draft");
  const approvedCheckpoints = publishedCheckpoints.filter((c) => c.status === "approved").length;
  const changesRequestedCheckpoints = publishedCheckpoints.filter(
    (c) => c.status === "changes_requested",
  ).length;

  const resolvedFeedback = allFeedback.filter((f) => f.status === "resolved").length;
  const githubLinkedFeedback = allFeedback.filter((f) => Boolean(f.githubIssueUrl)).length;

  const acceptedProposals = allProposals.filter((p) => p.status === "accepted").length;
  const sentOrAcceptedProposals = allProposals.filter(
    (p) => p.status === "sent" || p.status === "accepted" || p.status === "declined",
  ).length;
  const proposalWinRatePct =
    sentOrAcceptedProposals > 0
      ? Math.round((acceptedProposals / sentOrAcceptedProposals) * 100)
      : 0;

  const uniqueCollaborators = new Set(
    allMembers.filter((m) => m.role === "collaborator").map((m) => m.userId),
  ).size;

  const publicCaseStudies = allProjects.filter((p) => p.isPublicCaseStudy).length;

  return {
    totals: {
      totalProjects: allProjects.length,
      activeClients: activeClients.length,
      internalBuilds: internalProjects.length,
      leadsCaptured: allLeads.length,
      publicCaseStudies,
      uniqueCollaborators,
    },
    funnel,
    proposals: {
      total: allProposals.length,
      accepted: acceptedProposals,
      winRatePct: proposalWinRatePct,
    },
    communication: {
      avgDaysSinceCheckpoint,
      communicationHealthPct,
      publishedCheckpoints: publishedCheckpoints.length,
      approvedCheckpoints,
      changesRequestedCheckpoints,
    },
    feedback: {
      total: allFeedback.length,
      open: allFeedback.length - resolvedFeedback,
      resolved: resolvedFeedback,
      githubLinked: githubLinkedFeedback,
    },
  };
}
