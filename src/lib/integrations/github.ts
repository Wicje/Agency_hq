import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activityEvents, projectIntegrations } from "@/db/schema";
import { newId } from "@/lib/crypto";

export function verifyGitHubSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) {
    return false;
  }
  const expected =
    "sha256=" + crypto.createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader, "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

interface GitHubWebhookPayload {
  action?: string;
  ref?: string;
  repository?: { full_name?: string; html_url?: string };
  head_commit?: { id?: string; message?: string; url?: string };
  commits?: Array<{ id?: string; message?: string; url?: string }>;
  pull_request?: {
    number?: number;
    title?: string;
    html_url?: string;
    merged?: boolean;
    head?: { ref?: string };
  };
}

export async function ingestGitHubWebhookEvent(
  eventName: string,
  payload: GitHubWebhookPayload,
): Promise<{ ingested: boolean; eventId?: string; projectId?: string; reason?: string }> {
  const repoFullName = payload.repository?.full_name?.trim();
  if (!repoFullName) {
    return { ingested: false, reason: "Missing repository.full_name" };
  }

  const db = await getDb();
  const [binding] = await db
    .select()
    .from(projectIntegrations)
    .where(eq(projectIntegrations.githubRepoFullName, repoFullName))
    .limit(1);

  if (!binding) {
    return { ingested: false, reason: `No HQ project linked to ${repoFullName}` };
  }

  let eventType = `github.${eventName}`;
  let title = "";
  let url = payload.repository?.html_url ?? null;
  let metadata: Record<string, unknown> = { repo: repoFullName };

  if (eventName === "pull_request" && payload.pull_request) {
    const pr = payload.pull_request;
    const verb =
      payload.action === "closed" && pr.merged
        ? "merged"
        : payload.action === "opened"
          ? "opened"
          : payload.action || "updated";
    eventType = `pull_request.${verb}`;
    title = `PR #${pr.number ?? "?"} ${verb}: ${pr.title || "Untitled PR"}`;
    url = pr.html_url || url;
    metadata = {
      repo: repoFullName,
      prNumber: pr.number,
      branch: pr.head?.ref,
      merged: Boolean(pr.merged),
    };
  } else if (eventName === "push") {
    const branch = (payload.ref || "").replace("refs/heads/", "") || "main";
    const commitCount = payload.commits?.length ?? (payload.head_commit ? 1 : 0);
    const firstLine = (payload.head_commit?.message || payload.commits?.[0]?.message || "New commits")
      .split("\n")[0]
      .slice(0, 110);
    eventType = "push";
    title = `Pushed ${commitCount || 1} commit${commitCount === 1 ? "" : "s"} to ${branch}: ${firstLine}`;
    url = payload.head_commit?.url || url;
    metadata = {
      repo: repoFullName,
      branch,
      commitCount: commitCount || 1,
      sha: payload.head_commit?.id?.slice(0, 7),
    };
  } else {
    return { ingested: false, reason: `Ignored GitHub event: ${eventName}` };
  }

  const eventId = newId("evt");
  await db.insert(activityEvents).values({
    id: eventId,
    projectId: binding.projectId,
    source: "github",
    eventType,
    title,
    url,
    metadataJson: metadata,
  });

  return { ingested: true, eventId, projectId: binding.projectId };
}

export async function createGitHubIssueFromFeedback(params: {
  repoFullName: string;
  title: string;
  body: string;
}): Promise<{ issueUrl: string; issueNumber?: number; mode: "github_api" | "dev_simulated" }> {
  const token = process.env.GITHUB_TOKEN?.trim();
  const repo = params.repoFullName.trim();

  if (token && repo.includes("/")) {
    const res = await fetch(`https://api.github.com/repos/${repo}/issues`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "Agency-HQ-OS",
      },
      body: JSON.stringify({
        title: params.title,
        body: params.body,
        labels: ["client-feedback"],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`GitHub API error (${res.status}): ${errText.slice(0, 200)}`);
    }

    const data = (await res.json()) as { html_url: string; number: number };
    return {
      issueUrl: data.html_url,
      issueNumber: data.number,
      mode: "github_api",
    };
  }

  // Dev fallback when GITHUB_TOKEN is unset locally
  const cleanRepo = repo.includes("/") ? repo : "studio-hq/project";
  return {
    issueUrl: `https://github.com/${cleanRepo}/issues/new?title=${encodeURIComponent(params.title)}`,
    mode: "dev_simulated",
  };
}
