import { generateText, Output } from "ai";
import { z } from "zod";
import type { ProposalMilestone } from "@/lib/domain";

const ProposalDraftSchema = z.object({
  title: z.string(),
  priceDisplay: z.string(),
  timelineDisplay: z.string(),
  scopeMd: z.string(),
  milestones: z.array(
    z.object({
      title: z.string(),
      deliverable: z.string(),
      duration: z.string(),
    }),
  ),
});

export type GeneratedProposalDraft = {
  title: string;
  priceDisplay: string;
  timelineDisplay: string;
  scopeMd: string;
  milestones: ProposalMilestone[];
  aiGenerated: boolean;
};

function buildFallbackProposal(input: {
  leadName: string;
  company?: string | null;
  projectName: string;
  budgetRange: string;
  timeline: string;
  brief: string;
}): GeneratedProposalDraft {
  const clientLabel = input.company ? `${input.company} (${input.leadName})` : input.leadName;
  const priceDisplay =
    input.budgetRange === "Not sure yet" ? "$12,000 (estimated fixed scope)" : input.budgetRange;
  const timelineDisplay =
    input.timeline === "Flexible / Exploring" ? "4–6 weeks" : input.timeline;

  const briefExcerpt = input.brief.trim();

  const scopeMd = [
    `### Executive Summary`,
    `Prepared for **${clientLabel}** to design, architect, and launch **${input.projectName}** with a transparent build-in-the-loop workflow.`,
    ``,
    `### Project Objectives & Brief Alignment`,
    briefExcerpt,
    ``,
    `### How We Work Together`,
    `- **Curated Weekly Checkpoints:** Every milestone ships to a live Vercel preview URL with a concise summary inside your private Client Portal.`,
    `- **Structured Feedback Loops:** Approve checkpoints or log targeted change requests directly in-portal without chasing scattered email threads.`,
    `- **Full Ownership Handover:** Clean GitHub repository, documentation in Notion, and zero lock-in upon completion.`,
  ].join("\n");

  const milestones: ProposalMilestone[] = [
    {
      title: "Milestone 1 — Architecture, UX & Technical Foundation",
      deliverable:
        "Figma user flows, Postgres data model, authentication, and initial Vercel preview environment.",
      duration: "Week 1",
    },
    {
      title: "Milestone 2 — Core Product Build & Integrations",
      deliverable:
        "End-to-end feature implementation, API integrations, and interactive client checkpoint review.",
      duration: "Weeks 2–3",
    },
    {
      title: "Milestone 3 — Polish, QA & Production Launch",
      deliverable:
        "Responsive refinement, performance checks, production deployment, and offboarding handover.",
      duration: "Final Week",
    },
  ];

  return {
    title: `${input.projectName} — Delivery Proposal`,
    priceDisplay,
    timelineDisplay,
    scopeMd,
    milestones,
    aiGenerated: false,
  };
}

export async function draftProposalFromLead(input: {
  leadName: string;
  company?: string | null;
  projectName: string;
  budgetRange: string;
  timeline: string;
  brief: string;
}): Promise<GeneratedProposalDraft> {
  const hasGatewayAuth = Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim(),
  );

  if (!hasGatewayAuth) {
    return buildFallbackProposal(input);
  }

  try {
    const modelId = process.env.AI_PROPOSAL_MODEL?.trim() || "anthropic/claude-sonnet-4.5";

    const { output } = await generateText({
      model: modelId,
      output: Output.object({
        schema: ProposalDraftSchema,
      }),
      prompt: [
        `You are a principal product engineer drafting a crisp, honest agency proposal for founder review.`,
        `Client: ${input.leadName}${input.company ? ` (${input.company})` : ""}`,
        `Project: ${input.projectName}`,
        `Budget Indication: ${input.budgetRange}`,
        `Desired Timeline: ${input.timeline}`,
        `Client Brief:\n${input.brief}`,
        `Write a clear scope in Markdown (concise sections: Executive Summary, Scope & Deliverables, Build-in-the-Loop Cadence, Assumptions) and 3-4 concrete milestones with deliverables and durations.`,
      ].join("\n\n"),
    });

    if (output) {
      return {
        title: output.title,
        priceDisplay: output.priceDisplay,
        timelineDisplay: output.timelineDisplay,
        scopeMd: output.scopeMd,
        milestones: output.milestones,
        aiGenerated: true,
      };
    }
  } catch (err) {
    console.warn("[ai-proposals] AI Gateway draft failed, using structured fallback:", err);
  }

  return buildFallbackProposal(input);
}
