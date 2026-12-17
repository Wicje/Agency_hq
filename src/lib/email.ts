import { Resend } from "resend";
import { getDb } from "@/db";
import { emailLogs } from "@/db/schema";
import { newId } from "@/lib/crypto";
import { siteConfig } from "@/lib/site-config";

export type EmailCategory =
  | "magic_link"
  | "lead_alert"
  | "proposal_review"
  | "proposal_sent"
  | "proposal_accepted"
  | "checkpoint";

interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
  actionUrl?: string;
  category: EmailCategory;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildEmailHtml(params: {
  eyebrow: string;
  heading: string;
  paragraphs: string[];
  ctaLabel?: string;
  ctaUrl?: string;
  footer?: string;
}): string {
  const bodyHtml = params.paragraphs
    .map(
      (p) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#27272a;">${escapeHtml(p)}</p>`,
    )
    .join("");

  const ctaHtml =
    params.ctaLabel && params.ctaUrl
      ? `<div style="margin:24px 0;"><a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#18181b;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;font-size:14px;font-weight:600;">${escapeHtml(params.ctaLabel)}</a></div>`
      : "";

  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px 16px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;padding:32px;">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.08em;text-transform:uppercase;color:#71717a;font-weight:600;">${escapeHtml(params.eyebrow)}</p>
      <h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:#09090b;">${escapeHtml(params.heading)}</h1>
      ${bodyHtml}
      ${ctaHtml}
      <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0 16px;" />
      <p style="margin:0;font-size:12px;color:#71717a;">${escapeHtml(params.footer || `${siteConfig.brandName} · Build-in-the-Loop Agency OS`)}</p>
    </div>
  </body>
</html>`;
}

export async function sendEmail(input: SendEmailInput): Promise<{
  id: string;
  provider: "resend" | "dev_outbox";
}> {
  const db = await getDb();
  const id = newId("eml");

  let provider: "resend" | "dev_outbox" = "dev_outbox";
  let providerMessageId: string | null = null;

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const resend = new Resend(resendKey);
      const result = await resend.emails.send({
        from: siteConfig.emailFrom,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html,
      });
      if (!result.error && result.data?.id) {
        provider = "resend";
        providerMessageId = result.data.id;
      }
    } catch (err) {
      console.error("[email] Resend delivery failed, recording in Dev Outbox:", err);
    }
  }

  await db.insert(emailLogs).values({
    id,
    toEmail: input.to.toLowerCase(),
    subject: input.subject,
    textBody: input.text,
    htmlBody: input.html,
    actionUrl: input.actionUrl ?? null,
    category: input.category,
    provider,
    providerMessageId,
  });

  return { id, provider };
}

export async function sendProposalReviewEmailToFounder(params: {
  leadName: string;
  leadCompany?: string | null;
  projectName: string;
  budgetRange: string;
  timeline: string;
  proposalUrl: string;
}) {
  const companySuffix = params.leadCompany ? ` (${params.leadCompany})` : "";
  const subject = `[HQ] New lead + draft proposal ready: ${params.projectName}`;
  const paragraphs = [
    `${params.leadName}${companySuffix} submitted a new project inquiry via your public showroom.`,
    `Budget: ${params.budgetRange} · Target timeline: ${params.timeline}.`,
    `HQ created a Lead project and drafted an initial proposal for your review. Nothing has been sent to the client yet.`,
  ];

  return sendEmail({
    to: siteConfig.adminEmail,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nReview & approve in HQ: ${params.proposalUrl}`,
    html: buildEmailHtml({
      eyebrow: "New Lead · Human Approval Required",
      heading: `Draft proposal ready for ${params.projectName}`,
      paragraphs,
      ctaLabel: "Review Proposal in HQ",
      ctaUrl: params.proposalUrl,
    }),
    actionUrl: params.proposalUrl,
    category: "proposal_review",
  });
}

export async function sendProposalToClientEmail(params: {
  clientEmail: string;
  clientName: string;
  projectName: string;
  priceDisplay: string;
  timelineDisplay: string;
  magicLinkUrl: string;
}) {
  const subject = `Your proposal for ${params.projectName} — ${siteConfig.brandName}`;
  const paragraphs = [
    `Hi ${params.clientName},`,
    `We've prepared your project proposal for ${params.projectName} (${params.priceDisplay} · ${params.timelineDisplay}).`,
    `Use the secure one-click link below to open your private Client Portal, review the milestone breakdown, and accept the proposal to kick off onboarding. No password required.`,
  ];

  return sendEmail({
    to: params.clientEmail,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nOpen your proposal: ${params.magicLinkUrl}`,
    html: buildEmailHtml({
      eyebrow: `${siteConfig.brandName} · Client Portal`,
      heading: `Proposal ready: ${params.projectName}`,
      paragraphs,
      ctaLabel: "Review & Accept Proposal",
      ctaUrl: params.magicLinkUrl,
      footer: "This magic link expires in 48 hours and signs you directly into your private portal.",
    }),
    actionUrl: params.magicLinkUrl,
    category: "proposal_sent",
  });
}

export async function sendMagicLinkEmail(params: {
  email: string;
  magicLinkUrl: string;
  projectName?: string;
}) {
  const subject = params.projectName
    ? `Sign in to ${params.projectName} Portal — ${siteConfig.brandName}`
    : `Your sign-in link for ${siteConfig.brandName}`;
  const paragraphs = [
    params.projectName
      ? `Click below to jump straight into your ${params.projectName} client portal.`
      : `Click below to sign in to your ${siteConfig.brandName} portal.`,
    `This one-time link is valid for 30 minutes.`,
  ];

  return sendEmail({
    to: params.email,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nSign in: ${params.magicLinkUrl}`,
    html: buildEmailHtml({
      eyebrow: "Passwordless Sign-In",
      heading: params.projectName ? `Open ${params.projectName}` : `Sign in to ${siteConfig.brandName}`,
      paragraphs,
      ctaLabel: "Open Client Portal",
      ctaUrl: params.magicLinkUrl,
    }),
    actionUrl: params.magicLinkUrl,
    category: "magic_link",
  });
}

