import { and, asc, desc, eq, ne } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { CheckSquare, ExternalLink, FolderDown, Layers, Square } from "lucide-react";
import { toggleClientChecklistAction } from "@/app/(portal)/portal/[slug]/actions";
import { AcceptProposalCard } from "@/components/accept-proposal-card";
import { PortalCheckpointCard } from "@/components/portal-checkpoint-card";
import { ProjectStatusBadge } from "@/components/ui";
import { getDb } from "@/db";
import { assets, checklists, checkpoints, feedbackItems, projects, proposals } from "@/db/schema";
import { getCurrentUser, getUserProjectRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

const PORTAL_STEPS = [
  { key: "proposal", label: "Proposal" },
  { key: "onboarding", label: "Onboarding" },
  { key: "active", label: "Active Build" },
  { key: "delivery", label: "Delivery" },
  { key: "completed", label: "Completed" },
] as const;

function getStepIndex(status: string): number {
  if (status === "lead" || status === "proposal") return 0;
  if (status === "onboarding") return 1;
  if (status === "active") return 2;
  if (status === "delivery" || status === "offboarding") return 3;
  return 4;
}

export default async function ClientPortalProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?mode=client&next=${encodeURIComponent(`/portal/${slug}`)}`);
  }

  const db = await getDb();
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.slug, slug))
    .limit(1);

  if (!project) {
    notFound();
  }

  const role = await getUserProjectRole(user, project.id);
  if (!role) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-8 text-center">
        <h1 className="text-lg font-semibold text-zinc-950">Portal Access Restricted</h1>
        <p className="mt-2 text-sm text-zinc-600">
          You are signed in as <strong>{user.email}</strong>, which is not listed on this project.
          Sign out and open the magic link sent to your project email.
        </p>
      </div>
    );
  }

  const [visibleProposals, publishedCheckpoints, projectChecklists, projectFeedback, clientAssets] =
    await Promise.all([
      db
        .select()
        .from(proposals)
        .where(
          and(
            eq(proposals.projectId, project.id),
            ne(proposals.status, "draft"),
            ne(proposals.status, "internal_review"),
          ),
        )
        .orderBy(desc(proposals.version)),
      db
        .select()
        .from(checkpoints)
        .where(and(eq(checkpoints.projectId, project.id), ne(checkpoints.status, "draft")))
        .orderBy(desc(checkpoints.publishedAt)),
      db
        .select()
        .from(checklists)
        .where(eq(checklists.projectId, project.id))
        .orderBy(asc(checklists.phase), asc(checklists.sortOrder)),
      db
        .select()
        .from(feedbackItems)
        .where(eq(feedbackItems.projectId, project.id))
        .orderBy(desc(feedbackItems.createdAt)),
      db
        .select()
        .from(assets)
        .where(and(eq(assets.projectId, project.id), eq(assets.visibility, "client")))
        .orderBy(desc(assets.createdAt)),
    ]);

  const feedbackByCheckpoint = new Map<string, typeof projectFeedback>();
  for (const fb of projectFeedback) {
    const list = feedbackByCheckpoint.get(fb.checkpointId) ?? [];
    list.push(fb);
    feedbackByCheckpoint.set(fb.checkpointId, list);
  }

  const activeProposal = visibleProposals[0] ?? null;
  const currentStepIdx = getStepIndex(project.status);

  return (
    <div className="space-y-8">
      {/* Header & Progress Stepper */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-zinc-400">
              {project.clientCompany || "Client Workspace"}
            </p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-zinc-950">
              {project.name}
            </h1>
            {project.summary ? (
              <p className="mt-2 max-w-2xl text-sm text-zinc-600">{project.summary}</p>
            ) : null}
          </div>
          <ProjectStatusBadge status={project.status} />
        </div>

        {/* Clean stage progress */}
        <div className="mt-7 grid grid-cols-5 gap-2">
          {PORTAL_STEPS.map((step, idx) => {
            const done = idx < currentStepIdx;
            const current = idx === currentStepIdx;
            return (
              <div key={step.key} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full ${
                    done
                      ? "bg-emerald-500"
                      : current
                        ? "bg-zinc-950"
                        : "bg-zinc-200"
                  }`}
                />
                <p
                  className={`font-mono text-[11px] ${
                    current ? "font-semibold text-zinc-950" : "text-zinc-400"
                  }`}
                >
                  {step.label}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Proposal Review / Acceptance */}
      {activeProposal ? (
        <AcceptProposalCard
          proposal={activeProposal}
          projectSlug={project.slug}
          defaultSignerName={user.name || project.clientName || ""}
        />
      ) : null}

      {/* Onboarding / Offboarding Checklists */}
      {projectChecklists.length > 0 ? (
        <section className="rounded-3xl border border-zinc-200 bg-white p-6 md:p-8">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-zinc-950">Kickoff & Handover Checklist</h2>
              <p className="mt-0.5 text-xs text-zinc-500">
                You can check off client items directly. Agency tasks update in real time as we
                provision your build.
              </p>
            </div>
            <span className="font-mono text-xs text-zinc-500">
              {projectChecklists.filter((c) => c.completedAt).length}/{projectChecklists.length}{" "}
              done
            </span>
          </div>

          <ul className="mt-5 space-y-2.5">
            {projectChecklists.map((item) => {
              const isDone = Boolean(item.completedAt);
              const canToggle = role !== "client" || item.ownerSide === "client";
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-100 bg-[#fafaf9] px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    {canToggle ? (
                      <form action={toggleClientChecklistAction}>
                        <input type="hidden" name="itemId" value={item.id} />
                        <input type="hidden" name="projectSlug" value={project.slug} />
                        <input type="hidden" name="completed" value={String(!isDone)} />
                        <button type="submit" className="text-zinc-700 hover:text-zinc-950">
                          {isDone ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                      </form>
                    ) : isDone ? (
                      <CheckSquare className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Square className="h-4 w-4 text-zinc-300" />
                    )}
                    <span
                      className={`text-sm ${
                        isDone ? "text-zinc-400 line-through" : "text-zinc-800"
                      }`}
                    >
                      {item.title}
                    </span>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                      item.ownerSide === "client"
                        ? "bg-zinc-900 text-white"
                        : "border border-zinc-200 bg-white text-zinc-500"
                    }`}
                  >
                    {item.ownerSide === "client" ? "Your task" : "Studio"}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* Published Checkpoints */}
      <section className="rounded-3xl border border-zinc-200 bg-white p-6 md:p-8">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-zinc-700" />
          <h2 className="text-lg font-semibold text-zinc-950">Build-in-the-Loop Checkpoints</h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Curated progress drops with live staging previews and design frames.
        </p>

        {publishedCheckpoints.length > 0 ? (
          <div className="mt-5 space-y-5">
            {publishedCheckpoints.map((chk) => (
              <PortalCheckpointCard
                key={chk.id}
                checkpoint={chk}
                projectSlug={project.slug}
                feedback={feedbackByCheckpoint.get(chk.id) ?? []}
              />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed border-zinc-200 p-6 text-center text-xs text-zinc-500">
            Your first build checkpoint will appear here as soon as development kicks off.
          </p>
        )}
      </section>

      {/* Client Deliverables & Handover Assets */}
      {clientAssets.length > 0 ? (
        <section className="rounded-3xl border border-zinc-200 bg-white p-6 md:p-8">
          <div className="flex items-center gap-2">
            <FolderDown className="h-4 w-4 text-zinc-700" />
            <h2 className="text-lg font-semibold text-zinc-950">Shared Deliverables & Files</h2>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            Handover documents, walkthroughs, and assets shared directly with your team.
          </p>

          <ul className="mt-4 space-y-2.5">
            {clientAssets.map((asset) => (
              <li
                key={asset.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-[#fafaf9] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-zinc-950">{asset.name}</p>
                  <p className="font-mono text-[11px] text-zinc-500">
                    {asset.mimeType || "deliverable"}
                  </p>
                </div>
                <a
                  href={asset.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium text-zinc-900 transition hover:border-zinc-500"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
