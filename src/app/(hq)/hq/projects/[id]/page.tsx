import { asc, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  GitBranch,
  MessageSquareWarning,
  Square,
} from "lucide-react";
import {
  convertFeedbackToIssueAction,
  toggleChecklistItemAction,
  toggleFeedbackResolvedAction,
  updateProjectStatusAction,
} from "@/app/(hq)/hq/actions";
import { CheckpointComposer } from "@/components/checkpoint-composer";
import { CommsWorkspace } from "@/components/comms-workspace";
import { IntegrationsEditor } from "@/components/integrations-editor";
import { PortalLinkGenerator } from "@/components/portal-link-generator";
import {
  CaseStudyPublisherPanel,
  ProjectAssetsPanel,
  TeamMembersPanel,
} from "@/components/project-scale-panels";
import { ProposalStudio } from "@/components/proposal-studio";
import {
  MarkdownLite,
  ProjectStatusBadge,
  ProjectTypePill,
  ProposalStatusBadge,
} from "@/components/ui";
import { VercelDeployPanel } from "@/components/vercel-deploy-panel";
import { getDb } from "@/db";
import {
  activityEvents,
  assets,
  checklists,
  checkpoints,
  feedbackItems,
  projectIntegrations,
  projectMembers,
  projects,
  proposals,
  users,
} from "@/db/schema";
import { getUserProjectRole, requireHqAccess } from "@/lib/auth";
import { PROJECT_STATUSES, STATUS_META } from "@/lib/domain";
import { listFocusedGmailThreads } from "@/lib/integrations/gmail";
import { listProjectDeployments } from "@/lib/integrations/vercel";
import { formatDate, formatRelativeDays } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HqProjectDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  const currentUser = await requireHqAccess();

  const db = await getDb();
  const [project] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  if (!project) {
    notFound();
  }

  const projectRole = await getUserProjectRole(currentUser, project.id);
  if (!projectRole || projectRole === "client") {
    return (
      <div className="mx-auto max-w-md rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-8 text-center">
        <h1 className="text-base font-semibold text-[var(--hq-text)]">Access Restricted</h1>
        <p className="mt-2 text-xs text-[var(--hq-text-muted)]">
          You are not assigned as a collaborator on this project.
        </p>
      </div>
    );
  }
  const isAdmin = currentUser.globalRole === "admin";

  const [
    projectProposals,
    projectCheckpoints,
    projectEvents,
    projectChecklists,
    [integration],
    projectFeedback,
    projectAssets,
    memberRows,
  ] = await Promise.all([
    db
      .select()
      .from(proposals)
      .where(eq(proposals.projectId, project.id))
      .orderBy(desc(proposals.version)),
    db
      .select()
      .from(checkpoints)
      .where(eq(checkpoints.projectId, project.id))
      .orderBy(desc(checkpoints.createdAt)),
    db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.projectId, project.id))
      .orderBy(desc(activityEvents.occurredAt))
      .limit(25),
    db
      .select()
      .from(checklists)
      .where(eq(checklists.projectId, project.id))
      .orderBy(asc(checklists.phase), asc(checklists.sortOrder)),
    db
      .select()
      .from(projectIntegrations)
      .where(eq(projectIntegrations.projectId, project.id))
      .limit(1),
    db
      .select()
      .from(feedbackItems)
      .where(eq(feedbackItems.projectId, project.id))
      .orderBy(desc(feedbackItems.createdAt)),
    db
      .select()
      .from(assets)
      .where(eq(assets.projectId, project.id))
      .orderBy(desc(assets.createdAt)),
    db
      .select({
        userId: users.id,
        name: users.name,
        email: users.email,
        role: projectMembers.role,
        specialtyLabel: projectMembers.specialtyLabel,
        showOnPublicSite: users.showOnPublicSite,
      })
      .from(projectMembers)
      .innerJoin(users, eq(projectMembers.userId, users.id))
      .where(eq(projectMembers.projectId, project.id)),
  ]);

  const filterEmails = Array.from(
    new Set([
      ...(project.clientEmail ? [project.clientEmail] : []),
      ...(integration?.gmailFilterAddressesJson ?? []),
    ]),
  );

  const [deployments, projectThreads] = await Promise.all([
    listProjectDeployments({
      hqProjectId: project.id,
      vercelProjectId: integration?.vercelProjectId,
      vercelTeamId: integration?.vercelTeamId,
    }),
    listFocusedGmailThreads({
      userId: currentUser.id,
      projectId: project.id,
      filterEmails,
    }),
  ]);

  const latestProposal = projectProposals[0] ?? null;
  const activeTab =
    tab === "proposal" ||
    tab === "checklists" ||
    tab === "integrations" ||
    tab === "comms" ||
    tab === "assets" ||
    tab === "team" ||
    tab === "showcase"
      ? tab
      : "overview";

  const unannouncedEvents = projectEvents.filter(
    (e) => !e.includedInCheckpointId && (e.source === "github" || e.source === "vercel"),
  );
  const openFeedbackCount = projectFeedback.filter((f) => f.status === "open").length;
  const onboardingItems = projectChecklists.filter((c) => c.phase === "onboarding");
  const offboardingItems = projectChecklists.filter((c) => c.phase === "offboarding");
  const checkpointTitleMap = new Map(projectCheckpoints.map((c) => [c.id, c.title]));

  return (
    <div className="space-y-6">
      <Link
        href="/hq/projects"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hq-text-muted)] transition hover:text-[var(--hq-text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        All Projects
      </Link>

      {/* Header Card */}
      <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <ProjectTypePill type={project.type} />
              <ProjectStatusBadge status={project.status} />
              {latestProposal ? <ProposalStatusBadge status={latestProposal.status} /> : null}
              {openFeedbackCount > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-xs font-medium text-rose-400">
                  {openFeedbackCount} open feedback
                </span>
              ) : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--hq-text)]">
              {project.name}
            </h1>
            {project.summary ? (
              <p className="max-w-2xl text-xs leading-relaxed text-[var(--hq-text-secondary)]">
                {project.summary}
              </p>
            ) : null}
            {project.type === "client" ? (
              <p className="text-xs text-[var(--hq-text-muted)]">
                Client:{" "}
                <span className="font-medium text-[var(--hq-text)]">
                  {project.clientName || "—"}
                </span>
                {project.clientCompany ? ` · ${project.clientCompany}` : ""}
                {project.clientEmail ? ` · ${project.clientEmail}` : ""}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form action={updateProjectStatusAction} className="flex items-center gap-2">
              <input type="hidden" name="projectId" value={project.id} />
              <select
                name="status"
                defaultValue={project.status}
                className="rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-1.5 text-xs font-medium text-[var(--hq-text)] outline-none focus:border-[var(--hq-text-secondary)]"
              >
                {PROJECT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    Stage: {STATUS_META[s].label}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="rounded-lg bg-[var(--hq-cta-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--hq-cta-text)] transition hover:opacity-90"
              >
                Update
              </button>
            </form>

            {project.type === "client" ? (
              <Link
                href={`/portal/${project.slug}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--hq-border)] bg-[var(--hq-well)] px-3 py-1.5 text-xs font-medium text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)]"
              >
                Preview Portal
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            ) : null}

            <PortalLinkGenerator projectId={project.id} clientEmail={project.clientEmail} />
          </div>
        </div>

        {/* Tab Bar */}
        <div className="mt-5 flex flex-wrap gap-1 border-t border-[var(--hq-border-subtle)] pt-4">
          {[
            { key: "overview", label: "Build & Checkpoints" },
            ...(latestProposal && isAdmin ? [{ key: "proposal", label: "Proposal Studio" }] : []),
            ...(isAdmin ? [{ key: "comms", label: `Comms (${projectThreads.length})` }] : []),
            { key: "assets", label: `Assets (${projectAssets.length})` },
            { key: "checklists", label: `Checklists (${projectChecklists.length})` },
            { key: "team", label: `Team (${memberRows.length})` },
            ...(isAdmin ? [{ key: "showcase", label: "Case Study" }] : []),
            { key: "integrations", label: "Stack Links" },
          ].map((item) => (
            <Link
              key={item.key}
              href={`/hq/projects/${project.id}?tab=${item.key}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                activeTab === item.key
                  ? "bg-[var(--hq-cta-bg)] text-[var(--hq-cta-text)]"
                  : "text-[var(--hq-text-secondary)] hover:bg-[var(--hq-pill-active)] hover:text-[var(--hq-text)]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Proposal Studio Tab */}
      {activeTab === "proposal" && latestProposal ? (
        <ProposalStudio
          proposal={latestProposal}
          projectId={project.id}
          clientEmail={project.clientEmail}
        />
      ) : null}

      {/* Comms Tab */}
      {activeTab === "comms" && isAdmin ? (
        <CommsWorkspace threads={projectThreads} scopedProjectId={project.id} />
      ) : null}

      {/* Assets & Deliverables Tab */}
      {activeTab === "assets" ? (
        <ProjectAssetsPanel projectId={project.id} items={projectAssets} isAdmin={isAdmin} />
      ) : null}

      {/* Team & Collaborators Tab */}
      {activeTab === "team" ? (
        <TeamMembersPanel projectId={project.id} members={memberRows} isAdmin={isAdmin} />
      ) : null}

      {/* Close-the-Loop Portfolio Case Study Tab */}
      {activeTab === "showcase" && isAdmin ? (
        <CaseStudyPublisherPanel
          projectId={project.id}
          projectSlug={project.slug}
          projectName={project.name}
          projectSummary={project.summary}
          isPublicCaseStudy={project.isPublicCaseStudy}
          caseStudy={project.caseStudyJson ?? null}
        />
      ) : null}

      {/* Checklists Tab */}
      {activeTab === "checklists" ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[
            { title: "Onboarding Checklist", phase: "onboarding", items: onboardingItems },
            { title: "Offboarding Checklist", phase: "offboarding", items: offboardingItems },
          ].map((group) => (
            <section
              key={group.phase}
              className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5"
            >
              <h2 className="text-sm font-semibold text-[var(--hq-text)]">{group.title}</h2>
              <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
                Shared progress across agency and client tasks.
              </p>

              {group.items.length > 0 ? (
                <ul className="mt-4 space-y-2">
                  {group.items.map((item) => {
                    const isDone = Boolean(item.completedAt);
                    return (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3"
                      >
                        <form
                          action={toggleChecklistItemAction}
                          className="flex items-start gap-2.5"
                        >
                          <input type="hidden" name="itemId" value={item.id} />
                          <input type="hidden" name="projectId" value={project.id} />
                          <input type="hidden" name="completed" value={String(!isDone)} />
                          <button type="submit" className="mt-0.5 text-[var(--hq-text-secondary)]">
                            {isDone ? (
                              <CheckSquare className="h-4 w-4 text-emerald-500" />
                            ) : (
                              <Square className="h-4 w-4" />
                            )}
                          </button>
                          <span
                            className={`text-xs leading-relaxed ${
                              isDone
                                ? "text-[var(--hq-text-muted)] line-through"
                                : "text-[var(--hq-text)]"
                            }`}
                          >
                            {item.title}
                          </span>
                        </form>
                        <span className="shrink-0 rounded border border-[var(--hq-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                          {item.ownerSide}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-4 rounded-lg border border-dashed border-[var(--hq-border)] p-4 text-xs text-[var(--hq-text-muted)]">
                  Move the project stage to <strong>{group.phase}</strong> to auto-provision the
                  template.
                </p>
              )}
            </section>
          ))}
        </div>
      ) : null}

      {/* Stack Links & Webhooks Tab */}
      {activeTab === "integrations" ? (
        <IntegrationsEditor
          projectId={project.id}
          initial={{
            githubRepoFullName: integration?.githubRepoFullName || "",
            vercelProjectId: integration?.vercelProjectId || "",
            vercelTeamId: integration?.vercelTeamId || "",
            figmaUrl: integration?.figmaUrl || "",
            notionPageLinks: integration?.notionPageLinksJson ?? [],
            gmailFilterAddresses: integration?.gmailFilterAddressesJson ?? [],
          }}
        />
      ) : null}

      {/* Overview & Build-in-the-Loop Tab */}
      {activeTab === "overview" ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Checkpoint Composer + Client Feedback + Checkpoints History */}
          <div className="space-y-6 lg:col-span-7">
            <CheckpointComposer
              projectId={project.id}
              unannouncedEvents={unannouncedEvents}
              defaultPreviewUrl={deployments[0]?.url || ""}
              defaultFigmaUrl={integration?.figmaUrl || ""}
            />

            {/* Client Feedback Triage */}
            {projectFeedback.length > 0 ? (
              <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--hq-border-subtle)] pb-3">
                  <div className="flex items-center gap-2">
                    <MessageSquareWarning className="h-4 w-4 text-amber-500" />
                    <h2 className="text-sm font-semibold text-[var(--hq-text)]">
                      Client Feedback Triage
                    </h2>
                  </div>
                  <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                    {openFeedbackCount} open
                  </span>
                </div>

                <div className="mt-4 space-y-3">
                  {projectFeedback.map((fb) => {
                    const isResolved = fb.status === "resolved";
                    return (
                      <div
                        key={fb.id}
                        className="rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-3.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--hq-text-muted)]">
                              {checkpointTitleMap.get(fb.checkpointId) || "Checkpoint"} ·{" "}
                              {formatDate(fb.createdAt)}
                            </p>
                            <p
                              className={`mt-1.5 text-xs leading-relaxed ${
                                isResolved
                                  ? "text-[var(--hq-text-muted)] line-through"
                                  : "text-[var(--hq-text)]"
                              }`}
                            >
                              {fb.body}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                              isResolved
                                ? "bg-emerald-500/15 text-emerald-400"
                                : "bg-amber-500/15 text-amber-400"
                            }`}
                          >
                            {fb.status}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--hq-border-subtle)] pt-2.5">
                          {fb.githubIssueUrl ? (
                            <a
                              href={fb.githubIssueUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 font-mono text-[11px] text-[var(--hq-text)] hover:border-[var(--hq-text-muted)]"
                            >
                              <GitBranch className="h-3 w-3" />
                              GitHub Issue ↗
                            </a>
                          ) : (
                            <form action={convertFeedbackToIssueAction}>
                              <input type="hidden" name="feedbackId" value={fb.id} />
                              <input type="hidden" name="projectId" value={project.id} />
                              <button
                                type="submit"
                                className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] bg-[var(--hq-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--hq-text)] hover:border-[var(--hq-text-muted)]"
                              >
                                <GitBranch className="h-3 w-3" />
                                Create GitHub Issue
                              </button>
                            </form>
                          )}

                          <form action={toggleFeedbackResolvedAction}>
                            <input type="hidden" name="feedbackId" value={fb.id} />
                            <input type="hidden" name="projectId" value={project.id} />
                            <input type="hidden" name="resolved" value={String(!isResolved)} />
                            <button
                              type="submit"
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--hq-border)] px-2.5 py-1 text-[11px] font-medium text-[var(--hq-text-secondary)] hover:text-[var(--hq-text)]"
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {isResolved ? "Reopen" : "Mark Resolved"}
                            </button>
                          </form>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ) : null}

            {/* Published Checkpoints History */}
            <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--hq-text)]">
                  Published Checkpoints ({projectCheckpoints.length})
                </h2>
                <span className="font-mono text-[11px] text-[var(--hq-text-muted)]">
                  Last update: {formatRelativeDays(project.lastCheckpointAt)}
                </span>
              </div>

              {projectCheckpoints.length > 0 ? (
                <div className="mt-4 space-y-3">
                  {projectCheckpoints.map((chk) => (
                    <div
                      key={chk.id}
                      className="rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-semibold text-[var(--hq-text)]">{chk.title}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase ${
                            chk.status === "approved"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : chk.status === "changes_requested"
                                ? "bg-amber-500/15 text-amber-400"
                                : "bg-sky-500/15 text-sky-400"
                          }`}
                        >
                          {chk.status.replace("_", " ")}
                        </span>
                      </div>
                      <MarkdownLite
                        content={chk.summaryMd}
                        className="mt-2 text-xs [&_p]:text-[var(--hq-text-secondary)] [&_li]:text-[var(--hq-text-secondary)] [&_h4]:text-[var(--hq-text)] [&_strong]:text-[var(--hq-text)]"
                      />
                      <div className="mt-3 flex flex-wrap gap-3 font-mono text-[11px]">
                        {chk.previewUrl ? (
                          <a
                            href={chk.previewUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--hq-text)] underline underline-offset-4"
                          >
                            Vercel Preview ↗
                          </a>
                        ) : null}
                        {chk.figmaEmbedUrl ? (
                          <a
                            href={chk.figmaEmbedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[var(--hq-text-secondary)] underline underline-offset-4"
                          >
                            Figma Frame ↗
                          </a>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 rounded-lg border border-dashed border-[var(--hq-border)] p-5 text-xs text-[var(--hq-text-muted)]">
                  No client checkpoints published yet. Use the composer above to publish your first
                  update.
                </p>
              )}
            </section>
          </div>

          {/* Right 5 cols: Vercel Deployments + Notion SOPs + Internal Feed */}
          <div className="space-y-6 lg:col-span-5">
            <VercelDeployPanel
              projectId={project.id}
              vercelProjectId={integration?.vercelProjectId ?? null}
              deployments={deployments}
            />

            {/* Linked Notion Docs */}
            <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-[var(--hq-text-secondary)]" />
                  <h2 className="text-sm font-semibold text-[var(--hq-text)]">
                    Notion SOPs & Docs
                  </h2>
                </div>
                <Link
                  href={`/hq/projects/${project.id}?tab=integrations`}
                  className="text-xs text-[var(--hq-text-muted)] hover:text-[var(--hq-text)]"
                >
                  Edit
                </Link>
              </div>
              {integration?.notionPageLinksJson && integration.notionPageLinksJson.length > 0 ? (
                <ul className="mt-3 space-y-2">
                  {integration.notionPageLinksJson.map((doc, idx) => (
                    <li key={idx}>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3 py-2 text-xs text-[var(--hq-text)] transition hover:border-[var(--hq-text-muted)]"
                      >
                        <span className="truncate font-medium">{doc.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-[var(--hq-text-muted)]" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-[var(--hq-text-muted)]">
                  Link Notion specs or SOPs in Stack Links.
                </p>
              )}
            </section>

            {/* Raw Internal Activity Stream */}
            <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5">
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-[var(--hq-text-secondary)]" />
                <h2 className="text-sm font-semibold text-[var(--hq-text)]">
                  Internal Activity Stream
                </h2>
              </div>
              <div className="mt-4 space-y-3">
                {projectEvents.slice(0, 10).map((evt) => (
                  <div
                    key={evt.id}
                    className="border-l-2 border-[var(--hq-border)] pl-3 text-xs"
                  >
                    <p className="font-medium text-[var(--hq-text)]">{evt.title}</p>
                    <p className="mt-0.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                      {evt.source.toUpperCase()} · {formatRelativeDays(evt.occurredAt)}
                      {evt.includedInCheckpointId ? " · Included in checkpoint" : ""}
                    </p>
                  </div>
                ))}
                {projectEvents.length === 0 ? (
                  <p className="text-xs text-[var(--hq-text-muted)]">No activity logged yet.</p>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      ) : null}
    </div>
  );
}
