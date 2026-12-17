import Link from "next/link";
import { Activity, BarChart3, CheckCircle2, Globe, Users } from "lucide-react";
import { AnalyticsStudioClient } from "@/components/analytics-studio-client";
import { getAgencyAnalytics } from "@/lib/agency-scale";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function HqAnalyticsPage() {
  const admin = await requireAdmin();
  const data = await getAgencyAnalytics();
  const brandName = process.env.NEXT_PUBLIC_BRAND_NAME || "Agency HQ";

  const funnelStages = [
    { label: "Lead", count: data.funnel.lead, color: "bg-amber-500" },
    { label: "Proposal", count: data.funnel.proposal, color: "bg-violet-500" },
    { label: "Onboarding", count: data.funnel.onboarding, color: "bg-sky-500" },
    { label: "Active Build", count: data.funnel.active, color: "bg-emerald-500" },
    { label: "Delivery / Offboard", count: data.funnel.delivery, color: "bg-indigo-500" },
    { label: "Completed", count: data.funnel.completed, color: "bg-zinc-400" },
  ];
  const maxStage = Math.max(1, ...funnelStages.map((s) => s.count));

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
          Agency Intelligence
        </p>
        <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
          Pipeline & Communication Health
        </h1>
        <p className="mt-1 text-xs text-[var(--hq-text-secondary)]">
          Live operational metrics computed directly from your Postgres workspace.
        </p>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--hq-text-muted)]">
            <span>Communication Health</span>
            <Activity className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--hq-text)]">
            {data.communication.communicationHealthPct}%
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
            Avg {data.communication.avgDaysSinceCheckpoint}d since last checkpoint
          </p>
        </div>

        <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--hq-text-muted)]">
            <span>Proposal Win Rate</span>
            <CheckCircle2 className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--hq-text)]">
            {data.proposals.winRatePct}%
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
            {data.proposals.accepted} accepted / {data.proposals.total} drafted
          </p>
        </div>

        <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--hq-text-muted)]">
            <span>Active Workload</span>
            <Users className="h-4 w-4 text-violet-500" />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--hq-text)]">
            {data.totals.activeClients}{" "}
            <span className="text-base font-normal text-[var(--hq-text-muted)]">
              + {data.totals.internalBuilds} labs
            </span>
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
            {data.totals.uniqueCollaborators} project collaborator
            {data.totals.uniqueCollaborators === 1 ? "" : "s"}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
          <div className="flex items-center justify-between text-xs text-[var(--hq-text-muted)]">
            <span>Public Showroom</span>
            <Globe className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-[var(--hq-text)]">
            {data.totals.publicCaseStudies}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
            <Link href="/" className="underline hover:text-[var(--hq-text)]">
              Live case studies on /work ↗
            </Link>
          </p>
        </div>
      </div>

      {/* Interactive Fabric Kit Chart, Globe & Woven Studio ID Card */}
      <AnalyticsStudioClient
        founderName={admin.name}
        brandName={brandName}
        communicationHealthPct={data.communication.communicationHealthPct}
        winRatePct={data.proposals.winRatePct}
        funnelLabels={funnelStages.map((s) => s.label)}
        funnelCounts={funnelStages.map((s) => s.count)}
        totalCheckpoints={data.communication.publishedCheckpoints}
        approvedCheckpoints={data.communication.approvedCheckpoints}
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Pipeline Funnel */}
        <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6 lg:col-span-7">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[var(--hq-text-secondary)]" />
            <h2 className="text-sm font-semibold text-[var(--hq-text)]">Client Pipeline Funnel</h2>
          </div>

          <div className="mt-5 space-y-3.5">
            {funnelStages.map((stage) => {
              const widthPct = Math.max(4, Math.round((stage.count / maxStage) * 100));
              return (
                <div key={stage.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--hq-text)]">{stage.label}</span>
                    <span className="font-mono text-[var(--hq-text-muted)]">{stage.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--hq-well)]">
                    <div
                      className={`h-full rounded-full ${stage.color}`}
                      style={{ width: `${stage.count === 0 ? 0 : widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Feedback & Checkpoint Loop Quality */}
        <section className="space-y-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6 lg:col-span-5">
          <h2 className="text-sm font-semibold text-[var(--hq-text)]">
            Build-in-the-Loop Quality
          </h2>

          <dl className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-2.5">
              <dt className="text-[var(--hq-text-secondary)]">Published Checkpoints</dt>
              <dd className="font-mono font-semibold text-[var(--hq-text)]">
                {data.communication.publishedCheckpoints}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-2.5">
              <dt className="text-[var(--hq-text-secondary)]">Client Approved</dt>
              <dd className="font-mono font-semibold text-emerald-400">
                {data.communication.approvedCheckpoints}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-2.5">
              <dt className="text-[var(--hq-text-secondary)]">Changes Requested</dt>
              <dd className="font-mono font-semibold text-amber-400">
                {data.communication.changesRequestedCheckpoints}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-2.5">
              <dt className="text-[var(--hq-text-secondary)]">Feedback Items Resolved</dt>
              <dd className="font-mono font-semibold text-[var(--hq-text)]">
                {data.feedback.resolved} / {data.feedback.total}
              </dd>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-2.5">
              <dt className="text-[var(--hq-text-secondary)]">Linked to GitHub Issues</dt>
              <dd className="font-mono font-semibold text-[var(--hq-text)]">
                {data.feedback.githubLinked}
              </dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}
