import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  activityEvents,
  checklists,
  leads,
  projectIntegrations,
  projectMembers,
  projects,
  proposals,
  users,
} from "@/db/schema";
import { draftProposalFromLead } from "@/lib/ai-proposals";
import { createMagicLink } from "@/lib/auth";
import { newId } from "@/lib/crypto";
import {
  DEFAULT_OFFBOARDING_CHECKLIST,
  DEFAULT_ONBOARDING_CHECKLIST,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  type ProjectStatus,
  type ProposalMilestone,
} from "@/lib/domain";
import {
  sendProposalAcceptedEmailToFounder,
  sendProposalReviewEmailToFounder,
  sendProposalToClientEmail,
} from "@/lib/email";
import { siteConfig } from "@/lib/site-config";
import { slugify } from "@/lib/utils";

export const LeadCaptureSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  email: z.string().trim().email("Please enter a valid work email."),
  company: z.string().trim().max(120).optional().default(""),
  projectName: z.string().trim().min(2, "Please give your project a working title.").max(140),
  budgetRange: z.string().trim().min(2).max(80),
  timeline: z.string().trim().min(2).max(80),
  brief: z.string().trim().min(20, "Share at least a couple sentences about what you are building.").max(4000),
});

export type LeadCaptureInput = z.infer<typeof LeadCaptureSchema>;

async function ensureUniqueProjectSlug(baseName: string): Promise<string> {
  const db = await getDb();
  const base = slugify(baseName);
  let candidate = base;
  let suffix = 2;

  while (true) {
    const existing = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.slug, candidate))
      .limit(1);
    if (existing.length === 0) return candidate;
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
}

export async function captureLeadAndDraftProposal(
  rawInput: LeadCaptureInput,
  baseUrl?: string,
) {
  const input = LeadCaptureSchema.parse(rawInput);
  const db = await getDb();
  const origin = (baseUrl || siteConfig.appUrl).replace(/\/$/, "");

  const projectId = newId("prj");
  const leadId = newId("led");
  const proposalId = newId("prp");
  const slug = await ensureUniqueProjectSlug(input.projectName);
  const clientEmail = input.email.toLowerCase();

  const [adminUser] = await db
    .select()
    .from(users)
    .where(eq(users.globalRole, "admin"))
    .limit(1);

  await db.insert(projects).values({
    id: projectId,
    slug,
    name: input.projectName,
    summary: input.brief.slice(0, 220),
    type: "client",
    status: "lead",
    clientName: input.name,
    clientEmail,
    clientCompany: input.company || null,
    staleAfterDays: 4,
    isPublicCaseStudy: false,
  });

  if (adminUser) {
    await db
      .insert(projectMembers)
      .values({
        id: newId("pm"),
        projectId,
        userId: adminUser.id,
        role: "owner",
        specialtyLabel: "Founder",
      })
      .onConflictDoNothing();
  }

  await db.insert(projectIntegrations).values({
    id: newId("int"),
    projectId,
    gmailFilterAddressesJson: [clientEmail],
    notionPageLinksJson: [],
  });

  await db.insert(leads).values({
    id: leadId,
    projectId,
    name: input.name,
    email: clientEmail,
    company: input.company || null,
    budgetRange: input.budgetRange,
    timeline: input.timeline,
    brief: input.brief,
    source: "public_showroom",
    status: "proposal_drafted",
  });

  const draft = await draftProposalFromLead({
    leadName: input.name,
    company: input.company || null,
    projectName: input.projectName,
    budgetRange: input.budgetRange,
    timeline: input.timeline,
    brief: input.brief,
  });

  await db.insert(proposals).values({
    id: proposalId,
    projectId,
    version: 1,
    title: draft.title,
    status: "internal_review",
    scopeMd: draft.scopeMd,
    milestonesJson: draft.milestones,
    priceDisplay: draft.priceDisplay,
    timelineDisplay: draft.timelineDisplay,
    aiGenerated: draft.aiGenerated,
  });

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId,
    source: "hq",
    eventType: "lead.captured",
    title: `Lead inquiry received from ${input.name} — draft proposal ready for founder review`,
  });

  const proposalUrl = `${origin}/hq/projects/${projectId}?tab=proposal`;
  const emailResult = await sendProposalReviewEmailToFounder({
    leadName: input.name,
    leadCompany: input.company || null,
    projectName: input.projectName,
    budgetRange: input.budgetRange,
    timeline: input.timeline,
    proposalUrl,
  });

  return {
    leadId,
    projectId,
    projectSlug: slug,
    proposalId,
    emailLogId: emailResult.id,
  };
}

