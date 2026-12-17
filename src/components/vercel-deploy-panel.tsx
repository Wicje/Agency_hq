"use client";

import { useActionState } from "react";
import { ExternalLink, RefreshCw, Rocket } from "lucide-react";
import { vercelDeploymentAction, type ActionFeedback } from "@/app/(hq)/hq/actions";
import type { VercelDeploymentSummary } from "@/lib/integrations/vercel";
import { formatRelativeDays } from "@/lib/utils";

const initialState: ActionFeedback = {};

const STATE_DOT: Record<VercelDeploymentSummary["state"], string> = {
  READY: "bg-emerald-500",
  BUILDING: "bg-amber-500 animate-pulse",
  QUEUED: "bg-sky-500",
  ERROR: "bg-rose-500",
  CANCELED: "bg-zinc-500",
};

export function VercelDeployPanel({
  projectId,
  vercelProjectId,
  deployments,
}: {
  projectId: string;
  vercelProjectId: string | null;
  deployments: VercelDeploymentSummary[];
}) {
  const [state, action, isPending] = useActionState(vercelDeploymentAction, initialState);

  return (
    <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--hq-border-subtle)] pb-3.5">
        <div>
          <h2 className="text-sm font-semibold text-[var(--hq-text)]">
            Vercel Deployments & Controls
          </h2>
          <p className="mt-0.5 font-mono text-[11px] text-[var(--hq-text-muted)]">
            {vercelProjectId ? `Project ID: ${vercelProjectId}` : "Link a Vercel Project ID in Stack Links"}
          </p>
        </div>
        <span className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
          {deployments[0]?.source === "vercel_api" ? "Live API" : "Webhook Feed"}
        </span>
      </div>

      {state.error ? (
        <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {state.error}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <p className="mt-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
          {state.message}
        </p>
      ) : null}

      {deployments.length > 0 ? (
        <div className="mt-4 space-y-2.5">
          {deployments.map((d) => (
            <div
              key={d.id}
              className="flex flex-col justify-between gap-3 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3 sm:flex-row sm:items-center"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${STATE_DOT[d.state]}`} />
                  <span className="font-mono text-[11px] font-semibold uppercase text-[var(--hq-text)]">
                    {d.target}
                  </span>
                  <span className="rounded border border-[var(--hq-border)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                    {d.branch}
                  </span>
                  <span className="font-mono text-[10px] text-[var(--hq-text-muted)]">
                    {formatRelativeDays(d.createdAt)}
                  </span>
                </div>
                <p className="mt-1 truncate text-xs text-[var(--hq-text-secondary)]">
                  {d.commitMessage}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <a
                  href={d.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--hq-text)] hover:border-[var(--hq-text-muted)]"
                >
                  Preview
                  <ExternalLink className="h-3 w-3" />
                </a>

                <form action={action}>
                  <input type="hidden" name="projectId" value={projectId} />
                  <input type="hidden" name="deploymentId" value={d.id} />
                  <input type="hidden" name="deploymentUrl" value={d.url} />
                  <input type="hidden" name="actionType" value="redeploy" />
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)] disabled:opacity-50"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Redeploy
                  </button>
                </form>

                {d.target !== "production" ? (
                  <form action={action}>
                    <input type="hidden" name="projectId" value={projectId} />
                    <input type="hidden" name="deploymentId" value={d.id} />
                    <input type="hidden" name="deploymentUrl" value={d.url} />
                    <input type="hidden" name="actionType" value="promote" />
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex items-center gap-1 rounded-md bg-[var(--hq-cta-bg)] px-2.5 py-1 text-[11px] font-semibold text-[var(--hq-cta-text)] hover:opacity-90 disabled:opacity-50"
                    >
                      <Rocket className="h-3 w-3" />
                      Promote
                    </button>
                  </form>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--hq-border)] p-4 text-xs text-[var(--hq-text-muted)]">
          No deployments recorded yet. Push to GitHub, connect a Vercel webhook, or use{" "}
          <strong>Simulate Build Activity</strong> in Stack Links.
        </p>
      )}
    </section>
  );
}
