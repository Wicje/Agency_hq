import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { getDb, resetDbForTests } from "@/db";
import { activityEvents, checkpoints, feedbackItems, projects, users } from "@/db/schema";
import { draftCheckpointFromActivity } from "@/lib/ai-checkpoints";
import {
  convertFeedbackToGitHubIssue,
  getUnannouncedActivity,
  publishCheckpoint,
  reviewCheckpointAsClient,
  toggleFeedbackResolved,
} from "@/lib/checkpoints";
import { toFigmaEmbedUrl } from "@/lib/figma";
import { ingestGitHubWebhookEvent, verifyGitHubSignature } from "@/lib/integrations/github";
import {
  ingestVercelWebhookEvent,
  listProjectDeployments,
  triggerVercelAction,
  verifyVercelSignature,
} from "@/lib/integrations/vercel";

describe("Agency HQ — Milestone 2 Build-in-the-Loop Feedback Engine", () => {
  beforeAll(async () => {
    process.env.HQ_DB_MEMORY = "1";
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
    delete process.env.AI_GATEWAY_API_KEY;
    delete process.env.GITHUB_TOKEN;
    delete process.env.VERCEL_TOKEN;
    await resetDbForTests();
    await getDb();
  });

  it("verifies GitHub and Vercel HMAC webhook signatures and sanitizes Figma embeds", () => {
    const body = JSON.stringify({ hello: "world" });
    const secret = "super-secret-key";

    const ghSig = "sha256=" + crypto.createHmac("sha256", secret).update(body).digest("hex");
    expect(verifyGitHubSignature(body, ghSig, secret)).toBe(true);
    expect(verifyGitHubSignature(body, "sha256=bad", secret)).toBe(false);

    const vcSig = crypto.createHmac("sha1", secret).update(body).digest("hex");
    expect(verifyVercelSignature(body, vcSig, secret)).toBe(true);
    expect(verifyVercelSignature(body, "deadbeef", secret)).toBe(false);

    expect(toFigmaEmbedUrl("https://www.figma.com/design/abc123/App-UI")).toContain(
      "https://www.figma.com/embed?embed_host=agency_hq&url=",
    );
    expect(toFigmaEmbedUrl("https://evil.example.com/phish")).toBeNull();
    expect(toFigmaEmbedUrl("javascript:alert(1)")).toBeNull();
  });

  it("runs Webhook Ingest -> Checkpoint Draft & Publish -> Client Changes Requested -> GitHub Issue", async () => {
    const db = await getDb();
    const [meridian] = await db
      .select()
      .from(projects)
      .where(eq(projects.slug, "meridian-patient-portal"));
    expect(meridian).toBeDefined();

    // 1. Ingest GitHub PR merged webhook + Vercel Preview Ready webhook
    const ghRes = await ingestGitHubWebhookEvent("pull_request", {
      action: "closed",
      repository: {
        full_name: "studio-hq/meridian-care-portal",
        html_url: "https://github.com/studio-hq/meridian-care-portal",
      },
      pull_request: {
        number: 42,
        title: "Add mobile intake summary drawer",
        html_url: "https://github.com/studio-hq/meridian-care-portal/pull/42",
        merged: true,
        head: { ref: "feat/mobile-drawer" },
      },
    });
    expect(ghRes.ingested).toBe(true);

    const vcRes = await ingestVercelWebhookEvent({
      type: "deployment.ready",
      payload: {
        project: { id: "prj_meridian_demo" },
        target: "preview",
        deployment: {
          id: "dpl_meridian_42",
          name: "meridian-care-portal",
          url: "meridian-pr-42.vercel.app",
          meta: {
            githubCommitRef: "feat/mobile-drawer",
            githubCommitMessage: "Add mobile intake summary drawer",
          },
        },
      },
    });
    expect(vcRes.ingested).toBe(true);

    // 2. Verify Vercel deployments list & promote action
    const deployments = await listProjectDeployments({
      hqProjectId: meridian.id,
      vercelProjectId: "prj_meridian_demo",
    });
    expect(deployments.some((d) => d.url === "https://meridian-pr-42.vercel.app")).toBe(true);

    const promoteRes = await triggerVercelAction({
      action: "promote",
      hqProjectId: meridian.id,
      vercelProjectId: "prj_meridian_demo",
      deploymentId: "dpl_meridian_42",
      deploymentUrl: "https://meridian-pr-42.vercel.app",
    });
    expect(promoteRes.ok).toBe(true);

    // 3. Draft & publish curated checkpoint from unannounced activity
    const unannounced = await getUnannouncedActivity(meridian.id);
    expect(unannounced.length).toBeGreaterThanOrEqual(2);

    const draft = await draftCheckpointFromActivity({
      projectName: meridian.name,
      checkpointNumber: 2,
      events: unannounced,
      latestPreviewUrl: "https://meridian-pr-42.vercel.app",
    });
    expect(draft.title).toContain("Checkpoint 02");

    const published = await publishCheckpoint(
      {
        projectId: meridian.id,
        title: draft.title,
        summaryMd: draft.summaryMd,
        previewUrl: "https://meridian-pr-42.vercel.app",
        figmaEmbedUrl: "https://www.figma.com/design/abc123/Meridian-UI",
        includedEventIds: [ghRes.eventId!, vcRes.eventId!],
      },
      "http://localhost:3000",
    );
    expect(published.magicUrl).toContain("/api/auth/magic?token=");

    // Included events should now be tagged with the checkpoint ID
    const [taggedEvt] = await db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.id, ghRes.eventId!));
    expect(taggedEvt.includedInCheckpointId).toBe(published.checkpointId);

    // 4. Client submits "Request Changes" in portal
    const [clientUser] = await db
      .select()
      .from(users)
      .where(eq(users.email, "hannah@meridiancare.example"));

    const review = await reviewCheckpointAsClient({
      checkpointId: published.checkpointId,
      authorUserId: clientUser.id,
      authorName: clientUser.name,
      decision: "changes_requested",
      feedbackBody: "Please move the confirm button to the sticky bottom bar on mobile.",
      baseUrl: "http://localhost:3000",
    });
    expect(review.feedbackId).toBeTruthy();

    const [updatedChk] = await db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.id, published.checkpointId));
    expect(updatedChk.status).toBe("changes_requested");

    // 5. Founder converts feedback to GitHub Issue and marks resolved
    const issueRes = await convertFeedbackToGitHubIssue(review.feedbackId!);
    expect(issueRes.issueUrl).toContain("github.com/studio-hq/meridian-care-portal/issues");

    await toggleFeedbackResolved(review.feedbackId!, true);
    const [resolvedFb] = await db
      .select()
      .from(feedbackItems)
      .where(eq(feedbackItems.id, review.feedbackId!));
    expect(resolvedFb.status).toBe("resolved");
    expect(resolvedFb.githubIssueUrl).toBe(issueRes.issueUrl);
  });
});
