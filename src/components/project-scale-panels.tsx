"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  Eye,
  EyeOff,
  FolderPlus,
  Globe,
  Trash2,
  UserPlus,
} from "lucide-react";
import {
  addProjectAssetAction,
  deleteProjectAssetAction,
  inviteCollaboratorAction,
  removeCollaboratorAction,
  saveCaseStudyAction,
  toggleAssetVisibilityAction,
  type ActionFeedback,
} from "@/app/(hq)/hq/actions";
import { Folder } from "@/components/fabricui/folder";
import { Scrubber } from "@/components/fabricui/scrubber";
import { Zipper } from "@/components/fabricui/zipper";
import type { CaseStudyData } from "@/lib/domain";
import { SPECIALTIES } from "@/lib/domain";
import { formatDate } from "@/lib/utils";

const initialFeedback: ActionFeedback = {};

export function TeamMembersPanel({
  projectId,
  members,
  isAdmin,
}: {
  projectId: string;
  members: Array<{
    userId: string;
    name: string;
    email: string;
    role: string;
    specialtyLabel: string | null;
    showOnPublicSite: boolean;
  }>;
  isAdmin: boolean;
}) {
  const [state, action, isPending] = useActionState(inviteCollaboratorAction, initialFeedback);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 lg:col-span-7">
        <h2 className="text-sm font-semibold text-[var(--hq-text)]">
          Project Access & Collaborators ({members.length})
        </h2>
        <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
          Collaborators can only access assigned projects and never see your private Gmail,
          Calendar, or other clients.
        </p>

        <ul className="mt-4 space-y-2.5">
          {members.map((m) => (
            <li
              key={m.userId}
              className="flex items-center justify-between gap-3 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-3"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-semibold text-[var(--hq-text)]">{m.name}</p>
                  <span className="rounded border border-[var(--hq-border)] px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                    {m.role}
                  </span>
                  {m.specialtyLabel ? (
                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 font-mono text-[10px] text-indigo-400">
                      {m.specialtyLabel}
                    </span>
                  ) : null}
                </div>
                <p className="mt-0.5 font-mono text-[11px] text-[var(--hq-text-muted)]">
                  {m.email}
                </p>
              </div>

              {isAdmin && m.role === "collaborator" ? (
                <form action={removeCollaboratorAction}>
                  <input type="hidden" name="projectId" value={projectId} />
                  <input type="hidden" name="userId" value={m.userId} />
                  <button
                    type="submit"
                    className="rounded-md p-1.5 text-[var(--hq-text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                    title="Remove collaborator"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {isAdmin ? (
        <form
          action={action}
          className="space-y-3.5 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 lg:col-span-5"
        >
          <input type="hidden" name="projectId" value={projectId} />
          <div className="flex items-center gap-2 border-b border-[var(--hq-border-subtle)] pb-3">
            <UserPlus className="h-4 w-4 text-[var(--hq-text-secondary)]" />
            <h3 className="text-sm font-semibold text-[var(--hq-text)]">Invite Collaborator</h3>
          </div>

          {state.error ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {state.error}
            </p>
          ) : null}
          {state.ok && state.message ? (
            <div className="space-y-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
              <p>{state.message}</p>
              {state.magicUrl ? (
                <a href={state.magicUrl} className="inline-flex items-center gap-1 underline">
                  Open invite link <ExternalLink className="h-3 w-3" />
                </a>
              ) : null}
            </div>
          ) : null}

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              Name *
            </label>
            <input
              name="name"
              required
              placeholder="Sora Takahashi"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              Email *
            </label>
            <input
              name="email"
              type="email"
              required
              placeholder="sora@freelance.dev"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              Specialty Tag
            </label>
            <select
              name="specialty"
              defaultValue="frontend"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
            >
              {SPECIALTIES.filter((s) => s !== "founder").map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              Short Bio (optional)
            </label>
            <input
              name="bio"
              placeholder="Frontend & motion specialist..."
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--hq-text-secondary)]">
            <input type="checkbox" name="showOnPublicSite" className="rounded" />
            Show in Public Showroom People grid
          </label>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? "Sending Invite..." : "Invite to Project"}
          </button>
        </form>
      ) : null}
    </div>
  );
}