export const UpdateProposalSchema = z.object({
  title: z.string().trim().min(3).max(200),
  priceDisplay: z.string().trim().min(1).max(120),
  timelineDisplay: z.string().trim().min(1).max(120),
  scopeMd: z.string().trim().min(10),
  externalInvoiceUrl: z
    .string()
    .trim()
    .refine((v) => !v || /^https?:\/\//i.test(v), "Invoice URL must start with http:// or https://")
    .optional()
    .default(""),
  milestones: z
    .array(
      z.object({
        title: z.string().trim().min(1),
        deliverable: z.string().trim().min(1),
        duration: z.string().trim().min(1),
      }),
    )
    .min(1),
});

export async function updateProposalDetails(
  proposalId: string,
  rawInput: {
    title: string;
    priceDisplay: string;
    timelineDisplay: string;
    scopeMd: string;
    externalInvoiceUrl?: string;
    milestones: ProposalMilestone[];
  },
) {
  const input = UpdateProposalSchema.parse(rawInput);
  const db = await getDb();

  const [updated] = await db
    .update(proposals)
    .set({
      title: input.title,
      priceDisplay: input.priceDisplay,
      timelineDisplay: input.timelineDisplay,
      scopeMd: input.scopeMd,
      externalInvoiceUrl: input.externalInvoiceUrl || null,
      milestonesJson: input.milestones,
      updatedAt: new Date(),
    })
    .where(eq(proposals.id, proposalId))
    .returning();

  return updated ?? null;
}

export async function approveAndSendProposal(proposalId: string, baseUrl?: string) {
  const db = await getDb();
  const [proposal] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, proposalId))
    .limit(1);

  if (!proposal) {
    throw new Error("Proposal not found.");
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, proposal.projectId))
    .limit(1);

  if (!project || !project.clientEmail) {
    throw new Error("Project must have a client email before sending a proposal.");
  }

  const now = new Date();
  await db
    .update(proposals)
    .set({
      status: "sent",
      sentAt: now,
      updatedAt: now,
    })
    .where(eq(proposals.id, proposal.id));

  if (project.status === "lead") {
    await db
      .update(projects)
      .set({ status: "proposal", updatedAt: now })
      .where(eq(projects.id, project.id));
  }

  await db
    .update(leads)
    .set({ status: "proposal_sent" })
    .where(eq(leads.projectId, project.id));

  const { magicUrl } = await createMagicLink({
    email: project.clientEmail,
    redirectTo: `/portal/${project.slug}`,
    projectId: project.id,
    ttlMinutes: 60 * 48,
    baseUrl,
  });

  const emailResult = await sendProposalToClientEmail({
    clientEmail: project.clientEmail,
    clientName: project.clientName || "there",
    projectName: project.name,
    priceDisplay: proposal.priceDisplay,
    timelineDisplay: proposal.timelineDisplay,
    magicLinkUrl: magicUrl,
  });

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: project.id,
    source: "hq",
    eventType: "proposal.sent",
    title: `Proposal "${proposal.title}" approved and emailed to ${project.clientEmail}`,
  });

  return {
    proposalId: proposal.id,
    projectId: project.id,
    projectSlug: project.slug,
    magicUrl,
    emailLogId: emailResult.id,
  };
}

export async function acceptProposalAsClient(params: {
  proposalId: string;
  signerName: string;
  signerIp?: string | null;
  baseUrl?: string;
}) {
  const db = await getDb();
  const [proposal] = await db
    .select()
    .from(proposals)
    .where(eq(proposals.id, params.proposalId))
    .limit(1);

  if (!proposal) {
    throw new Error("Proposal not found.");
  }

  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, proposal.projectId))
    .limit(1);

  if (!project) {
    throw new Error("Project not found.");
  }

  const now = new Date();
  const cleanSigner = params.signerName.trim() || project.clientName || "Client";

  await db
    .update(proposals)
    .set({
      status: "accepted",
      acceptedAt: now,
      acceptedByName: cleanSigner,
      acceptedByIp: params.signerIp || null,
      updatedAt: now,
    })
    .where(eq(proposals.id, proposal.id));

  await db
    .update(projects)
    .set({
      status: "onboarding",
      updatedAt: now,
    })
    .where(eq(projects.id, project.id));

  await db
    .update(leads)
    .set({ status: "converted" })
    .where(eq(leads.projectId, project.id));

  // Auto-provision onboarding checklist if not already created
  const existingChecklist = await db
    .select({ id: checklists.id })
    .from(checklists)
    .where(and(eq(checklists.projectId, project.id), eq(checklists.phase, "onboarding")))
    .limit(1);

  if (existingChecklist.length === 0) {
    await db.insert(checklists).values(
      DEFAULT_ONBOARDING_CHECKLIST.map((item, idx) => ({
        id: newId("cl"),
        projectId: project.id,
        phase: "onboarding" as const,
        title: item.title,
        ownerSide: item.ownerSide,
        sortOrder: idx,
      })),
    );
  }

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: project.id,
    source: "hq",
    eventType: "proposal.accepted",
    title: `${cleanSigner} accepted the proposal — project moved to Onboarding`,
  });

  const origin = (params.baseUrl || siteConfig.appUrl).replace(/\/$/, "");
  await sendProposalAcceptedEmailToFounder({
    clientName: cleanSigner,
    projectName: project.name,
    projectUrl: `${origin}/hq/projects/${project.id}`,
  });

  return {
    projectId: project.id,
    projectSlug: project.slug,
    status: "onboarding" as const,
  };
}