export async function sendProposalAcceptedEmailToFounder(params: {
  clientName: string;
  projectName: string;
  projectUrl: string;
}) {
  const subject = `[HQ] Proposal accepted: ${params.projectName}`;
  const paragraphs = [
    `${params.clientName} just accepted the proposal for ${params.projectName}.`,
    `HQ automatically transitioned the project to Onboarding and provisioned the kickoff checklist for both sides.`,
  ];

  return sendEmail({
    to: siteConfig.adminEmail,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nOpen project in HQ: ${params.projectUrl}`,
    html: buildEmailHtml({
      eyebrow: "Deal Closed · Auto-Onboarding Triggered",
      heading: `${params.projectName} is now in Onboarding`,
      paragraphs,
      ctaLabel: "Open Project Workspace",
      ctaUrl: params.projectUrl,
    }),
    actionUrl: params.projectUrl,
    category: "proposal_accepted",
  });
}

export async function sendCheckpointPublishedEmail(params: {
  clientEmail: string;
  clientName: string;
  projectName: string;
  checkpointTitle: string;
  summaryPreview: string;
  magicLinkUrl: string;
}) {
  const subject = `[Update] ${params.checkpointTitle} — ${params.projectName}`;
  const paragraphs = [
    `Hi ${params.clientName},`,
    `A new build checkpoint is ready for your review on ${params.projectName}: "${params.checkpointTitle}".`,
    params.summaryPreview.slice(0, 320),
    `Open your Client Portal in one click below to preview the live build and click Approve or Request Changes.`,
  ];

  return sendEmail({
    to: params.clientEmail,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nReview checkpoint: ${params.magicLinkUrl}`,
    html: buildEmailHtml({
      eyebrow: `${siteConfig.brandName} · Build-in-the-Loop Checkpoint`,
      heading: params.checkpointTitle,
      paragraphs,
      ctaLabel: "Preview & Review Checkpoint",
      ctaUrl: params.magicLinkUrl,
      footer: "No password required — this magic link signs you straight into your project portal.",
    }),
    actionUrl: params.magicLinkUrl,
    category: "checkpoint",
  });
}

export async function sendCheckpointDecisionEmailToFounder(params: {
  clientName: string;
  projectName: string;
  checkpointTitle: string;
  decision: "approved" | "changes_requested";
  feedbackBody?: string | null;
  projectUrl: string;
}) {
  const isApproved = params.decision === "approved";
  const subject = isApproved
    ? `[HQ] Approved: ${params.checkpointTitle} (${params.projectName})`
    : `[HQ] Changes requested: ${params.checkpointTitle} (${params.projectName})`;

  const paragraphs = [
    `${params.clientName} marked "${params.checkpointTitle}" as ${isApproved ? "Approved" : "Changes Requested"} on ${params.projectName}.`,
    ...(params.feedbackBody ? [`Client feedback:\n"${params.feedbackBody}"`] : []),
    isApproved
      ? `Great momentum — you can move right into the next milestone.`
      : `Open HQ to triage the feedback or convert it into a GitHub Issue in one click.`,
  ];

  return sendEmail({
    to: siteConfig.adminEmail,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nOpen project in HQ: ${params.projectUrl}`,
    html: buildEmailHtml({
      eyebrow: isApproved ? "Checkpoint Approved" : "Client Feedback Received",
      heading: `${params.projectName} · ${isApproved ? "Approved" : "Changes Requested"}`,
      paragraphs,
      ctaLabel: "Open Project in HQ",
      ctaUrl: params.projectUrl,
    }),
    actionUrl: params.projectUrl,
    category: "checkpoint",
  });
}

export async function sendCollaboratorInviteEmail(params: {
  email: string;
  name: string;
  projectName: string;
  specialtyLabel: string;
  magicLinkUrl: string;
}) {
  const subject = `You've been invited to collaborate on ${params.projectName} — ${siteConfig.brandName}`;
  const paragraphs = [
    `Hi ${params.name},`,
    `You've been added to ${params.projectName} as a ${params.specialtyLabel} collaborator in ${siteConfig.brandName} HQ.`,
    `Use the one-click link below to jump straight into the project workspace.`,
  ];

  return sendEmail({
    to: params.email,
    subject,
    text: `${paragraphs.join("\n\n")}\n\nOpen project workspace: ${params.magicLinkUrl}`,
    html: buildEmailHtml({
      eyebrow: `${siteConfig.brandName} · Collaborator Invite`,
      heading: `Join ${params.projectName}`,
      paragraphs,
      ctaLabel: "Open Project Workspace",
      ctaUrl: params.magicLinkUrl,
      footer: "Your access is scoped strictly to assigned projects.",
    }),
    actionUrl: params.magicLinkUrl,
    category: "magic_link",
  });
}
