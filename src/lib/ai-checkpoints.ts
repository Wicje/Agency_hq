import { generateText, Output } from "ai";
import { z } from "zod";
import type { ActivityEvent } from "@/db/schema";

const CheckpointDraftSchema = z.object({
  title: z.string(),
  summaryMd: z.string(),
});

export interface DraftedCheckpoint {
  title: string;
  summaryMd: string;
  previewUrl: string | null;
  aiGenerated: boolean;
}

function buildFallbackCheckpoint(params: {
  projectName: string;
  checkpointNumber: number;
  events: ActivityEvent[];
  latestPreviewUrl: string | null;
}): DraftedCheckpoint {
  const num = String(params.checkpointNumber).padStart(2, "0");
  const githubEvents = params.events.filter((e) => e.source === "github");
  const vercelEvents = params.events.filter((e) => e.source === "vercel");

  const bullets: string[] = [];
  for (const evt of githubEvents.slice(0, 5)) {
    bullets.push(`- ${evt.title}`);
  }
  if (vercelEvents.length > 0) {
    bullets.push(`- Deployed fresh staging preview ready for live walkthrough`);
  }
  if (bullets.length === 0) {
    bullets.push(`- Progressed core implementation milestones on ${params.projectName}`);
    bullets.push(`- Verified staging build and prepared next review items`);
  }

  const summaryMd = [
    `### What Shipped Since Last Update`,
    ...bullets,
    ``,
    `### What We Need From You`,
    params.latestPreviewUrl
      ? `- Click **Open Live Preview** below to test the latest changes, then click **Approve** or **Request Changes** with any notes.`
      : `- Review the progress above and click **Approve** or **Request Changes** if you'd like any adjustments.`,
  ].join("\n");

  const leadTopic =
    githubEvents[0]?.title.replace(/^PR #\d+\s+\w+:\s*/i, "").slice(0, 48) ||
    "Progress & Staging Preview";

  return {
    title: `Checkpoint ${num} — ${leadTopic}`,
    summaryMd,
    previewUrl: params.latestPreviewUrl,
    aiGenerated: false,
  };
}

export async function draftCheckpointFromActivity(params: {
  projectName: string;
  checkpointNumber: number;
  events: ActivityEvent[];
  latestPreviewUrl: string | null;
}): Promise<DraftedCheckpoint> {
  const hasGatewayAuth = Boolean(
    process.env.AI_GATEWAY_API_KEY?.trim() || process.env.VERCEL_OIDC_TOKEN?.trim(),
  );

  if (!hasGatewayAuth || params.events.length === 0) {
    return buildFallbackCheckpoint(params);
  }

  try {
    const modelId = process.env.AI_PROPOSAL_MODEL?.trim() || "anthropic/claude-sonnet-4.5";
    const eventLines = params.events
      .map((e) => `- [${e.source.toUpperCase()}] ${e.title}`)
      .join("\n");

    const { output } = await generateText({
      model: modelId,
      output: Output.object({ schema: CheckpointDraftSchema }),
      prompt: [
        `You are a product studio founder writing a calm, jargon-free client progress checkpoint for "${params.projectName}".`,
        `Checkpoint number: ${String(params.checkpointNumber).padStart(2, "0")}`,
        `Recent engineering activity:\n${eventLines}`,
        params.latestPreviewUrl ? `Live staging preview URL: ${params.latestPreviewUrl}` : "",
        `Write a crisp title ("Checkpoint XX — ...") and concise Markdown summary (3-5 plain-English bullets of what shipped + 1 line asking them to Approve or Request Changes). Avoid raw commit SHAs or technical jargon.`,
      ]
        .filter(Boolean)
        .join("\n\n"),
    });

    if (output) {
      return {
        title: output.title,
        summaryMd: output.summaryMd,
        previewUrl: params.latestPreviewUrl,
        aiGenerated: true,
      };
    }
  } catch (err) {
    console.warn("[ai-checkpoints] AI Gateway draft failed, using structured fallback:", err);
  }

  return buildFallbackCheckpoint(params);
}