export const CreateProjectSchema = z.object({
  name: z.string().trim().min(2).max(140),
  type: z.enum(PROJECT_TYPES),
  status: z.enum(PROJECT_STATUSES).default("active"),
  summary: z.string().trim().max(500).optional().default(""),
  clientName: z.string().trim().max(120).optional().default(""),
  clientEmail: z.string().trim().email().optional().or(z.literal("")),
  clientCompany: z.string().trim().max(120).optional().default(""),
  githubRepoFullName: z.string().trim().max(160).optional().default(""),
  figmaUrl: z.string().trim().max(400).optional().default(""),
});

export async function createManualProject(
  rawInput: z.infer<typeof CreateProjectSchema>,
  ownerUserId: string,
) {
  const input = CreateProjectSchema.parse(rawInput);
  const db = await getDb();
  const projectId = newId("prj");
  const slug = await ensureUniqueProjectSlug(input.name);
  const normalizedClientEmail = input.clientEmail ? input.clientEmail.toLowerCase() : null;

  await db.insert(projects).values({
    id: projectId,
    slug,
    name: input.name,
    summary: input.summary || null,
    type: input.type,
    status: input.status,
    clientName: input.type === "client" ? input.clientName || null : null,
    clientEmail: input.type === "client" ? normalizedClientEmail : null,
    clientCompany: input.type === "client" ? input.clientCompany || null : null,
    staleAfterDays: input.type === "client" ? 4 : 7,
  });

  await db.insert(projectMembers).values({
    id: newId("pm"),
    projectId,
    userId: ownerUserId,
    role: "owner",
    specialtyLabel: "Founder",
  });

  await db.insert(projectIntegrations).values({
    id: newId("int"),
    projectId,
    githubRepoFullName: input.githubRepoFullName || null,
    figmaUrl: input.figmaUrl || null,
    gmailFilterAddressesJson: normalizedClientEmail ? [normalizedClientEmail] : [],
    notionPageLinksJson: [],
  });

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId,
    source: "hq",
    eventType: "project.created",
    title: `${input.type === "internal" ? "Internal build" : "Client project"} initialized in HQ`,
  });

  return { projectId, slug };
}

export async function updateProjectStatus(projectId: string, nextStatus: ProjectStatus) {
  const db = await getDb();
  const now = new Date();
  await db
    .update(projects)
    .set({ status: nextStatus, updatedAt: now })
    .where(eq(projects.id, projectId));

  if (nextStatus === "onboarding" || nextStatus === "offboarding") {
    const existing = await db
      .select({ id: checklists.id })
      .from(checklists)
      .where(and(eq(checklists.projectId, projectId), eq(checklists.phase, nextStatus)))
      .limit(1);

    if (existing.length === 0) {
      const template =
        nextStatus === "onboarding"
          ? DEFAULT_ONBOARDING_CHECKLIST
          : DEFAULT_OFFBOARDING_CHECKLIST;
      await db.insert(checklists).values(
        template.map((item, idx) => ({
          id: newId("cl"),
          projectId,
          phase: nextStatus,
          title: item.title,
          ownerSide: item.ownerSide,
          sortOrder: idx,
        })),
      );
    }
  }

  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId,
    source: "hq",
    eventType: "project.status_changed",
    title: `Stage updated to ${nextStatus}`,
  });
}

export async function toggleChecklistItem(itemId: string, completed: boolean) {
  const db = await getDb();
  await db
    .update(checklists)
    .set({ completedAt: completed ? new Date() : null })
    .where(eq(checklists.id, itemId));
}
