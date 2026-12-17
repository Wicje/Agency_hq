import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { ProjectStatusBadge, ProposalStatusBadge } from "@/components/ui";
import { getDb } from "@/db";
import { leads, projects, proposals } from "@/db/schema";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HqLeadsPage() {
  const db = await getDb();

  const leadRows = await db
    .select({
      lead: leads,
      project: projects,
    })
    .from(leads)
    .leftJoin(projects, eq(leads.projectId, projects.id))
    .orderBy(desc(leads.createdAt));

  const allProposals = await db
    .select()
    .from(proposals)
    .orderBy(desc(proposals.version));

  const latestProposalByProject = new Map<string, (typeof allProposals)[number]>();
  for (const prop of allProposals) {
    if (!latestProposalByProject.has(prop.projectId)) {
      latestProposalByProject.set(prop.projectId, prop);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-[var(--hq-text-muted)]">
            Pipeline
          </p>
          <h1 className="mt-1 text-2xl font-medium tracking-tight text-[var(--hq-text)]">
            Leads & Proposal Reviews
          </h1>
        </div>
        <Link
          href="/inquire"
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-surface)] px-3.5 py-2 text-xs font-medium text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)]"
        >
          Open Public Lead Form ↗
        </Link>
      </div>

      <div className="space-y-3.5">
        {leadRows.map(({ lead, project }) => {
          const proposal = project ? latestProposalByProject.get(project.id) : null;
          return (
            <div
              key={lead.id}
              className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 transition hover:border-[var(--hq-text-muted)]"
            >
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-[var(--hq-text)]">
                      {project?.name || `${lead.name} Inquiry`}
                    </h2>
                    {project ? <ProjectStatusBadge status={project.status} /> : null}
                    {proposal ? <ProposalStatusBadge status={proposal.status} /> : null}
                  </div>
                  <p className="text-xs text-[var(--hq-text-secondary)]">
                    <span className="font-medium text-[var(--hq-text)]">{lead.name}</span>
                    {lead.company ? ` (${lead.company})` : ""} · {lead.email} · Received{" "}
                    {formatDate(lead.createdAt)}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1 font-mono text-[11px] text-[var(--hq-text-muted)]">
                    <span className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-0.5">
                      Budget: {lead.budgetRange}
                    </span>
                    <span className="rounded border border-[var(--hq-border)] bg-[var(--hq-well)] px-2 py-0.5">
                      Timeline: {lead.timeline}
                    </span>
                  </div>
                </div>

                {project ? (
                  <Link
                    href={`/hq/projects/${project.id}?tab=proposal`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {proposal?.status === "internal_review"
                      ? "Review & Approve"
                      : "Open Proposal Studio"}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                ) : null}
              </div>

              <p className="mt-4 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3.5 text-xs leading-relaxed text-[var(--hq-text-secondary)]">
                {lead.brief}
              </p>
            </div>
          );
        })}

        {leadRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--hq-border)] bg-[var(--hq-surface)] p-12 text-center">
            <p className="text-sm font-medium text-[var(--hq-text)]">No leads captured yet</p>
            <p className="mt-1 text-xs text-[var(--hq-text-muted)]">
              Submit a brief through{" "}
              <Link href="/inquire" className="font-medium text-[var(--hq-text)] underline">
                /inquire
              </Link>{" "}
              to trigger an automatic Lead project and founder-review proposal draft.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