export function ProjectAssetsPanel({
  projectId,
  items,
  isAdmin,
}: {
  projectId: string;
  items: Array<{
    id: string;
    name: string;
    url: string;
    mimeType: string | null;
    visibility: "internal" | "client";
    createdAt: Date;
  }>;
  isAdmin: boolean;
}) {
  const [state, action, isPending] = useActionState(addProjectAssetAction, initialFeedback);

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <section className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 lg:col-span-7">
        <h2 className="text-sm font-semibold text-[var(--hq-text)]">
          Files & Deliverables ({items.length})
        </h2>
        <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
          Toggle visibility between <strong>Client</strong> (visible in Client Portal) and{" "}
          <strong>Internal</strong> (team-only).
        </p>

        {items.length > 0 ? (
          <>
            <div className="mt-4 flex flex-col items-center gap-4 rounded-xl border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] p-5 sm:flex-row sm:justify-between">
              <Folder
                label="Deliverables folder"
                files={Math.min(3, Math.max(1, items.length))}
              >
                {items.slice(0, 3).map((item) => (
                  <div key={item.id} className="space-y-1 p-2 text-left text-[10px]">
                    <p className="truncate font-semibold text-[var(--hq-text)]">{item.name}</p>
                    <p className="truncate text-[var(--hq-text-muted)]">
                      {item.mimeType || "Deliverable"} · {item.visibility}
                    </p>
                  </div>
                ))}
              </Folder>

              <div className="w-full max-w-xs space-y-2">
                <p className="text-[12px] font-medium text-[var(--hq-text-secondary)]">
                  Deliverable scrubber
                </p>
                <Scrubber
                  orientation="horizontal"
                  label="Scrub deliverables"
                  items={items.map((item) => ({
                    id: item.id,
                    title: item.name,
                    detail: `${item.visibility} · ${item.mimeType || "deliverable"}`,
                    weight: item.visibility === "client" ? 2 : 1,
                  }))}
                  onSelect={(idx) => {
                    const target = items[idx];
                    if (target) window.open(target.url, "_blank", "noopener,noreferrer");
                  }}
                />
              </div>
            </div>

            <ul className="mt-4 space-y-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--hq-border-subtle)] bg-[var(--hq-well)] px-3.5 py-3"
              >
                <div className="min-w-0">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hq-text)] hover:underline"
                  >
                    {item.name}
                    <ExternalLink className="h-3 w-3 text-[var(--hq-text-muted)]" />
                  </a>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--hq-text-muted)]">
                    {item.mimeType || "deliverable"} · Added {formatDate(item.createdAt)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {isAdmin ? (
                    <>
                      <form action={toggleAssetVisibilityAction}>
                        <input type="hidden" name="assetId" value={item.id} />
                        <input type="hidden" name="projectId" value={projectId} />
                        <input
                          type="hidden"
                          name="visibility"
                          value={item.visibility === "client" ? "internal" : "client"}
                        />
                        <button
                          type="submit"
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[10px] uppercase ${
                            item.visibility === "client"
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              : "border-[var(--hq-border)] bg-[var(--hq-surface)] text-[var(--hq-text-muted)]"
                          }`}
                        >
                          {item.visibility === "client" ? (
                            <Eye className="h-3 w-3" />
                          ) : (
                            <EyeOff className="h-3 w-3" />
                          )}
                          {item.visibility}
                        </button>
                      </form>

                      <form action={deleteProjectAssetAction}>
                        <input type="hidden" name="assetId" value={item.id} />
                        <input type="hidden" name="projectId" value={projectId} />
                        <button
                          type="submit"
                          className="rounded-md p-1 text-[var(--hq-text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    </>
                  ) : (
                    <span className="font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                      {item.visibility}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
          </>
        ) : (
          <p className="mt-4 rounded-lg border border-dashed border-[var(--hq-border)] p-5 text-xs text-[var(--hq-text-muted)]">
            No deliverables added yet. Attach Loom walkthroughs, brand kits, Figma handoffs, or
            storage links on the right.
          </p>
        )}
      </section>

      {isAdmin ? (
        <form
          action={action}
          className="space-y-3.5 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-5 lg:col-span-5"
        >
          <input type="hidden" name="projectId" value={projectId} />
          <div className="flex items-center gap-2 border-b border-[var(--hq-border-subtle)] pb-3">
            <FolderPlus className="h-4 w-4 text-[var(--hq-text-secondary)]" />
            <h3 className="text-sm font-semibold text-[var(--hq-text)]">Add Deliverable / Asset</h3>
          </div>

          {state.error ? (
            <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {state.error}
            </p>
          ) : null}
          {state.ok && state.message ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
              {state.message}
            </p>
          ) : null}

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              Title *
            </label>
            <input
              name="name"
              required
              placeholder="Handover Loom + Architecture PDF"
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
              URL (Vercel Blob / Drive / Figma / Loom) *
            </label>
            <input
              name="url"
              type="url"
              required
              placeholder="https://..."
              className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                Type Label
              </label>
              <input
                name="mimeType"
                defaultValue="deliverable"
                className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
                Visibility
              </label>
              <select
                name="visibility"
                defaultValue="client"
                className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
              >
                <option value="client">Client Portal</option>
                <option value="internal">Internal Only</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] hover:opacity-90 disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Add Deliverable"}
          </button>
        </form>
      ) : null}
    </div>
  );
}

export function CaseStudyPublisherPanel({
  projectId,
  projectSlug,
  projectName,
  projectSummary,
  isPublicCaseStudy,
  caseStudy,
}: {
  projectId: string;
  projectSlug: string;
  projectName: string;
  projectSummary: string | null;
  isPublicCaseStudy: boolean;
  caseStudy: CaseStudyData | null;
}) {
  const [published, setPublished] = useState(isPublicCaseStudy);
  const [state, action, isPending] = useActionState(saveCaseStudyAction, initialFeedback);

  return (
    <Zipper
      defaultOpen={isPublicCaseStudy}
      label="Unzip public case study editor"
      className="rounded-xl"
    >
      <form
        action={action}
        className="space-y-4 rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-6"
      >
      <input type="hidden" name="projectId" value={projectId} />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hq-border-subtle)] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-[var(--hq-text-secondary)]" />
            <h2 className="text-sm font-semibold text-[var(--hq-text)]">
              Close the Loop — Public Portfolio Case Study
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[var(--hq-text-muted)]">
            Turn this completed build straight into a live case study on your Public Showroom.
          </p>
        </div>

        {published ? (
          <Link
            href={`/work/${projectSlug}`}
            className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 font-mono text-xs text-emerald-400 hover:bg-emerald-500/20"
          >
            Live at /work/{projectSlug} ↗
          </Link>
        ) : null}
      </div>

      {state.error ? (
        <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
          {state.error}
        </p>
      ) : null}
      {state.ok && state.message ? (
        <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
          {state.message}
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Case Study Headline / Tagline *
          </label>
          <input
            name="tagline"
            required
            defaultValue={caseStudy?.tagline || `${projectName} — shipped in weekly checkpoints.`}
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Headline Metric Badge
          </label>
          <input
            name="metrics"
            defaultValue={caseStudy?.metrics || ""}
            placeholder="3x faster onboarding"
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Tech Stack (comma-separated) *
          </label>
          <input
            name="techStack"
            required
            defaultValue={(caseStudy?.techStack ?? ["Next.js", "TypeScript", "Postgres", "Vercel"]).join(", ")}
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Challenge *
          </label>
          <textarea
            name="challenge"
            required
            rows={3}
            defaultValue={caseStudy?.challenge || projectSummary || ""}
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Solution *
          </label>
          <textarea
            name="solution"
            required
            rows={3}
            defaultValue={
              caseStudy?.solution ||
              "Designed and engineered end-to-end with weekly Vercel staging checkpoints and client portal approvals."
            }
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Outcome / Client Testimonial *
          </label>
          <textarea
            name="outcome"
            required
            rows={2}
            defaultValue={
              caseStudy?.outcome || "Delivered cleanly on timeline with zero handoff friction."
            }
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Live URL (optional)
          </label>
          <input
            name="liveUrl"
            defaultValue={caseStudy?.liveUrl || ""}
            placeholder="https://client-product.com"
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] uppercase text-[var(--hq-text-muted)]">
            Year
          </label>
          <input
            name="year"
            defaultValue={caseStudy?.year || String(new Date().getFullYear())}
            className="mt-1 w-full rounded-lg border border-[var(--hq-border)] bg-[var(--hq-canvas)] px-3 py-2 font-mono text-xs text-[var(--hq-text)] outline-none"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--hq-border-subtle)] pt-4">
        <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--hq-text)]">
          <input
            type="checkbox"
            name="isPublicCaseStudy"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
            className="rounded"
          />
          Publish live on Public Showroom (<code>/</code> & <code>/work/{projectSlug}</code>)
        </label>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-[var(--hq-cta-bg)] px-4 py-2 text-xs font-semibold text-[var(--hq-cta-text)] hover:opacity-90 disabled:opacity-50"
        >
          {isPending ? "Saving..." : published ? "Save & Publish Case Study" : "Save Draft"}
        </button>
      </div>
    </form>
    </Zipper>
  );
}
