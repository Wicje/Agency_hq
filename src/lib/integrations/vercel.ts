import crypto from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { activityEvents, projectIntegrations } from "@/db/schema";
import { newId } from "@/lib/crypto";

export interface VercelDeploymentSummary {
  id: string;
  url: string;
  state: "READY" | "BUILDING" | "ERROR" | "QUEUED" | "CANCELED";
  target: "production" | "preview";
  branch: string;
  commitMessage: string;
  createdAt: string;
  source: "vercel_api" | "webhook_cache";
}

export function verifyVercelSignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string,
): boolean {
  if (!signatureHeader) return false;
  const expected = crypto.createHmac("sha1", secret).update(rawBody, "utf8").digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signatureHeader, "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

interface VercelWebhookPayload {
  type?: string;
  payload?: {
    deployment?: {
      id?: string;
      name?: string;
      url?: string;
      meta?: {
        githubCommitRef?: string;
        githubCommitMessage?: string;
        githubCommitSha?: string;
      };
    };
    project?: { id?: string };
    target?: string | null;
  };
}

export async function ingestVercelWebhookEvent(
  body: VercelWebhookPayload,
): Promise<{ ingested: boolean; eventId?: string; projectId?: string; reason?: string }> {
  const eventType = body.type || "";
  const vercelProjectId = body.payload?.project?.id?.trim();
  const deployment = body.payload?.deployment;

  if (!vercelProjectId || !deployment) {
    return { ingested: false, reason: "Missing Vercel project.id or deployment payload" };
  }

  const db = await getDb();
  const [binding] = await db
    .select()
    .from(projectIntegrations)
    .where(eq(projectIntegrations.vercelProjectId, vercelProjectId))
    .limit(1);

  if (!binding) {
    return { ingested: false, reason: `No HQ project linked to Vercel project ${vercelProjectId}` };
  }

  const stateMap: Record<string, VercelDeploymentSummary["state"]> = {
    "deployment.ready": "READY",
    "deployment.succeeded": "READY",
    "deployment.created": "BUILDING",
    "deployment.error": "ERROR",
    "deployment.canceled": "CANCELED",
  };

  const state = stateMap[eventType];
  if (!state) {
    return { ingested: false, reason: `Ignored Vercel event: ${eventType}` };
  }

  const branch = deployment.meta?.githubCommitRef || "main";
  const target: "production" | "preview" =
    body.payload?.target === "production" ? "production" : "preview";
  const previewUrl = deployment.url
    ? deployment.url.startsWith("http")
      ? deployment.url
      : `https://${deployment.url}`
    : null;

  const title =
    state === "READY"
      ? `${target === "production" ? "Production" : "Preview"} deployment ready (${branch})`
      : state === "ERROR"
        ? `Deployment failed on ${branch}`
        : `Deployment building on ${branch}`;

  const eventId = newId("evt");
  await db.insert(activityEvents).values({
    id: eventId,
    projectId: binding.projectId,
    source: "vercel",
    eventType,
    title,
    url: previewUrl,
    metadataJson: {
      deploymentId: deployment.id || eventId,
      projectName: deployment.name || "",
      state,
      target,
      branch,
      commitMessage: deployment.meta?.githubCommitMessage || title,
      sha: deployment.meta?.githubCommitSha?.slice(0, 7),
    },
  });

  return { ingested: true, eventId, projectId: binding.projectId };
}

export async function listProjectDeployments(params: {
  hqProjectId: string;
  vercelProjectId?: string | null;
  vercelTeamId?: string | null;
}): Promise<VercelDeploymentSummary[]> {
  const token = process.env.VERCEL_TOKEN?.trim();

  if (token && params.vercelProjectId) {
    try {
      const qs = new URLSearchParams({
        projectId: params.vercelProjectId,
        limit: "6",
      });
      if (params.vercelTeamId) qs.set("teamId", params.vercelTeamId);

      const res = await fetch(`https://api.vercel.com/v6/deployments?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      if (res.ok) {
        const data = (await res.json()) as {
          deployments?: Array<{
            uid: string;
            url: string;
            readyState?: string;
            state?: string;
            target?: string | null;
            createdAt?: number;
            meta?: { githubCommitRef?: string; githubCommitMessage?: string };
          }>;
        };

        return (data.deployments ?? []).map((d) => ({
          id: d.uid,
          url: d.url.startsWith("http") ? d.url : `https://${d.url}`,
          state: ((d.readyState || d.state || "READY").toUpperCase() as VercelDeploymentSummary["state"]),
          target: d.target === "production" ? "production" : "preview",
          branch: d.meta?.githubCommitRef || "main",
          commitMessage: d.meta?.githubCommitMessage || "Deployment",
          createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
          source: "vercel_api",
        }));
      }
    } catch (err) {
      console.warn("[vercel] Live deployment fetch failed, falling back to webhook events:", err);
    }
  }

  // Fallback to webhook-recorded Vercel deployment events in Postgres
  const db = await getDb();
  const events = await db
    .select()
    .from(activityEvents)
    .where(and(eq(activityEvents.projectId, params.hqProjectId), eq(activityEvents.source, "vercel")))
    .orderBy(desc(activityEvents.occurredAt))
    .limit(6);

  return events.map((evt) => {
    const meta = (evt.metadataJson ?? {}) as Record<string, string>;
    return {
      id: meta.deploymentId || evt.id,
      url: evt.url || "https://vercel.com",
      state: (meta.state as VercelDeploymentSummary["state"]) || "READY",
      target: meta.target === "production" ? "production" : "preview",
      branch: meta.branch || "main",
      commitMessage: meta.commitMessage || evt.title,
      createdAt: evt.occurredAt.toISOString(),
      source: "webhook_cache",
    };
  });
}

export async function triggerVercelAction(params: {
  action: "redeploy" | "promote";
  hqProjectId: string;
  vercelProjectId?: string | null;
  vercelTeamId?: string | null;
  deploymentId: string;
  deploymentUrl?: string;
}): Promise<{ ok: true; message: string; mode: "vercel_api" | "dev_simulated" }> {
  const token = process.env.VERCEL_TOKEN?.trim();
  const db = await getDb();

  if (token && params.vercelProjectId) {
    const teamQuery = params.vercelTeamId
      ? `?teamId=${encodeURIComponent(params.vercelTeamId)}`
      : "";

    if (params.action === "promote") {
      const res = await fetch(
        `https://api.vercel.com/v10/projects/${encodeURIComponent(params.vercelProjectId)}/promote/${encodeURIComponent(params.deploymentId)}${teamQuery}`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Vercel promote failed (${res.status}): ${text.slice(0, 180)}`);
      }
    } else {
      const res = await fetch(`https://api.vercel.com/v13/deployments${teamQuery}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: params.vercelProjectId,
          deploymentId: params.deploymentId,
          target: "preview",
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Vercel redeploy failed (${res.status}): ${text.slice(0, 180)}`);
      }
    }

    await db.insert(activityEvents).values({
      id: newId("evt"),
      projectId: params.hqProjectId,
      source: "vercel",
      eventType: params.action === "promote" ? "deployment.promoted" : "deployment.redeployed",
      title:
        params.action === "promote"
          ? `Promoted deployment ${params.deploymentId.slice(0, 10)} to Production`
          : `Triggered redeploy for ${params.deploymentId.slice(0, 10)}`,
      url: params.deploymentUrl || null,
      metadataJson: {
        deploymentId: params.deploymentId,
        state: "READY",
        target: params.action === "promote" ? "production" : "preview",
      },
    });

    return {
      ok: true,
      mode: "vercel_api",
      message:
        params.action === "promote"
          ? "Deployment promoted to Production via Vercel API."
          : "Redeploy triggered via Vercel API.",
    };
  }

  // Local dev simulation when VERCEL_TOKEN is not configured
  await db.insert(activityEvents).values({
    id: newId("evt"),
    projectId: params.hqProjectId,
    source: "vercel",
    eventType: params.action === "promote" ? "deployment.promoted" : "deployment.redeployed",
    title:
      params.action === "promote"
        ? `Production promotion queued (${params.deploymentId.slice(0, 10)})`
        : `Preview redeploy queued (${params.deploymentId.slice(0, 10)})`,
    url: params.deploymentUrl || null,
    metadataJson: {
      deploymentId: newId("dpl"),
      state: "READY",
      target: params.action === "promote" ? "production" : "preview",
      branch: params.action === "promote" ? "main" : "preview",
    },
  });

  return {
    ok: true,
    mode: "dev_simulated",
    message:
      params.action === "promote"
        ? "Simulated production promotion logged (add VERCEL_TOKEN in .env for live Vercel API control)."
        : "Simulated preview redeploy logged (add VERCEL_TOKEN in .env for live Vercel API control).",
  };
}
